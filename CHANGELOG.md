# FeedbackFlow — Changelog

All notable changes to this project are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.0.0] — 2026-05-31

### Added
- **AI Model Cascade Failover** — `lib/ai.ts` now automatically cascades through
  `llama-3.1-70b-versatile` → `llama3-70b-8192` before falling back to the local
  NLP engine. Rate-limit errors are detected and handled gracefully per model.
- **Few-Shot LLM Calibration** — System prompt now includes 5 hand-crafted exemplars
  teaching the model critical edge cases (discount inquiries → `low` priority, billing
  crashes → `high` priority, multi-label classification for feature questions).
- **Negation-Context Processing** — Local NLP engine now processes a 3-token sliding
  window before each sentiment keyword. Negation tokens (`not`, `never`, `don't`, etc.)
  invert the matched keyword's polarity with 80% of its original weight.
- **Weighted Term-Frequency Sentiment** — Keywords now carry tiered severity weights
  (severe: 1.5×, standard: 1.0×, mild: 0.6×) instead of flat boolean counts.
- **Joint Priority Matrix** — Priority is now computed from a combined matrix of
  category labels, sentiment score, and severe keyword presence rather than simple
  keyword lists.
- **Company-style documentation suite:**
  - `ARCHITECTURE.md` — Full system design, data flow diagrams, resilience strategy
  - `CONTRIBUTING.md` — Contributor guide with branching strategy and commit conventions
  - `CHANGELOG.md` — This file
  - `docs/AI_ENGINE.md` — Deep technical reference for the AI engine
  - `docs/API_REFERENCE.md` — REST API documentation with examples
  - `docs/DATABASE_SCHEMA.md` — Full schema, migration script, RLS hardening guide
  - `.env.example` — Environment variable template

### Changed
- `lib/ai.ts` — Complete module rewrite with comprehensive JSDoc annotations.
- LLM temperature reduced from `0.1` to `0.05` for near-deterministic classification.
- `max_tokens` set to `800` to allow sufficient reply draft generation.
- Local NLP engine: extended category keyword signal lists across all six categories.
- Summary generator now extracts context from the first sentence of the message.
- Reply draft generator now produces context-aware, tone-appropriate drafts per category combination.

### Fixed
- `CategoryDistribution.tsx` — TypeScript compiler error on `cell.value` possibly undefined.
- Priority over-escalation: simple discount/pricing questions now correctly resolve to `low`.

---

## [1.0.0] — 2026-05-23

### Added
- Initial production release of FeedbackFlow.
- Next.js 15 App Router project structure with TypeScript.
- Supabase PostgreSQL integration with global in-memory fallback (`lib/supabase.ts`).
- Groq `llama-3.1-70b-versatile` AI analysis with local NLP fallback (`lib/ai.ts`).
- Dashboard with DashboardStats, SentimentTrend, CategoryDistribution, PriorityBreakdown.
- TanStack Table v8 with global search, multi-metric filters, sorting, pagination, CSV export.
- Manual feedback submission form with live AI processing states.
- Bulk CSV drag-and-drop importer with real-time progress bar.
- Feedback detail page (`/feedback/[id]`) with status selector and editable reply composer.
- "Seed Benchmark Data" button loading 26 pre-analysed sample records.
- Light/Dark mode toggle with `localStorage` persistence and FOUC-prevention script.
- REST API: `POST /api/feedback`, `GET /api/feedback`, `GET/PATCH/DELETE /api/feedback/[id]`, `POST /api/seed`.
- Comprehensive `README.md` with Supabase SQL migration script and CSV format specification.
