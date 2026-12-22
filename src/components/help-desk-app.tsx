"use client";

import { AnswerBody } from "@/components/answer-body";
import { SAMPLE_QUESTIONS } from "@/lib/kb";
import type {
  AskMode,
  AskResponse,
  IndexedDocument,
  LlmProvider,
  RetrievedChunk,
} from "@/lib/types";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

type UploadedDocument = IndexedDocument & { text: string };

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  response?: AskResponse;
};

type Settings = {
  provider: LlmProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
};

const STORAGE_UPLOADS = "helpdesk-uploads";
const STORAGE_SETTINGS = "helpdesk-llm-settings";

const emptySettings: Settings = {
  provider: "openai",
  apiKey: "",
  baseUrl: "http://127.0.0.1:11434/v1",
  model: "",
};

function hydrateFromBrowser(
  setUploads: (uploads: UploadedDocument[]) => void,
  setSettings: (settings: Settings) => void,
) {
  const storedUploads = window.localStorage.getItem(STORAGE_UPLOADS);
  if (storedUploads) {
    try {
      setUploads(JSON.parse(storedUploads) as UploadedDocument[]);
    } catch {
      window.localStorage.removeItem(STORAGE_UPLOADS);
    }
  }

  const storedSettings = window.sessionStorage.getItem(STORAGE_SETTINGS);
  if (storedSettings) {
    try {
      setSettings({ ...emptySettings, ...(JSON.parse(storedSettings) as Settings) });
    } catch {
      window.sessionStorage.removeItem(STORAGE_SETTINGS);
    }
  }
}

