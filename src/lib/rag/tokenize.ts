const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "but",
  "if",
  "then",
  "than",
  "to",
  "of",
  "in",
  "on",
  "for",
  "with",
  "at",
  "by",
  "from",
  "as",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "it",
  "its",
  "this",
  "that",
  "these",
  "those",
  "i",
  "me",
  "my",
  "we",
  "our",
  "you",
  "your",
  "they",
  "them",
  "their",
  "do",
  "does",
  "did",
  "can",
  "could",
  "should",
  "would",
  "will",
  "just",
  "about",
  "into",
  "over",
  "after",
  "before",
  "so",
  "not",
  "no",
  "yes",
  "how",
  "what",
  "when",
  "where",
  "who",
  "why",
  "which",
  "please",
  "help",
  "need",
  "want",
  "get",
  "got",
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9+./-]+/g, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ""))
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token))
    .map(stem);
}

function stem(token: string): string {
  if (token.length <= 4) return token;
  return token
    .replace(/ies$/, "y")
    .replace(/ing$/, "")
    .replace(/edly$/, "")
    .replace(/ed$/, "")
    .replace(/sses$/, "ss")
    .replace(/s$/, "");
}

export function uniqueTokens(text: string): string[] {
  return [...new Set(tokenize(text))];
}
