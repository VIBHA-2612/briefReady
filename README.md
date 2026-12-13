# BriefReady

**Tagline:** *Ask before you assume.*

BriefReady helps freelancers, agencies, and product teams audit vague client messages before quoting or writing code. Paste any raw email, chat message, or project note and receive an evidence-verified breakdown separating **Confirmed** facts (backed by exact quotes) from **Unclear** phrasing and **Missing** scope—plus an editable project brief, deliverables checklist, prioritized client questions, Readiness Score, and Rework Risk estimate.

---

## Core Architecture

1. **Input Validation & Rate Limiting (`server.ts`)**: `POST /api/analyze` validates length (15–4,000 characters), strips control characters, enforces per-IP rate limiting, and applies a 30-second timeout with a single Zod-repair retry.
2. **Parallel Rule Engine + AI Extractor**:
   - **Rule Engine (`src/lib/lexicon.ts`)**: Deterministic regex lexicon flagging vague terms across `time`, `budget`, `design`, `performance`, `usability`, and `quantity` with exact character offsets.
   - **AI Extractor (`@google/genai` `gemini-2.5-flash`, `temperature: 0.1`)**: Structured JSON extraction constrained by strict system rules, a response schema, and Zod validation (`AIExtractionSchema`) with one retry.
   - **Mock Mode Fallback (`MOCK_MODE`)**: Defaults to `"false"`. If `GEMINI_API_KEY` is unavailable or an AI call fails, BriefReady falls back cleanly to a built-in demo extractor that still passes through the full validation pipeline and displays a **Demo data** badge in the UI.
3. **Pure Evidence Validator (`src/lib/validator.ts`)**:
   - Verifies every Confirmed and Unclear quote against the original message using exact, case/whitespace-normalized, and fuzzy (`>= 0.9`) matching, computing original character offsets.
   - **Hallucination Shield**: Rejects unbacked Confirmed claims (moving them to Missing) and downgrades Confirmed claims containing vague words to Unclear.
4. **Generators & Metrics (`src/lib/generators.ts`)**:
   - **Readiness Score**: `confirmed / (confirmed + unclear + missing)`, mapped to `Not ready` (`< 40%` or any high-priority Missing), `Almost` (`40–74%`), or `Ready` (`>= 75%`).
   - **Rework Risk Meter**: `3 × High Missing + 2 × Unclear + 1 × Medium Missing + 0.5 × Low Missing` points, mapped to Low / Medium / High / Critical and estimated rework hours (`points × 2` to `points × 4`).

---

## Environment Variables

Copy `.env.example` to `.env` if running locally:

```bash
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
MOCK_MODE="false"          # Set "true" for offline deterministic demo mode
APP_URL="http://localhost:3000"
```

---

## Local Setup & Scripts

```bash
# 1. Install dependencies
npm install

# 2. Start full-stack dev server (Express + Vite middleware on port 3000)
npm run dev

# 3. Run Vitest unit tests
npm test

# 4. Type-check and build production bundle
npm run lint
npm run build

# 5. Run production server
NODE_ENV=production npm start
```

---

## Key Features

- **Click-to-Verify Evidence Highlighting**: Click any Confirmed or Unclear requirement to highlight and scroll to its exact words in the original message.
- **Hallucination Shield + "Try to fool it"**: Live log of blocked AI assumptions, careless-AI strikethrough comparison, and a live stress-test injector.
- **Ambiguity X-ray**: Click any amber vague term to see 3 plausible project interpretations and effort impacts (*"Same message, three different projects"*).
- **Rework Risk Meter**: Transparent, live-updating risk gauge with visible formula breakdown.
- **Client Reply Mode**: Generate WhatsApp/email outreach messages, paste client replies to re-verify across rounds, track Readiness progression with a sparkline, and celebrate reaching *Ready* status.
