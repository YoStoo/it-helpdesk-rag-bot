import { PRELOADED_DOCUMENTS, SAMPLE_QUESTIONS } from "@/lib/kb";
import { synthesizeDemoAnswer } from "@/lib/rag/demo-answer";
import { suggestFollowUps } from "@/lib/rag/follow-ups";
import { generateLiveAnswer, resolveRequestLlm, resolveServerLlm } from "@/lib/rag/llm";
import { sanitizeUploadedDocument } from "@/lib/rag/parse-upload";
import { checkRateLimit } from "@/lib/rag/rate-limit";
import { retrieveChunks } from "@/lib/rag/retrieve";
import type { AskMode, AskRequest, AskResponse, SourceDocument } from "@/lib/types";

const MAX_QUESTION = 500;
const MAX_UPLOADS = 6;

export async function POST(request: Request) {
  const limit = checkRateLimit("ask");
  if (!limit.ok) {
    return Response.json(
      { error: "Too many questions. Wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let body: AskRequest;
  try {
    body = (await request.json()) as AskRequest;
  } catch {
    return Response.json({ error: "Send a JSON question." }, { status: 400 });
  }

  const question = body.question?.trim() ?? "";
  if (question.length < 4) {
    return Response.json({ error: "Ask a slightly longer IT question." }, { status: 400 });
  }
  if (question.length > MAX_QUESTION) {
    return Response.json({ error: "Keep the question under 500 characters." }, { status: 400 });
  }

  const started = Date.now();
  let uploaded: SourceDocument[] = [];
  try {
    uploaded = (body.uploadedDocuments ?? []).slice(0, MAX_UPLOADS).map(sanitizeUploadedDocument);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Uploaded documents could not be read.";
    return Response.json({ error: message }, { status: 400 });
  }

  const documents = [...PRELOADED_DOCUMENTS, ...uploaded];
  const { sources, chunksSearched } = retrieveChunks(question, documents);
  const serverGemini = resolveServerLlm();
  const requestedMode: AskMode =
    body.mode === "demo" ? "demo" : body.mode === "live" || serverGemini ? "live" : "demo";

  let mode: AskMode = "demo";
  let answer = "";
  let grounded = false;
  let notice: string | undefined;
  let llmMeta: AskResponse["llm"];

  if (requestedMode === "live") {
    try {
      const llm = await resolveRequestLlm(body.llm);
      if (!llm) {
        notice =
          "Live LLM mode is not configured, so this answer was written in Demo Mode from the retrieved passages.";
      } else if (llm.usedServerKey && !checkRateLimit("live").ok) {
        notice =
          "Gemini is busy right now, so this answer was written in Demo Mode from the retrieved passages.";
      } else {
        const live = await generateLiveAnswer(question, sources, llm);
        answer = live.text;
        mode = "live";
        grounded = sources.length > 0;
        llmMeta = {
          provider: llm.provider,
          model: live.model,
          usedServerKey: llm.usedServerKey,
        };
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Live LLM mode failed.";
      notice = `${reason} Falling back to Demo Mode.`;
    }
  }

  if (mode === "demo") {
    const demo = synthesizeDemoAnswer(question, sources);
    answer = demo.answer;
    grounded = demo.grounded;
  }

  const payload: AskResponse = {
    answer,
    mode,
    grounded,
    sources,
    followUps: sources.length > 0 ? suggestFollowUps(sources) : SAMPLE_QUESTIONS.slice(0, 4),
    retrieval: {
      method: "BM25",
      documentsSearched: documents.length,
      chunksSearched,
      chunksReturned: sources.length,
      tookMs: Date.now() - started,
    },
    llm: llmMeta,
    notice,
  };

  return Response.json(payload);
}
