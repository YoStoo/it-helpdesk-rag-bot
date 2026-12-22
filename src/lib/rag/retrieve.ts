import { buildBm25Index, scoreBm25 } from "@/lib/rag/bm25";
import { chunkDocuments } from "@/lib/rag/chunk";
import { uniqueTokens } from "@/lib/rag/tokenize";
import type { RetrievedChunk, SourceDocument } from "@/lib/types";

const TOP_K = 5;
const MIN_SCORE = 0.35;

export function retrieveChunks(
  question: string,
  documents: SourceDocument[],
  topK = TOP_K,
): {
  sources: RetrievedChunk[];
  chunksSearched: number;
} {
  const chunks = chunkDocuments(documents);
  if (chunks.length === 0) {
    return { sources: [], chunksSearched: 0 };
  }

  const index = buildBm25Index(chunks);
  const scores = scoreBm25(index, question);
  const queryTokens = uniqueTokens(question);

  const ranked = scores
    .map((score, i) => ({
      score: rerank(score, chunks[i].section, chunks[i].documentTitle, queryTokens, question),
      chunk: chunks[i],
    }))
    .filter((item) => item.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  const maxScore = ranked[0]?.score ?? 1;
  const sources = ranked.map((item) => ({
    ...item.chunk,
    score: Number(item.score.toFixed(3)),
    relevance: Number((item.score / maxScore).toFixed(3)),
  }));

  return { sources, chunksSearched: chunks.length };
}

function rerank(
  bm25: number,
  section: string,
  documentTitle: string,
  queryTokens: string[],
  question: string,
): number {
  if (bm25 <= 0) return 0;

  const sectionTokens = new Set(uniqueTokens(section));
  const titleTokens = new Set(uniqueTokens(documentTitle));
  const sectionHits = queryTokens.filter((token) => sectionTokens.has(token)).length;
  const titleHits = queryTokens.filter((token) => titleTokens.has(token)).length;
  const sectionCoverage = queryTokens.length ? sectionHits / queryTokens.length : 0;

  let score = bm25 + sectionHits * 2.4 + titleHits * 0.6 + sectionCoverage * 3;

  const heading = section.toLowerCase();
  if (heading === "purpose" || heading === "overview") score *= 0.42;
  if (
    (heading.includes("must never") || heading.includes("must not")) &&
    !/never|policy|allowed|prohibit/i.test(question)
  ) {
    score *= 0.55;
  }
  if (heading === "escalate when" && !/escalat/i.test(question)) {
    score *= 0.7;
  }
  if (
    /did not|without entering|not clicked/.test(heading) &&
    /entered|typed|approved|submitted/.test(question.toLowerCase()) &&
    !/did not|without|no password/.test(question.toLowerCase())
  ) {
    score *= 0.4;
  }

  return score;
}
