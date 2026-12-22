import { serverLlmStatus } from "@/lib/rag/llm";

export async function GET() {
  const llm = serverLlmStatus();
  return Response.json({
    demoModeDefault: true,
    llmConfigured: llm.configured,
    provider: llm.provider ?? null,
    model: llm.model ?? null,
  });
}
