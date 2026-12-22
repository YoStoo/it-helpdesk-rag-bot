import { connection } from "next/server";
import { serverLlmStatus } from "@/lib/rag/llm";

export async function GET() {
  await connection();
  const llm = serverLlmStatus();
  return Response.json({
    demoModeDefault: !llm.configured,
    defaultMode: llm.configured ? "live" : "demo",
    llmConfigured: llm.configured,
    provider: llm.provider ?? null,
    model: llm.model ?? null,
  });
}
