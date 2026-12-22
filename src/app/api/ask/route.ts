import { PRELOADED_DOCUMENTS, SAMPLE_QUESTIONS } from "@/lib/kb";
import { suggestFollowUps } from "@/lib/rag/follow-ups";
import { generateLiveAnswer, resolveRequestLlm } from "@/lib/rag/llm";
import { sanitizeUploadedDocument } from "@/lib/rag/parse-upload";
import { checkRateLimit } from "@/lib/rag/rate-limit";
import { retrieveChunks } from "@/lib/rag/retrieve";
import type { AskRequest, AskResponse, RetrievedChunk, SourceDocument } from "@/lib/types";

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
  const retrieval = {
    method: "BM25" as const,
    documentsSearched: documents.length,
    chunksSearched,
    chunksReturned: sources.length,
    tookMs: Date.now() - started,
  };

  try {
    const llm = await resolveRequestLlm(body.llm);
    if (!llm) {
      return liveFailure(
        "The answer service is not available right now. Try again in a moment.",
        503,
        sources,
        retrieval,
      );
    }
    if (llm.usedServerKey && !checkRateLimit("live").ok) {
      return liveFailure(
        "The answer service is busy. Try again in a moment.",
        429,
        sources,
        retrieval,
      );
    }

    const live = await generateLiveAnswer(question, sources, llm);
    const payload: AskResponse = {
      answer: live.text,
      mode: "live",
      grounded: sources.length > 0,
      sources,
      followUps: sources.length > 0 ? suggestFollowUps(sources) : SAMPLE_QUESTIONS.slice(0, 4),
      retrieval: { ...retrieval, tookMs: Date.now() - started },
      llm: {
        provider: llm.provider,
        model: live.model,
        usedServerKey: llm.usedServerKey,
      },
    };
    return Response.json(payload);
  } catch (error) {
    const failure = describeLiveFailure(error);
    return liveFailure(failure.message, failure.status, sources, {
      ...retrieval,
      tookMs: Date.now() - started,
    });
  }
}

function liveFailure(
  error: string,
  status: number,
  sources: RetrievedChunk[],
  retrieval: AskResponse["retrieval"],
) {
  return Response.json(
    {
      error,
      sources,
      followUps: sources.length > 0 ? suggestFollowUps(sources) : SAMPLE_QUESTIONS.slice(0, 4),
      retrieval,
    },
    { status },
  );
}

function describeLiveFailure(error: unknown): { status: number; message: string } {
  const reason = error instanceof Error ? error.message : "";
  if (reason.includes("429") || /rate-limit/i.test(reason)) {
    return { status: 429, message: "The answer service is busy. Try again in a moment." };
  }
  if (/timed out/i.test(reason)) {
    return { status: 504, message: "The answer took too long. Try again." };
  }
  return {
    status: 502,
    message: "The answer service could not complete this request. Try again.",
  };
}
