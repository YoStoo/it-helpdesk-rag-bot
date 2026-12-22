import { chunkDocument } from "@/lib/rag/chunk";
import { PRELOADED_DOCUMENTS } from "@/lib/kb";
import type { IndexedDocument } from "@/lib/types";

export async function GET() {
  const documents: IndexedDocument[] = PRELOADED_DOCUMENTS.map((document) => {
    const chunks = chunkDocument(document);
    return {
      id: document.id,
      title: document.title,
      filename: document.filename,
      kind: document.kind,
      summary: document.summary,
      chunkCount: chunks.length,
      sections: [...new Set(chunks.map((chunk) => chunk.section))],
    };
  });

  return Response.json({
    documents,
    totalChunks: documents.reduce((sum, document) => sum + document.chunkCount, 0),
  });
}
