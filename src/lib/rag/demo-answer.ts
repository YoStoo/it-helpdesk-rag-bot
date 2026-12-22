import type { RetrievedChunk } from "@/lib/types";

export function synthesizeDemoAnswer(
  _question: string,
  sources: RetrievedChunk[],
): { answer: string; grounded: boolean } {
  if (sources.length === 0) {
    return {
      grounded: false,
      answer: [
        "I could not find a matching passage in the current knowledge base.",
        "",
        "Try a more specific IT question, such as a VPN error, a password reset, printer setup, or a phishing report. You can also upload a PDF, TXT, or Markdown manual and ask again.",
      ].join("\n"),
    };
  }

  const primaryIndex = pickPrimaryIndex(sources);
  const primary = sources[primaryIndex];
  const citation = primaryIndex + 1;
  const steps = extractSteps(primary.text);

  const lines: string[] = [
    `Here is a help-desk answer grounded in **${primary.documentTitle}**, section **${primary.section}**.`,
    "",
  ];

  const lead = leadSentence(primary.text);
  if (lead) {
    lines.push(`${lead} [${citation}]`);
    lines.push("");
  }

  if (steps.length > 0) {
    lines.push("Follow these steps:");
    steps.forEach((step, index) => {
      lines.push(`${index + 1}. ${step} [${citation}]`);
    });
  } else {
    lines.push(`${fallbackPassage(primary.text)} [${citation}]`);
  }

  const notes = collectNotes(sources, primaryIndex);
  if (notes.length > 0) {
    lines.push("");
    lines.push("Also keep in mind:");
    for (const note of notes) {
      lines.push(`- ${note.text} [${note.citation}]`);
    }
  }

  lines.push("");
  lines.push(
    "This demo answer is assembled from the retrieved passages. Open Sources & Retrieved Chunks to inspect the exact text and BM25 scores.",
  );

  return { grounded: true, answer: lines.join("\n") };
}

function pickPrimaryIndex(sources: RetrievedChunk[]): number {
  const procedural = sources.findIndex(
    (source) => extractSteps(source.text).length >= 3 && !isMetaSection(source.section),
  );
  if (procedural >= 0) return procedural;
  const usable = sources.findIndex((source) => !isMetaSection(source.section));
  return usable >= 0 ? usable : 0;
}

function extractSteps(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^\d+[\).]\s+/.test(line))
    .map((line) => line.replace(/^\d+[\).]\s+/, "").trim())
    .filter((line) => line.length > 12)
    .slice(0, 8);
}

function leadSentence(text: string): string | null {
  const line = text
    .split("\n")
    .map((item) => item.trim())
    .find((item) => item.length > 40 && !/^\d+[\).]\s+/.test(item) && !/^[-*]\s+/.test(item));
  return line ?? null;
}

function fallbackPassage(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, 420);
}

function collectNotes(
  sources: RetrievedChunk[],
  primaryIndex: number,
): Array<{ text: string; citation: number }> {
  const notes: Array<{ text: string; citation: number }> = [];
  sources.forEach((source, index) => {
    if (notes.length >= 2) return;
    const prohibition = /must never|must not|do not/i.test(source.section);
    const escalate = /escalat/i.test(source.section);
    if (index === primaryIndex) return;
    if (prohibition || escalate) {
      const line =
        extractSteps(source.text)[0] ||
        source.text
          .split("\n")
          .map((item) => item.trim())
          .find((item) => item.length > 24 && !item.startsWith("#"));
      if (line) notes.push({ text: line.replace(/^[-*]\s+/, ""), citation: index + 1 });
    }
  });
  return notes.slice(0, 2);
}

function isMetaSection(section: string): boolean {
  return /^(purpose|escalate when)$/i.test(section) || /must never|must not/i.test(section);
}