export function HelpDeskApp() {
  const [documents, setDocuments] = useState<IndexedDocument[]>([]);
  const [uploads, setUploads] = useState<UploadedDocument[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState<AskMode>("demo");
  const [serverGemini, setServerGemini] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<Settings>(emptySettings);
  const [mobileTab, setMobileTab] = useState<"ask" | "kb" | "sources">("ask");
  const [activeSources, setActiveSources] = useState<RetrievedChunk[]>([]);
  const [expandedDoc, setExpandedDoc] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const allDocuments = useMemo(() => [...documents, ...uploads], [documents, uploads]);
  const totalChunks = allDocuments.reduce((sum, document) => sum + document.chunkCount, 0);

  useEffect(() => {
    void fetch("/api/documents")
      .then((response) => response.json())
      .then((data: { documents: IndexedDocument[] }) => {
        setDocuments(data.documents);
        hydrateFromBrowser(setUploads, setSettings);
      })
      .catch(() => {
        setError("Could not load the preloaded knowledge base.");
        hydrateFromBrowser(setUploads, setSettings);
      });

    void fetch("/api/status")
      .then((response) => response.json())
      .then((data: { llmConfigured?: boolean; defaultMode?: AskMode }) => {
        const configured = Boolean(data.llmConfigured);
        setServerGemini(configured);
        if (data.defaultMode === "live" || configured) setMode("live");
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function ask(nextQuestion: string) {
    const trimmed = nextQuestion.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError("");
    setQuestion("");
    setMobileTab("ask");
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", text: trimmed },
    ]);

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          mode,
          uploadedDocuments: uploads.map((document) => ({
            id: document.id,
            title: document.title,
            filename: document.filename,
            text: document.text,
          })),
          llm:
            mode === "live" && (settings.apiKey || settings.provider === "openai-compatible")
              ? {
                  provider: settings.provider,
                  apiKey: settings.apiKey || undefined,
                  baseUrl:
                    settings.provider === "openai-compatible" ? settings.baseUrl : undefined,
                  model: settings.model || undefined,
                }
              : undefined,
        }),
      });
      const data = (await response.json()) as AskResponse & { error?: string };
      if (!response.ok) throw new Error(data.error || "The help desk could not answer.");
      setActiveSources(data.sources);
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: data.answer,
          response: data,
        },
      ]);
    } catch (askError) {
      setError(askError instanceof Error ? askError.message : "The help desk could not answer.");
    } finally {
      setBusy(false);
    }
  }

  async function onUpload(file: File | undefined) {
    if (!file) return;
    setError("");
    const form = new FormData();
    form.set("file", file);
    try {
      const response = await fetch("/api/upload", { method: "POST", body: form });
      const data = (await response.json()) as { document?: UploadedDocument; error?: string };
      if (!response.ok || !data.document) {
        throw new Error(data.error || "Upload failed.");
      }
      setUploads((current) => {
        const next = [...current.filter((item) => item.filename !== data.document?.filename), data.document!].slice(
          -6,
        );
        window.localStorage.setItem(STORAGE_UPLOADS, JSON.stringify(next));
        return next;
      });
      setExpandedDoc(data.document.id);
      setMobileTab("kb");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
    }
  }

  function removeUpload(id: string) {
    setUploads((current) => {
      const next = current.filter((document) => document.id !== id);
      window.localStorage.setItem(STORAGE_UPLOADS, JSON.stringify(next));
      return next;
    });
  }

  function saveSettings(event: FormEvent) {
    event.preventDefault();
    window.sessionStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
    setSettingsOpen(false);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void ask(question);
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">HD</div>
          <div>
            <h1>IT Help Desk</h1>
            <p>Shervin Wilkinson · Retrieval-augmented service desk</p>
          </div>
        </div>
        <div className="top-actions">
          <button
            className="mode-pill"
            data-active={mode === "demo"}
            onClick={() => setMode("demo")}
            type="button"
          >
            Demo Mode
          </button>
          <button
            className="mode-pill"
            data-active={mode === "live"}
            onClick={() => setMode("live")}
            type="button"
          >
            Live LLM
          </button>
          <button className="ghost-btn" type="button" onClick={() => setSettingsOpen(true)}>
            Settings
          </button>
        </div>
      </header>

      <div className="mobile-tabs">
        <button className="tab-btn" data-active={mobileTab === "kb"} onClick={() => setMobileTab("kb")}>
          Knowledge Base
        </button>
        <button className="tab-btn" data-active={mobileTab === "ask"} onClick={() => setMobileTab("ask")}>
          Ask
        </button>
        <button
          className="tab-btn"
          data-active={mobileTab === "sources"}
          onClick={() => setMobileTab("sources")}
        >
          Sources
        </button>
      </div>

      <div className="workspace">
        <aside className="rail" data-open={mobileTab === "kb"}>
          <p className="section-label">Knowledge Base</p>
          <p className="muted">
            {allDocuments.length} documents · {totalChunks} indexed chunks
          </p>
          {allDocuments.map((document) => (
            <article className="doc-card" key={document.id}>
              <button
                className="expand"
                type="button"
                onClick={() => setExpandedDoc(expandedDoc === document.id ? null : document.id)}
              >
                <h3>{document.title}</h3>
                <p>{document.summary}</p>
                <div className="meta-row">
                  <span className="tag">{document.kind === "preloaded" ? "Preloaded" : "Uploaded"}</span>
                  <span className="tag">
                    {document.chunkCount} {document.chunkCount === 1 ? "chunk" : "chunks"}
                  </span>
                </div>
              </button>
              {expandedDoc === document.id ? (
                <div className="meta-row">
                  {document.sections.slice(0, 8).map((section) => (
                    <span className="tag" key={section}>
                      {section}
                    </span>
                  ))}
                  {document.kind === "uploaded" ? (
                    <button className="ghost-btn" type="button" onClick={() => removeUpload(document.id)}>
                      Remove
                    </button>
                  ) : null}
                </div>
              ) : null}
            </article>
          ))}

          <div className="upload-box">
            <strong>Upload a manual</strong>
            <p className="muted">PDF, TXT, or Markdown. The file is chunked and added to retrieval.</p>
            <label className="upload-btn">
              Choose file
              <input
                type="file"
                accept=".pdf,.txt,.md,.markdown,application/pdf,text/plain,text/markdown"
                onChange={(event) => {
                  void onUpload(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
            <p className="muted">
              Try the sample{" "}
              <a href="/samples/conference-room-av-faq.md" download>
                conference-room AV FAQ
              </a>
              .
            </p>
          </div>

          <div className="pipeline">
            <p className="section-label">RAG pipeline</p>
            <ol>
              <li>Split manuals into section-aware chunks.</li>
              <li>Rank chunks with BM25 against the question.</li>
              <li>Write a grounded answer and show the retrieved passages.</li>
            </ol>
          </div>
        </aside>

        <main className="main" data-open={mobileTab === "ask"}>
          {error ? <div className="notice">{error}</div> : null}
          <div className="chat-log" ref={logRef}>
            {messages.length === 0 ? (
              <section className="welcome">
                <h2>Ask a real IT question</h2>
                <p>
                  This desk searches five preloaded manuals, then writes a cited answer from the
                  passages it retrieved.{" "}
                  {serverGemini
                    ? "Live Gemini is on for this desk, and Demo Mode stays available if Gemini is unavailable."
                    : "Demo Mode needs no API key, so the live portfolio link always works."}
                </p>
                <div className="chip-row">
                  {SAMPLE_QUESTIONS.map((sample) => (
                    <button className="chip" key={sample} type="button" onClick={() => void ask(sample)}>
                      {sample}
                    </button>
                  ))}
                </div>
              </section>
            ) : (
              messages.map((message) => (
                <article className={`bubble ${message.role}`} key={message.id}>
                  {message.role === "assistant" && message.response ? (
                    <div className="bubble-meta">
                      <span>{message.response.mode === "demo" ? "Demo Mode" : "Live LLM"}</span>
                      <span>
                        {message.response.retrieval.method} · {message.response.retrieval.chunksReturned}{" "}
                        chunks · {message.response.retrieval.tookMs} ms
                      </span>
                    </div>
                  ) : null}
                  {message.response?.notice ? <div className="notice">{message.response.notice}</div> : null}
                  {message.role === "assistant" ? <AnswerBody text={message.text} /> : message.text}
                  {message.response ? (
                    <div className="chip-row">
                      {message.response.followUps.map((followUp) => (
                        <button
                          className="chip"
                          key={followUp}
                          type="button"
                          onClick={() => void ask(followUp)}
                        >
                          {followUp}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </article>
              ))
            )}
            {busy ? <div className="muted">Searching the manuals…</div> : null}
          </div>

          <form className="composer" onSubmit={onSubmit}>
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask about VPN, passwords, printers, phishing, or an uploaded manual"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void ask(question);
                }
              }}
            />
            <button className="primary-btn" type="submit" disabled={busy || question.trim().length < 4}>
              Ask
            </button>
          </form>
        </main>

        <aside className="sources" data-open={mobileTab === "sources"}>
          <p className="section-label">Sources & Retrieved Chunks</p>
          {activeSources.length === 0 ? (
            <p className="muted">
              Ask a question to see the exact document, section, snippet, and BM25 relevance score.
            </p>
          ) : (
            activeSources.map((source, index) => (
              <article className="source-card" key={source.id}>
                <h3>
                  [{index + 1}] {source.documentTitle}
                </h3>
                <p>{source.section}</p>
                <div className="meta-row">
                  <span className="tag">score {source.score}</span>
                  <span className="tag">relevance {Math.round(source.relevance * 100)}%</span>
                </div>
                <div className="score-bar" aria-hidden="true">
                  <span style={{ width: `${Math.max(8, source.relevance * 100)}%` }} />
                </div>
                <details open={index === 0}>
                  <summary>Show retrieved snippet</summary>
                  <pre>{source.text}</pre>
                </details>
              </article>
            ))
          )}
        </aside>
      </div>

      {settingsOpen ? (
        <div className="modal-backdrop" onClick={() => setSettingsOpen(false)}>
          <form
            className="settings-card"
            onClick={(event) => event.stopPropagation()}
            onSubmit={saveSettings}
          >
            <h2>Live LLM settings</h2>
            <p className="muted">
              {serverGemini
                ? "This desk uses the server Gemini key by default. You can still add a different key here for this browser session."
                : "Demo Mode is the default and needs no API key. To use Live LLM, add a key here for this browser session."}{" "}
              If Gemini is unavailable or rate-limited, answers fall back to Demo Mode.
            </p>
            <label htmlFor="provider">Provider</label>
            <select
              id="provider"
              value={settings.provider}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  provider: event.target.value as LlmProvider,
                }))
              }
            >
              <option value="openai">OpenAI</option>
              <option value="gemini">Gemini</option>
              <option value="openai-compatible">OpenAI-compatible / Ollama</option>
            </select>
            <label htmlFor="apiKey">API key</label>
            <input
              id="apiKey"
              type="password"
              autoComplete="off"
              value={settings.apiKey}
              onChange={(event) => setSettings((current) => ({ ...current, apiKey: event.target.value }))}
              placeholder={settings.provider === "openai-compatible" ? "Optional for local Ollama" : "sk-..."}
            />
            {settings.provider === "openai-compatible" ? (
              <>
                <label htmlFor="baseUrl">Base URL</label>
                <input
                  id="baseUrl"
                  value={settings.baseUrl}
                  onChange={(event) =>
                    setSettings((current) => ({ ...current, baseUrl: event.target.value }))
                  }
                />
              </>
            ) : null}
            <label htmlFor="model">Model</label>
            <input
              id="model"
              value={settings.model}
              onChange={(event) => setSettings((current) => ({ ...current, model: event.target.value }))}
              placeholder={
                settings.provider === "gemini"
                  ? "Leave blank for gemini-3.5-flash-lite"
                  : "Leave blank for the provider default"
              }
            />
            <div className="settings-actions">
              <button className="ghost-btn" type="button" onClick={() => setSettingsOpen(false)}>
                Cancel
              </button>
              <button className="primary-btn" type="submit">
                Save
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
