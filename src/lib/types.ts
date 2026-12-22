export type DocumentKind = "preloaded" | "uploaded";

export type SourceDocument = {
  id: string;
  title: string;
  filename: string;
  kind: DocumentKind;
  text: string;
  summary: string;
};

export type Chunk = {
  id: string;
  documentId: string;
  documentTitle: string;
  filename: string;
  section: string;
  text: string;
  index: number;
};

export type RetrievedChunk = Chunk & {
  score: number;
  relevance: number;
};

export type IndexedDocument = {
  id: string;
  title: string;
  filename: string;
  kind: DocumentKind;
  summary: string;
  chunkCount: number;
  sections: string[];
};

export type AskMode = "demo" | "live";

export type LlmProvider = "openai" | "gemini" | "openai-compatible";

export type LlmConfig = {
  provider: LlmProvider;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
};

export type AskRequest = {
  question: string;
  mode?: AskMode;
  uploadedDocuments?: Array<{
    id: string;
    title: string;
    filename: string;
    text: string;
  }>;
  llm?: LlmConfig;
};

export type AskResponse = {
  answer: string;
  mode: AskMode;
  grounded: boolean;
  sources: RetrievedChunk[];
  followUps: string[];
  retrieval: {
    method: "BM25";
    documentsSearched: number;
    chunksSearched: number;
    chunksReturned: number;
    tookMs: number;
  };
  llm?: {
    provider: LlmProvider;
    model: string;
    usedServerKey: boolean;
  };
  notice?: string;
};
