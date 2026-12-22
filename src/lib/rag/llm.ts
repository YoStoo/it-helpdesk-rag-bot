import { safeLlmFetch } from "@/lib/rag/safe-fetch";
import { assertSafeLlmUrl } from "@/lib/rag/safe-url";
import type { LlmConfig, LlmProvider, RetrievedChunk } from "@/lib/types";

const DEFAULT_MODELS: Record<LlmProvider, string> = {
  openai: "gpt-4o-mini",
  gemini: "gemini-2.0-flash",
  "openai-compatible": "llama3.1",
};

export type ResolvedLlm = {
  provider: LlmProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
  usedServerKey: boolean;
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
  const explicitProvider = normalizeProvider(process.env.LLM_PROVIDER);
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const genericKey = process.env.LLM_API_KEY?.trim();
  const baseUrl = process.env.LLM_BASE_URL?.trim();
  const model = process.env.LLM_MODEL?.trim();

  if (explicitProvider === "gemini" && (geminiKey || genericKey)) {
    return {
      provider: "gemini",
      apiKey: geminiKey || genericKey || "",
      baseUrl: "https://generativelanguage.googleapis.com",
      model: model || DEFAULT_MODELS.gemini,
      usedServerKey: true,
    };
  }
  if ((explicitProvider === "openai" || (!explicitProvider && openaiKey)) && (openaiKey || genericKey)) {
    return {
      provider: "openai",
      apiKey: openaiKey || genericKey || "",
      baseUrl: "https://api.openai.com/v1",
      model: model || DEFAULT_MODELS.openai,
      usedServerKey: true,
    };
  }
  if (baseUrl && (genericKey || openaiKey)) {
    return {
      provider: "openai-compatible",
      apiKey: genericKey || openaiKey || "",
      baseUrl,
      model: model || DEFAULT_MODELS["openai-compatible"],
      usedServerKey: true,
    };
  }
  if (geminiKey) {
    return {
      provider: "gemini",
      apiKey: geminiKey,
      baseUrl: "https://generativelanguage.googleapis.com",
      model: model || DEFAULT_MODELS.gemini,
      usedServerKey: true,
    };
  }
  return null;
}

export async function resolveRequestLlm(config?: LlmConfig): Promise<ResolvedLlm | null> {
  if (config?.apiKey?.trim() || config?.baseUrl?.trim()) {
    const provider = config.provider || "openai";
    const apiKey = config.apiKey?.trim() || "";
    if (provider !== "openai-compatible" && !apiKey) {
      throw new Error("Live LLM mode needs an API key.");
    }
    const baseUrl =
      provider === "gemini"
        ? "https://generativelanguage.googleapis.com"
        : provider === "openai"
          ? "https://api.openai.com/v1"
          : (config.baseUrl?.trim() || "");
    if (!baseUrl) {
      throw new Error("OpenAI-compatible mode needs a base URL.");
    }
    await assertSafeLlmUrl(
      provider === "openai-compatible" ? baseUrl : `${baseUrl.replace(/\/$/, "")}/`,
    );
    return {
      provider,
      apiKey,
      baseUrl,
      model: config.model?.trim() || DEFAULT_MODELS[provider],
      usedServerKey: false,
    };
  }

  const server = resolveServerLlm();
  if (!server) return null;
  await assertSafeLlmUrl(
    server.provider === "openai-compatible"
      ? server.baseUrl
      : `${server.baseUrl.replace(/\/$/, "")}/`,
  );
  return server;
}

export async function generateLiveAnswer(
  question: string,
  sources: RetrievedChunk[],
  llm: ResolvedLlm,
): Promise<string> {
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
  return callOpenAiCompatible(llm, system, user);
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

async function callGemini(llm: ResolvedLlm, system: string, user: string): Promise<string> {
  const endpoint = `${llm.baseUrl.replace(/\/$/, "")}/v1beta/models/${encodeURIComponent(
    llm.model,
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

  if (response.status < 200 || response.status >= 300) {
    throw new Error("The Gemini request failed.");
  }
  const data = JSON.parse(response.text) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
  if (!text) throw new Error("Gemini returned an empty answer.");
  return text;
}

function normalizeProvider(value: string | undefined): LlmProvider | undefined {
  if (value === "openai" || value === "gemini" || value === "openai-compatible") return value;
  return undefined;
}
