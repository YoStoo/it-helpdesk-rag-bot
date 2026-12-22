import type { Chunk, SourceDocument } from "@/lib/types";

const MAX_CHUNK_CHARS = 1400;
const OVERLAP_CHARS = 160;

export function chunkDocument(document: SourceDocument): Chunk[] {
  const sections = splitIntoSections(document.text, document.title);
  const chunks: Chunk[] = [];

  for (const section of sections) {
    if (isTitleOnlySection(document.title, section.title, section.body)) continue;
    const pieces = splitLongSection(section.body);
    for (const piece of pieces) {
      const text = piece.trim();
      if (text.length < 40) continue;
      chunks.push({
        id: `${document.id}-${chunks.length + 1}`,
        documentId: document.id,
        documentTitle: document.title,
        filename: document.filename,
        section: section.title,
        text,
        index: chunks.length + 1,
      });
    }
  }

  return chunks;
}

export function chunkDocuments(documents: SourceDocument[]): Chunk[] {
  return documents.flatMap(chunkDocument);
}

function isTitleOnlySection(documentTitle: string, sectionTitle: string, body: string): boolean {
  if (sectionTitle !== documentTitle && sectionTitle !== "Overview") return false;
  const useful = body
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !/^(owner|applies to|last reviewed)\b/i.test(line));
  return useful.join(" ").length < 80;
}

function splitIntoSections(
  text: string,
  fallbackTitle: string,
): Array<{ title: string; body: string }> {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const sections: Array<{ title: string; body: string }> = [];
  let title = fallbackTitle || "Overview";
  let body: string[] = [];

  const flush = () => {
    const joined = body.join("\n").trim();
    if (joined) sections.push({ title, body: joined });
    body = [];
  };

  for (const line of lines) {
    const heading = line.match(/^#{1,3}\s+(.+)$/);
    if (heading) {
      flush();
      title = heading[1].trim();
      continue;
    }
    body.push(line);
  }
  flush();

  if (sections.length === 0 && text.trim()) {
    return [{ title: fallbackTitle || "Overview", body: text.trim() }];
  }
  return sections;
}

function splitLongSection(body: string): string[] {
  if (body.length <= MAX_CHUNK_CHARS) return [body];

  const paragraphs = body
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);

  const pieces: string[] = [];
  let current = "";

  const pushCurrent = () => {
    if (current.trim()) pieces.push(current.trim());
    current = "";
  };

  for (const paragraph of paragraphs) {
    if (paragraph.length > MAX_CHUNK_CHARS) {
      pushCurrent();
      pieces.push(...splitBySentences(paragraph));
      continue;
    }
    if ((current + "\n\n" + paragraph).trim().length > MAX_CHUNK_CHARS) {
      const overlap = current.slice(-OVERLAP_CHARS).trim();
      pushCurrent();
      current = overlap ? `${overlap}\n\n${paragraph}` : paragraph;
    } else {
      current = current ? `${current}\n\n${paragraph}` : paragraph;
    }
  }
  pushCurrent();
  return pieces;
}

function splitBySentences(text: string): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const pieces: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    if ((current + " " + sentence).trim().length > MAX_CHUNK_CHARS && current) {
      pieces.push(current.trim());
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current.trim()) pieces.push(current.trim());
  return pieces;
}
