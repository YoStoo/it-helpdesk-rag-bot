import { chunkDocument } from "@/lib/rag/chunk";
import { parseUploadedFile } from "@/lib/rag/parse-upload";
import { checkRateLimit, clientKey } from "@/lib/rag/rate-limit";

export async function POST(request: Request) {
  const limit = checkRateLimit(`upload:${clientKey(request)}`);
  if (!limit.ok) {
    return Response.json(
      { error: "Too many uploads. Wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return Response.json({ error: "Choose a PDF, TXT, or Markdown file." }, { status: 400 });
    }

    const document = await parseUploadedFile(file);
    const chunks = chunkDocument(document);
    return Response.json({
      document: {
        id: document.id,
        title: document.title,
        filename: document.filename,
        kind: document.kind,
        summary: document.summary,
        text: document.text,
        chunkCount: chunks.length,
        sections: [...new Set(chunks.map((chunk) => chunk.section))],
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed.";
    return Response.json({ error: message }, { status: 400 });
  }
}
