import { tokenize } from "@/lib/rag/tokenize";
import type { Chunk } from "@/lib/types";

const K1 = 1.5;
const B = 0.75;

export type Bm25Index = {
  chunks: Chunk[];
  docTokens: string[][];
  docLengths: number[];
  avgDocLength: number;
  documentFrequency: Map<string, number>;
};

export function buildBm25Index(chunks: Chunk[]): Bm25Index {
  const docTokens = chunks.map((chunk) =>
    tokenize(
      `${chunk.documentTitle} ${chunk.section} ${chunk.section} ${chunk.section} ${chunk.text}`,
    ),
  );
  const docLengths = docTokens.map((tokens) => tokens.length);
  const avgDocLength =
    docLengths.reduce((sum, length) => sum + length, 0) / Math.max(docLengths.length, 1);

  const documentFrequency = new Map<string, number>();
  for (const tokens of docTokens) {
    for (const term of new Set(tokens)) {
      documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
    }
  }

  return { chunks, docTokens, docLengths, avgDocLength, documentFrequency };
}

export function scoreBm25(index: Bm25Index, query: string): number[] {
  const queryTerms = tokenize(query);
  const scores = new Array<number>(index.chunks.length).fill(0);
  if (queryTerms.length === 0) return scores;

  const totalDocs = index.chunks.length;
  const termFrequencyQuery = new Map<string, number>();
  for (const term of queryTerms) {
    termFrequencyQuery.set(term, (termFrequencyQuery.get(term) ?? 0) + 1);
  }

  for (let i = 0; i < index.chunks.length; i += 1) {
    const tokens = index.docTokens[i];
    const frequencies = new Map<string, number>();
    for (const token of tokens) {
      frequencies.set(token, (frequencies.get(token) ?? 0) + 1);
    }

    let score = 0;
    for (const term of termFrequencyQuery.keys()) {
      const tf = frequencies.get(term) ?? 0;
      if (tf === 0) continue;
      const df = index.documentFrequency.get(term) ?? 0;
      const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));
      const denominator =
        tf + K1 * (1 - B + B * (index.docLengths[i] / Math.max(index.avgDocLength, 1)));
      score += idf * ((tf * (K1 + 1)) / denominator);
    }
    scores[i] = score;
  }

  return scores;
}
