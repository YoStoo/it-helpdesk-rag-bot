# IT Help Desk RAG Bot

**Live demo:** [https://it-helpdesk.apps.grok.bot](https://it-helpdesk.apps.grok.bot)

A portfolio project by Shervin Wilkinson, who builds projects in tech and AI. The app is a retrieval-augmented IT help desk: ask a real support question and get a grounded answer with the exact manual passages that supported it.

## Why this helps an IT desk

Help desk staff answer many of the same questions every day, like VPN problems, password resets, and printer setup. The answers usually live in manuals that take time to search. This app finds the right passages fast and writes an answer that points back to them, so the person helping can check the source before sharing the steps. Uploading a new manual adds it to the search right away.

## What it does

The desk ships with five preloaded service-desk manuals, so a visitor can ask useful questions immediately:

- VPN & Wi-Fi Troubleshooting Guide
- Password Reset & MFA / Active Directory SOP
- macOS & Windows Onboarding & Printer Setup Guide
- Phishing & Security Incident Playbook
- Software Installation & Access Request SOP

It also lets you:

- Upload a PDF, TXT, or Markdown manual, then chunk and index it
- See the retrieved document name, section, and snippet
- Run suggested follow-up questions with one click
- Inspect the knowledge base and chunk counts in the sidebar
- Switch between a saved Dark and Light mode with the theme toggle in the header
- Get answers from Live Gemini by default, with an animated thinking card while the answer is generated
- Start fresh anytime with the **New chat** button in the header
- Open the collapsed **Technical details** toggle to see the retrieval stats (BM25 ranking, relevance scores, and response time)

## How the RAG pipeline works

1. **Chunk.** Each manual is split on headings. Long sections are split again into overlapping passages of about 1,400 characters, so a procedure stays readable without losing nearby context.
2. **Retrieve.** The question and every chunk are tokenized. BM25 ranks the chunks by how often the query terms appear and how rare those terms are. Section titles are weighted more heavily, and the top five passages are returned with a raw score and a normalized relevance score.
3. **Answer.** The desk writes a cited answer from those passages. Citations such as `[1]` and `[2]` match the Sources panel.
4. **Inspect.** Open **Sources & Retrieved Chunks** to see the document, section, snippet, and score behind the answer.

Uploaded files stay in the browser and are sent with each question. The preloaded manuals live in the app itself.

## Live answers

The desk sends the retrieved passages to a model and asks for a grounded, cited answer. When `GEMINI_API_KEY` is set on the server, visitors get Gemini `gemini-3.5-flash-lite` by default. If that model is unavailable, the desk retries once with `gemini-3.8-flash`. If the model is missing, busy, or fails, the desk shows a clear error and a retry option.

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

The default Gemini model is `gemini-3.5-flash-lite`. A local run needs that key, or a key entered in Settings, before it can write a live answer.

## Sample upload

Download `public/samples/conference-room-av-faq.md` from the Knowledge Base panel, upload it, then ask: "The conference room display stays black."

## Project layout

- `src/content/kb/`: preloaded manuals
- `src/lib/rag/`: chunking, BM25 retrieval, and LLM calls
- `src/app/api/`: ask, upload, document, and status routes
- `src/components/`: help-desk interface

## Stack

Next.js, React, TypeScript, and BM25 retrieval. PDF text is extracted with `unpdf`.
