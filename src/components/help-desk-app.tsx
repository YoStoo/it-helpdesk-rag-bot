"use client";

import { AnswerBody } from "@/components/answer-body";
import { SAMPLE_QUESTIONS } from "@/lib/kb";
import type {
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

type AskFailure = {
  error?: string;
  sources?: RetrievedChunk[];
  retrieval?: AskResponse["retrieval"];
};

const STORAGE_UPLOADS = "helpdesk-uploads";
const STORAGE_SETTINGS = "helpdesk-llm-settings";
const STORAGE_THEME = "helpdesk-theme";
const THINKING_STEPS = [
  "Searching IT manuals...",
  "Reading matched sections...",
  "Drafting cited answer...",
];

const emptySettings: Settings = {
  provider: "gemini",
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

function readTheme(): "light" | "dark" {
  const current = document.documentElement.dataset.theme;
  return current === "dark" ? "dark" : "light";
}

function applyTheme(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  window.localStorage.setItem(STORAGE_THEME, theme);
}

export function HelpDeskApp() {
  const [documents, setDocuments] = useState<IndexedDocument[]>([]);
  const [uploads, setUploads] = useState<UploadedDocument[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [serverGemini, setServerGemini] = useState(false);
  const [busy, setBusy] = useState(false);
  const [thinkingStep, setThinkingStep] = useState(0);
  const [error, setError] = useState("");
  const [retryQuestion, setRetryQuestion] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<Settings>(emptySettings);
  const [showTechnical, setShowTechnical] = useState(false);
  const [mobileTab, setMobileTab] = useState<"ask" | "kb" | "sources">("ask");
  const [activeSources, setActiveSources] = useState<RetrievedChunk[]>([]);
  const [activeRetrieval, setActiveRetrieval] = useState<AskResponse["retrieval"] | null>(null);
  const [expandedDoc, setExpandedDoc] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLTextAreaElement>(null);
  const askIdRef = useRef(0);

  const allDocuments = useMemo(() => [...documents, ...uploads], [documents, uploads]);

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
      .then((data: { llmConfigured?: boolean }) => {
        setServerGemini(Boolean(data.llmConfigured));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy, thinkingStep, error]);

  useEffect(() => {
    if (!busy) return;
    const timer = window.setInterval(() => {
      setThinkingStep((current) => (current + 1) % THINKING_STEPS.length);
    }, 1400);
    return () => window.clearInterval(timer);
  }, [busy]);

  function toggleTheme() {
    applyTheme(readTheme() === "dark" ? "light" : "dark");
  }

  function startNewChat() {
    askIdRef.current += 1;
    setMessages([]);
    setQuestion("");
    setError("");
    setRetryQuestion("");
    setActiveSources([]);
    setActiveRetrieval(null);
    setShowTechnical(false);
    setBusy(false);
    setThinkingStep(0);
    setMobileTab("ask");
    window.requestAnimationFrame(() => {
      questionRef.current?.focus();
    });
  }

  async function ask(nextQuestion: string, options?: { retry?: boolean }) {
    const trimmed = nextQuestion.trim();
    if (!trimmed || busy) return;
    const requestId = askIdRef.current + 1;
    askIdRef.current = requestId;
    setBusy(true);
    setThinkingStep(0);
    setError("");
    setRetryQuestion("");
    setQuestion("");
    setMobileTab("ask");
    if (!options?.retry) {
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "user", text: trimmed },
      ]);
    }

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          mode: "live",
          uploadedDocuments: uploads.map((document) => ({
            id: document.id,
            title: document.title,
            filename: document.filename,
            text: document.text,
          })),
          llm:
            settings.apiKey || settings.provider === "openai-compatible"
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
      const data = (await response.json()) as AskResponse & AskFailure;
      if (requestId !== askIdRef.current) return;
      if (data.sources) setActiveSources(data.sources);
      if (data.retrieval) setActiveRetrieval(data.retrieval);
      if (!response.ok) throw new Error(data.error || "The help desk could not answer.");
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
      if (requestId !== askIdRef.current) return;
      setError(askError instanceof Error ? askError.message : "The help desk could not answer.");
      setRetryQuestion(trimmed);
    } finally {
      if (requestId === askIdRef.current) setBusy(false);
    }
  }

  async function onUpload(file: File | undefined) {
    if (!file) return;
    setError("");
    setRetryQuestion("");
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
            <p>Shervin Wilkinson · AI service desk</p>
          </div>
        </div>
        <div className="top-actions">
          <button className="ghost-btn" type="button" onClick={startNewChat}>
            New chat
          </button>
          <button
            className="theme-toggle"
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            title="Toggle color theme"
          >
            <span className="theme-when-light" aria-hidden="true">
              ☾ Dark
            </span>
            <span className="theme-when-dark" aria-hidden="true">
              ☀ Light
            </span>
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
          <p className="muted">{allDocuments.length} manuals ready</p>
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
            <p className="muted">PDF, TXT, or Markdown. The file is added to the knowledge base.</p>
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
            <p className="section-label">How answers are built</p>
            <ol>
              <li>Split manuals into readable sections.</li>
              <li>Find the passages that match the question.</li>
              <li>Write a cited answer from those passages.</li>
            </ol>
          </div>
        </aside>

        <main className="main" data-open={mobileTab === "ask"}>
          <div className="chat-log" ref={logRef}>
            {messages.length === 0 ? (
              <section className="welcome">
                <h2>Ask a real IT question</h2>
                <p>
                  This desk searches the service manuals, then writes a cited answer from the
                  passages it finds.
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
            {error ? (
              <div className="notice">
                <span>{error}</span>
                {retryQuestion ? (
                  <button className="ghost-btn" type="button" onClick={() => void ask(retryQuestion, { retry: true })}>
                    Retry
                  </button>
                ) : null}
              </div>
            ) : null}
            {busy ? (
              <div className="thinking-card" aria-live="polite">
                <div className="thinking-orb" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <div>
                  <strong>Working on your answer</strong>
                  <p className="thinking-step">{THINKING_STEPS[thinkingStep]}</p>
                  <div className="thinking-track" aria-hidden="true">
                    {THINKING_STEPS.map((step, index) => (
                      <span key={step} data-active={index === thinkingStep} />
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <form className="composer" onSubmit={onSubmit}>
            <textarea
              ref={questionRef}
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
          <p className="section-label">Sources</p>
          {activeSources.length === 0 ? (
            <p className="muted">Ask a question to see the document, section, and passage behind the answer.</p>
          ) : (
            activeSources.map((source, index) => (
              <article className="source-card" key={source.id}>
                <h3>
                  [{index + 1}] {source.documentTitle}
                </h3>
                <p>{source.section}</p>
                <details open={index === 0}>
                  <summary>Show retrieved snippet</summary>
                  <pre>{source.text}</pre>
                </details>
                {showTechnical ? (
                  <div className="tech-block">
                    <div className="meta-row">
                      <span className="tag">score {source.score}</span>
                      <span className="tag">relevance {Math.round(source.relevance * 100)}%</span>
                    </div>
                    <div className="score-bar" aria-hidden="true">
                      <span style={{ width: `${Math.max(8, source.relevance * 100)}%` }} />
                    </div>
                  </div>
                ) : null}
              </article>
            ))
          )}
          <details
            className="tech-details"
            open={showTechnical}
            onToggle={(event) => setShowTechnical(event.currentTarget.open)}
          >
            <summary>Technical details</summary>
            {activeRetrieval ? (
              <ul>
                <li>Retrieval: {activeRetrieval.method}</li>
                <li>
                  Searched {activeRetrieval.chunksSearched} chunks across {activeRetrieval.documentsSearched}{" "}
                  manuals
                </li>
                <li>Returned {activeRetrieval.chunksReturned} passages</li>
                <li>Latency: {(activeRetrieval.tookMs / 1000).toFixed(1)} s</li>
              </ul>
            ) : (
              <p className="muted">Ask a question to inspect retrieval details.</p>
            )}
          </details>
        </aside>
      </div>

      {settingsOpen ? (
        <div className="modal-backdrop" onClick={() => setSettingsOpen(false)}>
          <form
            className="settings-card"
            onClick={(event) => event.stopPropagation()}
            onSubmit={saveSettings}
          >
            <h2>Model settings</h2>
            <p className="muted">
              {serverGemini
                ? "This desk uses the built-in Gemini model by default. You can add a different key for this browser session."
                : "Add a Gemini, OpenAI, or local model key for this browser session."}{" "}
              If the model is unavailable, you can retry the question.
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
              <option value="gemini">Gemini</option>
              <option value="openai">OpenAI</option>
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
