import { extractText } from "unpdf";
import type { SourceDocument } from "@/lib/types";

const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_TEXT_CHARS = 180_000;
const ALLOWED_EXTENSIONS = new Set(["pdf", "txt", "md", "markdown"]);

export async function parseUploadedFile(file: File): Promise<SourceDocument> {
  const filename = sanitizeFilename(file.name);
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXTENSIONS.has(extension)) {
    throw new Error("Upload a PDF, TXT, or Markdown file.");
  }
  if (file.size <= 0) {
    throw new Error("That file is empty.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Files must be 4 MB or smaller.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let text = "";

  if (extension === "pdf") {
    if (buffer.subarray(0, 4).toString("utf8") !== "%PDF") {
      throw new Error("That file does not look like a valid PDF.");
    }
    const extracted = await extractText(new Uint8Array(buffer), { mergePages: true });
    text = extracted.text;
  } else {
    text = buffer.toString("utf8");
  }

  text = normalizeText(text);
  if (text.length < 40) {
    throw new Error("Could not extract enough text from that file to index it.");
  }
  if (text.length > MAX_TEXT_CHARS) {
    text = text.slice(0, MAX_TEXT_CHARS);
  }

  const title = titleFromText(text, filename);
  return {
    id: `upload-${crypto.randomUUID()}`,
    title,
    filename,
    kind: "uploaded",
    text,
    summary: summarize(text),
  };
}

export function sanitizeUploadedDocument(input: {
  id?: string;
  title?: string;
  filename?: string;
  text?: string;
}): SourceDocument {
  const text = normalizeText(input.text ?? "");
  if (text.length < 40) {
    throw new Error("An uploaded document is missing usable text.");
  }
  if (text.length > MAX_TEXT_CHARS) {
    throw new Error("An uploaded document is too large to search.");
  }
  const filename = sanitizeFilename(input.filename || "uploaded-manual.md");
  const title = (input.title || titleFromText(text, filename)).slice(0, 120);
  const id = (input.id || `upload-${crypto.randomUUID()}`).slice(0, 80);
  return {
    id,
    title,
    filename,
    kind: "uploaded",
    text,
    summary: summarize(text),
  };
}

function sanitizeFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() || "upload.txt";
  return base.replace(/[^\w.\- ()]/g, "_").slice(0, 120);
}

function normalizeText(text: string): string {
  return text.replace(/\u0000/g, "").replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
}

function titleFromText(text: string, filename: string): string {
  const heading = text.split("\n").find((line) => /^#{1,3}\s+\S/.test(line));
  if (heading) return heading.replace(/^#{1,3}\s+/, "").trim().slice(0, 120);
  const first = text.split("\n").find((line) => line.trim().length > 3);
  if (first && first.length < 80) return first.trim();
  return filename.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
}

function summarize(text: string): string {
  const plain = text.replace(/^#+\s+/gm, "").replace(/\s+/g, " ").trim();
  return plain.slice(0, 160) + (plain.length > 160 ? "…" : "");
}
