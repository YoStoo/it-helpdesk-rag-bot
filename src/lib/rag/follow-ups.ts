import { FOLLOW_UPS_BY_DOCUMENT, SAMPLE_QUESTIONS } from "@/lib/kb";
import type { RetrievedChunk } from "@/lib/types";

export function suggestFollowUps(sources: RetrievedChunk[]): string[] {
  const suggestions: string[] = [];
  const seen = new Set<string>();

  for (const source of sources) {
    for (const question of FOLLOW_UPS_BY_DOCUMENT[source.documentId] ?? []) {
      if (seen.has(question)) continue;
      seen.add(question);
      suggestions.push(question);
      if (suggestions.length >= 4) return suggestions;
    }
  }

  for (const question of SAMPLE_QUESTIONS) {
    if (seen.has(question)) continue;
    suggestions.push(question);
    if (suggestions.length >= 4) break;
  }
  return suggestions;
}
