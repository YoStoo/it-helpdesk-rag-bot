# IT Help Desk RAG Bot

**Live demo:** [https://it-helpdesk.apps.grok.bot](https://it-helpdesk.apps.grok.bot)

A portfolio project by Shervin Wilkinson, an aspiring IT and AI engineer. The app is a retrieval-augmented IT help desk: ask a real support question and get a grounded answer with the exact manual passages that supported it.

## What it does

The desk ships with five preloaded service-desk manuals, so a visitor can ask useful questions immediately:

- VPN & Wi-Fi Troubleshooting Guide
- Password Reset & MFA / Active Directory SOP
- macOS & Windows Onboarding & Printer Setup Guide
- Phishing & Security Incident Playbook
- Software Installation & Access Request SOP

It also lets you:

- Upload a PDF, TXT, or Markdown manual, then chunk and index it
- See the retrieved document name, section, snippet, and BM25 relevance score
- Run suggested follow-up questions with one click
- Inspect the knowledge base and chunk counts in the sidebar

## How the RAG pipeline works

1. **Chunk.** Each manual is split on headings. Long sections are split again into overlapping passages of about 1,400 characters, so a procedure stays readable without losing nearby context.
2. **Retrieve.** The question and every chunk are tokenized. BM25 ranks the chunks by how often the query terms appear and how rare those terms are. Section titles are weighted more heavily, and the top five passages are returned with a raw score and a normalized relevance score.
3. **Answer.** The desk writes a cited answer from those passages. Citations such as `[1]` and `[2]` match the Sources panel.
4. **Inspect.** Open **Sources & Retrieved Chunks** to see the document, section, snippet, and score behind the answer.

Uploaded files stay in the browser and are sent with each question. The preloaded manuals live in the app itself.

## Demo Mode vs Live LLM mode

**Demo Mode** needs no API key. It builds a step-by-step answer directly from the top retrieved passages and cites them. This is the fallback whenever a live model is unavailable.

**Live LLM mode** sends the same retrieved passages to a model and asks for a grounded, cited answer. When `GEMINI_API_KEY` is set on the server, the desk starts in Live LLM mode with Gemini `gemini-3.5-flash-lite`. If that default model is unavailable, the desk retries once with `gemini-3.8-flash`. If the key is missing, the Gemini request fails, or Gemini rate-limits, the desk writes the Demo Mode answer instead.

Settings can also hold a browser-session key for Gemini, OpenAI, or an OpenAI-compatible endpoint such as a local Ollama server. A hosted deployment cannot reach a model server on your laptop.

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

Optional Gemini key for local Live LLM mode:

```bash
GEMINI_API_KEY=...
```

The default Gemini model is `gemini-3.5-flash-lite`. Without that key, local runs stay in Demo Mode.

## Sample upload

Download `public/samples/conference-room-av-faq.md` from the Knowledge Base panel, upload it, then ask: "The conference room display stays black."

## Project layout

- `src/content/kb/` — preloaded manuals
- `src/lib/rag/` — chunking, BM25 retrieval, demo answers, and optional LLM calls
- `src/app/api/` — ask, upload, document, and status routes
- `src/components/` — help-desk interface

## Stack

Next.js, React, TypeScript, and BM25 retrieval. PDF text is extracted with `unpdf`.
