# IT Help Desk

A portfolio RAG (Retrieval-Augmented Generation) help desk built for Shervin Wilkinson. Open the app, ask a real IT question, and get a grounded answer with the exact manual passages that supported it.

The knowledge base ships with five service-desk manuals:

- VPN & Wi-Fi Troubleshooting Guide
- Password Reset & MFA / Active Directory SOP
- macOS & Windows Onboarding & Printer Setup Guide
- Phishing & Security Incident Playbook
- Software Installation & Access Request SOP

## What it does

- Answers IT questions from the preloaded manuals, with citations.
- Lets you upload a PDF, TXT, or Markdown manual, then chunks and indexes it.
- Shows the retrieved document name, section, snippet, and BM25 relevance score.
- Suggests follow-up questions you can run with one click.
- Works in **Demo Mode** with no API key.
- When `GEMINI_API_KEY` is set on the server, visitors start in Live LLM mode with Gemini.
- Falls back to Demo Mode if the Gemini key is missing, the request fails, or Gemini rate-limits.

## How the RAG pipeline works

1. **Chunk.** Each manual is split on headings, then long sections are split again into overlapping passages.
2. **Retrieve.** The question and every chunk are tokenized. BM25 ranks the chunks by term rarity and frequency. The top passages are returned with a raw score and a normalized relevance score.
3. **Answer.**
   - Demo Mode writes a step-by-step answer from those passages and cites them as `[1]`, `[2]`, and so on.
   - Live LLM Mode sends the same passages to Gemini, OpenAI, or an OpenAI-compatible endpoint such as a local Ollama server.
4. **Inspect.** The Sources panel shows the retrieved chunks so a reviewer can see that the answer is grounded.

Uploaded files stay in the browser and are sent with each question. The preloaded manuals live in the app itself, so a fresh visitor can use the desk immediately.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production build:

```bash
npm run build
npm start
```

## Optional live LLM

If `GEMINI_API_KEY` is set, the desk starts in Live LLM mode and answers with Gemini, still grounded in the retrieved passages. If the key is missing, Gemini fails, or Gemini rate-limits, the desk writes the Demo Mode answer instead.

```bash
GEMINI_API_KEY=...
```

You can also open Settings and add a key for that browser session. Local Ollama URLs work when you run the app on your own machine. A hosted deployment cannot reach a model server on your laptop.

## Sample upload

Download `public/samples/conference-room-av-faq.md` from the Knowledge Base panel, upload it, then ask: "The conference room display stays black."

## Project layout

- `src/content/kb/` — preloaded manuals
- `src/lib/rag/` — chunking, BM25 retrieval, demo answers, and optional LLM calls
- `src/app/api/` — ask, upload, document, and status routes
- `src/components/` — help-desk interface
