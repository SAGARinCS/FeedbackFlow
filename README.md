<div align="center">

# 🌊 FeedbackFlow

### AI-Powered Customer Feedback CRM Dashboard

**Version 2.0** · Next.js 15 · TypeScript · Groq Llama-3.1-70B · Supabase · Recharts · TanStack Table

[![Build](https://img.shields.io/badge/build-passing-brightgreen)](#)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)](#)
[![License](https://img.shields.io/badge/license-MIT-lightgrey)](#)

</div>

---

FeedbackFlow is a **production-ready, AI-powered internal CRM dashboard** that helps small businesses automatically ingest customer reviews and support tickets, classify them with a 3-tier AI engine, and generate professional email reply drafts — all in real-time.

> **Zero-config:** Runs fully out-of-the-box with no API keys or database credentials required. Provide your Groq and Supabase keys to unlock production-grade AI and persistent PostgreSQL storage.

---

## ✨ Key Features

| Feature | Description |
|---|---|
| 🤖 **AI Triage Engine** | 3-tier cascade: Groq Llama-3.1-70B → Llama3-70B → Enhanced local NLP |
| 🧠 **Negation-Aware NLP** | 3-token window polarity inversion (e.g. "no crashes" → positive) |
| ⚖️ **Weighted Sentiment** | Severity-tiered keyword scoring (severe 1.5× / standard 1.0× / mild 0.6×) |
| 📊 **Live Analytics** | Sentiment trends, category distribution, priority breakdown charts |
| 🔍 **Advanced Filtering** | Search + filter by sentiment, category, priority, status simultaneously |
| 📥 **Bulk CSV Import** | Drag-and-drop CSV importer with real-time AI analysis progress bar |
| ✉️ **Reply Composer** | Editable AI-generated email drafts with save, copy, and send actions |
| 🌙 **Dark / Light Mode** | Hydration-safe theme toggle with `localStorage` persistence |
| 📤 **CSV Export** | Export any filtered view to CSV instantly |
| 🌱 **Seed Data** | One-click load of 26 high-fidelity benchmark records |

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 with custom design tokens |
| AI Model | Groq `llama-3.1-70b-versatile` (cascade → `llama3-70b-8192` → local NLP) |
| Database | Supabase (PostgreSQL) with in-memory fallback |
| Data Table | TanStack Table v8 |
| Charts | Recharts |
| Validation | Zod |

---

## 🚀 Quick Start

### Prerequisites
- Node.js ≥ 18.x, npm ≥ 9.x

### 1. Install Dependencies

```bash
cd /Users/sabpndy/.gemini/antigravity/scratch/feedbackflow
npm install --legacy-peer-deps
```

### 2. Configure Environment (Optional)

```bash
cp .env.example .env.local
```

Edit `.env.local` and add your keys:

```env
# AI Analysis (optional — local NLP engine used if absent)
GROQ_API_KEY=your_groq_api_key_here

# Database (optional — in-memory store used if absent)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
```

### 3. Run

```bash
npm run dev        # Development server → http://localhost:3000
npm run build      # Production build (verify TypeScript + compile)
npm run start      # Run production build
```

---

## 🗄️ Database Setup (Supabase)

If using Supabase, run this migration in your **SQL Editor**:

```sql
-- Custom types
CREATE TYPE sentiment_type AS ENUM ('positive', 'negative', 'neutral');
CREATE TYPE priority_type  AS ENUM ('low', 'medium', 'high');
CREATE TYPE status_type    AS ENUM ('open', 'processing', 'resolved');

-- Core table
CREATE TABLE IF NOT EXISTS feedback (
  id               UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT timezone('utc'::text, now()),
  customer_name    VARCHAR(255)   NOT NULL,
  email            VARCHAR(255)   NOT NULL,
  message          TEXT           NOT NULL,
  sentiment        sentiment_type NOT NULL DEFAULT 'neutral',
  sentiment_score  FLOAT          NOT NULL DEFAULT 0.5
                                  CHECK (sentiment_score >= 0.0 AND sentiment_score <= 1.0),
  categories       TEXT[]         NOT NULL DEFAULT '{}',
  priority         priority_type  NOT NULL DEFAULT 'medium',
  summary          TEXT           NOT NULL DEFAULT '',
  suggested_reply  TEXT           NOT NULL DEFAULT '',
  status           status_type    NOT NULL DEFAULT 'open'
);

-- Indexes
CREATE INDEX idx_feedback_created_at ON feedback (created_at DESC);
CREATE INDEX idx_feedback_sentiment  ON feedback (sentiment);
CREATE INDEX idx_feedback_priority   ON feedback (priority);
CREATE INDEX idx_feedback_status     ON feedback (status);

-- RLS (public access for internal tool)
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "feedbackflow_public_access" ON feedback
  FOR ALL TO public USING (true) WITH CHECK (true);
```

See [`docs/DATABASE_SCHEMA.md`](./docs/DATABASE_SCHEMA.md) for RLS hardening for production.

---

## 📁 CSV Import Format

Drag and drop a `.csv` file on the dashboard to bulk import feedback:

```csv
customer_name,email,message
Sarah Jenkins,sarah@techcorp.io,The export crashes with a 500 error every time!
David Chen,dchen@designs.com,The dark mode UI is absolutely stunning!
Marcus Vance,marcus@cloud.net,Is there a Slack integration on the roadmap?
```

**Flexible headers supported:** `name` / `customer_name` / `customer`, `email` / `mail`, `message` / `feedback` / `text` / `ticket`.

---

## 📖 Documentation

| Document | Description |
|---|---|
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | System design, data flow diagrams, resilience strategy |
| [`docs/AI_ENGINE.md`](./docs/AI_ENGINE.md) | AI engine technical reference, NLP mechanics, accuracy test cases |
| [`docs/API_REFERENCE.md`](./docs/API_REFERENCE.md) | Full REST API documentation with examples |
| [`docs/DATABASE_SCHEMA.md`](./docs/DATABASE_SCHEMA.md) | Schema, migration SQL, RLS hardening |
| [`CONTRIBUTING.md`](./CONTRIBUTING.md) | Contribution guide, branching strategy, commit conventions |
| [`CHANGELOG.md`](./CHANGELOG.md) | Version history |

---

## 🤖 AI Engine — How It Works

The AI engine (`lib/ai.ts`) uses a **3-tier cascade strategy**:

```
Input text
    │
    ├─ GROQ_API_KEY present?
    │       │
    │       ├─ llama-3.1-70b-versatile ──→ success? Return result
    │       │       │ (rate-limited / unavailable)
    │       └─ llama3-70b-8192 ──────────→ success? Return result
    │               │ (all Groq fails)
    └───────────────▼
         Enhanced Local NLP Engine
         ├─ Weighted term-frequency sentiment (severity tiers)
         ├─ 3-token negation-context processing
         ├─ Multi-label category classification
         └─ Joint priority matrix (category × score × severe keywords)
```

The local engine is sophisticated enough to handle subtle phrasing correctly:

| Input | Expected Output |
|---|---|
| `"no crashes at all this week"` | `positive` (negation inverts `crash`) |
| `"not great, keeps lagging"` | `negative`, priority `medium` |
| `"Do you offer startup discounts?"` | `low` priority, category `Question` |
| `"500 error on export, urgent!"` | `high` priority, categories `[Bug Report, Complaint]` |

---

## 🛡️ Resilience Design

| Failure Scenario | System Response |
|---|---|
| No `GROQ_API_KEY` | Local NLP engine activates immediately |
| Groq rate limit (primary model) | Cascade to `llama3-70b-8192` |
| All Groq models fail | Local NLP engine with console warning |
| No Supabase credentials | Global in-memory Node.js store |
| Supabase connection error | Falls back to in-memory with error log |

---

## 📄 License

MIT © 2026 FeedbackFlow Engineering Team
