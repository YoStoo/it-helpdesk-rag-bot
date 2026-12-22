import { safeLlmFetch } from "@/lib/rag/safe-fetch";
import { assertSafeLlmUrl } from "@/lib/rag/safe-url";
import type { LlmConfig, LlmProvider, RetrievedChunk } from "@/lib/types";

const DEFAULT_MODELS: Record<LlmProvider, string> = {
  openai: "gpt-4o-mini",
  gemini: "gemini-3.5-flash-lite",
  "openai-compatible": "llama3.1",
};

const GEMINI_FALLBACK_MODEL = "gemini-3.8-flash";

export type ResolvedLlm = {
  provider: LlmProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
  usedServerKey: boolean;
  usedDefaultModel: boolean;
};

export type LiveAnswer = {
  text: string;
  model: string;
};

export function serverLlmStatus(): {
  configured: boolean;
  provider?: LlmProvider;
  model?: string;
} {
  const resolved = resolveServerLlm();
  if (!resolved) return { configured: false };
  return { configured: true, provider: resolved.provider, model: resolved.model };
}

export function resolveServerLlm(): ResolvedLlm | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  const explicitModel = process.env.LLM_MODEL?.trim() || "";
  return {
    provider: "gemini",
    apiKey,
    baseUrl: "https://generativelanguage.googleapis.com",
    model: explicitModel || DEFAULT_MODELS.gemini,
    usedServerKey: true,
    usedDefaultModel: !explicitModel,
  };
}

export async function resolveRequestLlm(config?: LlmConfig): Promise<ResolvedLlm | null> {
  const visitorKey = config?.apiKey?.trim() || "";
  const customBaseUrl = config?.baseUrl?.trim() || "";
  const visitorConfigured =
    Boolean(visitorKey) || (config?.provider === "openai-compatible" && Boolean(customBaseUrl));

  if (!visitorConfigured) {
    const server = resolveServerLlm();
    if (!server) return null;
    await assertSafeLlmUrl(`${server.baseUrl.replace(/\/$/, "")}/`);
    return server;
  }

  const provider = config?.provider || "openai";
  const apiKey = visitorKey;
  if (provider === "openai-compatible") {
    if (!customBaseUrl) return null;
  } else if (!apiKey) {
    return null;
  }

  const baseUrl =
    provider === "gemini"
      ? "https://generativelanguage.googleapis.com"
      : provider === "openai"
        ? "https://api.openai.com/v1"
        : customBaseUrl;

  await assertSafeLlmUrl(
    provider === "openai-compatible" ? baseUrl : `${baseUrl.replace(/\/$/, "")}/`,
  );
  const explicitModel = config?.model?.trim() || "";
  return {
    provider,
    apiKey,
    baseUrl,
    model: explicitModel || DEFAULT_MODELS[provider],
    usedServerKey: false,
    usedDefaultModel: !explicitModel,
  };
}

export async function generateLiveAnswer(
  question: string,
  sources: RetrievedChunk[],
  llm: ResolvedLlm,
): Promise<LiveAnswer> {
  const context = sources
    .map(
      (source, index) =>
        `[${index + 1}] ${source.documentTitle} — ${source.section}\n${source.text}`,
    )
    .join("\n\n");

  const system = [
    "You are an IT service-desk assistant.",
    "Answer only from the retrieved manual passages.",
    "Write a clear, step-by-step answer in plain English.",
    "Cite passages inline with [1], [2], and so on.",
    "If the passages do not cover the question, say so and do not invent policy.",
    "Do not ask the user for a password or MFA code.",
  ].join(" ");

  const user = `Question:\n${question}\n\nRetrieved passages:\n${context || "(none)"}`;

  if (llm.provider === "gemini") {
    return callGemini(llm, system, user);
  }
  return {
    text: await callOpenAiCompatible(llm, system, user),
    model: llm.model,
  };
}

async function callOpenAiCompatible(
  llm: ResolvedLlm,
  system: string,
  user: string,
): Promise<string> {
  const endpoint = `${llm.baseUrl.replace(/\/$/, "")}/chat/completions`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (llm.apiKey) headers.Authorization = `Bearer ${llm.apiKey}`;

  const response = await safeLlmFetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: llm.model,
      temperature: 0.2,
      max_tokens: 700,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (response.status < 200 || response.status >= 300) {
    throw new Error("The LLM request failed.");
  }
  const data = JSON.parse(response.text) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("The LLM returned an empty answer.");
  return text;
}

async function callGemini(llm: ResolvedLlm, system: string, user: string): Promise<LiveAnswer> {
  try {
    return {
      text: await requestGemini(llm, llm.model, system, user),
      model: llm.model,
    };
  } catch (error) {
    if (!shouldRetryGeminiFallback(llm, error)) throw error;
    return {
      text: await requestGemini(llm, GEMINI_FALLBACK_MODEL, system, user),
      model: GEMINI_FALLBACK_MODEL,
    };
  }
}

function shouldRetryGeminiFallback(llm: ResolvedLlm, error: unknown): boolean {
  return (
    llm.usedDefaultModel &&
    llm.model === DEFAULT_MODELS.gemini &&
    error instanceof GeminiModelError &&
    error.modelNotFound
  );
}

class GeminiModelError extends Error {
  readonly status: number;
  readonly modelNotFound: boolean;

  constructor(message: string, status: number, modelNotFound: boolean) {
    super(message);
    this.name = "GeminiModelError";
    this.status = status;
    this.modelNotFound = modelNotFound;
  }
}

function isGeminiModelNotFound(status: number, body: string): boolean {
  if (status === 404) return true;
  if (status !== 400) return false;
  return /not found|not supported|NOT_FOUND|unknown model|invalid model|is not found for API version/i.test(
    body,
  );
}

async function requestGemini(
  llm: ResolvedLlm,
  model: string,
  system: string,
  user: string,
): Promise<string> {
  const endpoint = `${llm.baseUrl.replace(/\/$/, "")}/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent`;
  const response = await safeLlmFetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": llm.apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 700 },
    }),
  });

  if (response.status === 429) {
    throw new Error("Gemini returned HTTP 429.");
  }
  if (response.status < 200 || response.status >= 300) {
    throw new GeminiModelError(
      `Gemini returned HTTP ${response.status}.`,
      response.status,
      isGeminiModelNotFound(response.status, response.text),
    );
  }
  const data = JSON.parse(response.text) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
  if (!text) throw new Error("Gemini returned an empty answer.");
  return text;
}
