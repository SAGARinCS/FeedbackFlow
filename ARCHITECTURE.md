# FeedbackFlow — System Architecture

> **Version:** 2.0 (Phase 2 — Enhanced AI Engine)
> **Last updated:** May 2026
> **Maintainers:** FeedbackFlow Engineering Team

---

## Table of Contents

1. [Overview](#overview)
2. [High-Level Architecture Diagram](#high-level-architecture-diagram)
3. [Directory Structure](#directory-structure)
4. [Layer Descriptions](#layer-descriptions)
   - [Presentation Layer](#presentation-layer)
   - [API Layer](#api-layer)
   - [AI Engine Layer](#ai-engine-layer)
   - [Data Access Layer](#data-access-layer)
5. [AI Engine Deep Dive](#ai-engine-deep-dive)
6. [Data Flow](#data-flow)
7. [Resilience Strategy](#resilience-strategy)
8. [Environment Configuration](#environment-configuration)

---

## Overview

FeedbackFlow is a full-stack **Next.js 15 (App Router)** application built on a layered architecture separating concerns cleanly across presentation, API routing, AI analysis, and data persistence.

The application is designed around a **zero-config first** principle: it runs fully out-of-the-box with no external dependencies by engaging its built-in fallback engines, and seamlessly elevates to production-grade services (Groq Cloud + Supabase PostgreSQL) when credentials are supplied.

---

## High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                      Browser / Client                           │
│                                                                 │
│  ┌───────────────────┐    ┌──────────────────────────────────┐  │
│  │  /dashboard       │    │  /feedback/[id]                  │  │
│  │  DashboardStats   │    │  Detail panel + Reply Composer   │  │
│  │  SentimentTrend   │    │  Status selector + Delete        │  │
│  │  CategoryDist.    │    └──────────────────────────────────┘  │
│  │  PriorityBreak.   │                                          │
│  │  FeedbackCard     │    ┌──────────────────────────────────┐  │
│  │  FeedbackTable    │    │  ThemeToggleWrapper (layout)     │  │
│  └───────────────────┘    └──────────────────────────────────┘  │
└───────────────────────────┬─────────────────────────────────────┘
                            │ HTTP fetch()
┌───────────────────────────▼─────────────────────────────────────┐
│                     Next.js API Routes                          │
│                                                                 │
│  POST /api/feedback     ← Ingest + trigger AI analysis          │
│  GET  /api/feedback     ← Fetch all feedback records            │
│  GET  /api/feedback/[id]← Single record lookup                  │
│  PATCH /api/feedback/[id]← Status / reply update               │
│  DELETE /api/feedback/[id]← Soft delete                        │
│  POST /api/seed         ← Bulk seed 26 sample records          │
└───────────┬──────────────────────────┬──────────────────────────┘
            │                          │
┌───────────▼──────────┐  ┌───────────▼────────────────────────┐
│   lib/ai.ts          │  │   lib/supabase.ts                  │
│   AI Engine          │  │   Data Access Layer (DAL)          │
│                      │  │                                    │
│  1. Groq Cloud       │  │  if SUPABASE_URL configured:       │
│     llama-3.1-70b    │  │    → @supabase/supabase-js client  │
│     (primary)        │  │  else:                             │
│  2. Groq Cloud       │  │    → global Node.js in-memory DB   │
│     llama3-70b-8192  │  │      (HMR-safe, staggered dates)   │
│     (cascade)        │  └────────────────────────────────────┘
│  3. Local NLP Engine │               │
│     (offline fallback│  ┌────────────▼───────────────────────┐
│     with negation +  │  │   Supabase PostgreSQL              │
│     weighted scoring)│  │   (Production)                     │
└──────────────────────┘  └────────────────────────────────────┘
```

---

## Directory Structure

```
feedbackflow/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root HTML shell, FOUC-prevention script
│   ├── page.tsx                  # Root redirect → /dashboard
│   ├── globals.css               # Tailwind v4 design tokens (light + dark)
│   ├── dashboard/
│   │   └── page.tsx              # Main CRM analytics dashboard (client)
│   ├── feedback/
│   │   └── [id]/
│   │       └── page.tsx          # Single ticket detail + reply composer (client)
│   └── api/
│       ├── feedback/
│       │   ├── route.ts          # GET all / POST ingest + AI analyse
│       │   └── [id]/
│       │       └── route.ts      # GET / PATCH / DELETE single record
│       └── seed/
│           └── route.ts          # POST bulk seed with mock data
│
├── components/                   # Shared React components
│   ├── ThemeToggleWrapper.tsx    # Client layout shell, navbar, theme toggle
│   ├── DashboardStats.tsx        # KPI metric cards
│   ├── FeedbackCard.tsx          # Manual form + CSV drag-and-drop importer
│   ├── FeedbackTable.tsx         # TanStack Table with filters + CSV export
│   └── Charts/
│       ├── SentimentTrend.tsx    # Recharts area chart (daily sentiment)
│       ├── CategoryDistribution.tsx # Recharts pie/doughnut chart
│       └── PriorityBreakdown.tsx # Recharts horizontal bar chart
│
├── lib/                          # Core server-side libraries
│   ├── ai.ts                     # AI analysis engine (Groq + local NLP)
│   ├── supabase.ts               # Data access layer (Supabase + mock DB)
│   └── types.ts                  # Shared TypeScript type definitions
│
├── utils/
│   └── mockData.ts               # 26 pre-analysed seed feedback records
│
├── ARCHITECTURE.md               # This document
├── CONTRIBUTING.md               # Contributor guide
├── CHANGELOG.md                  # Version history
├── README.md                     # Setup + quick start guide
├── docs/
│   ├── AI_ENGINE.md              # AI engine technical reference
│   ├── API_REFERENCE.md          # REST API documentation
│   └── DATABASE_SCHEMA.md       # Database schema + migration scripts
└── .env.example                  # Environment variable template
```

---

## Layer Descriptions

### Presentation Layer

Built with **React 19** + **Next.js 15 App Router** using `"use client"` boundaries only where needed (charts, interactive forms, state-driven UI). Server components are used for layouts to maximise performance.

**Key components:**
- `ThemeToggleWrapper` — manages hydration-safe light/dark theme persistence via `localStorage` + `document.documentElement.classList`.
- `FeedbackTable` — a full-featured **TanStack Table v8** grid with client-side global search, multi-metric dropdown filters, column sorting, pagination, and real-time CSV export.
- `Charts/*` — client-only Recharts wrappers with custom tooltips themed to match CSS variables.

### API Layer

All business logic routes are implemented as **Next.js Route Handlers** under `app/api/`. They are stateless, TypeScript-typed, and use **Zod** for request body validation.

Routes follow **REST conventions** and return standard HTTP status codes.

### AI Engine Layer

See [AI Engine Deep Dive](#ai-engine-deep-dive) below.

### Data Access Layer

`lib/supabase.ts` exposes a unified `dbService` object that implements a clean interface (`getAll`, `getById`, `insert`, `update`, `delete`, `seed`) regardless of the backing store.

When **Supabase** is configured, it delegates to the official `@supabase/supabase-js` client. Otherwise it maintains a Node.js `global` object as a persistent in-memory store, safe from Next.js Hot Module Replacement refreshes in development.

---

## AI Engine Deep Dive

See the dedicated **[AI Engine Reference](./docs/AI_ENGINE.md)** for full technical details.

### Summary

The AI engine (`lib/ai.ts`) implements a **3-tier cascade strategy:**

| Tier | Engine                          | When Active                                 |
|------|---------------------------------|---------------------------------------------|
| 1    | Groq `llama-3.1-70b-versatile`  | `GROQ_API_KEY` set + model available        |
| 2    | Groq `llama3-70b-8192`          | Tier 1 rate-limited or unavailable          |
| 3    | Enhanced Local NLP Engine       | All Groq tiers fail, or no API key          |

The local NLP engine implements:
- **Weighted term-frequency sentiment** with severity tiers
- **Negation-context processing** (3-token window polarity inversion)
- **Multi-label category classification** with extended keyword signals
- **Joint priority matrix** combining categories × sentiment score × severe keywords

---

## Data Flow

### New Feedback Submission

```
User submits form
      │
      ▼
POST /api/feedback
      │
      ├─ Zod validation (customer_name, email, message)
      │
      ├─ analyzeFeedback(message)   ← lib/ai.ts
      │       │
      │       ├─ [Groq llama-3.1-70b-versatile] → JSON response
      │       ├─ [Groq llama3-70b-8192]         → JSON response (cascade)
      │       └─ [Local NLP Engine]              → computed result (fallback)
      │
      ├─ dbService.insert(payload)  ← lib/supabase.ts
      │       │
      │       ├─ [Supabase PostgreSQL]           → INSERT INTO feedback
      │       └─ [In-memory global store]        → array.push()
      │
      └─ 201 Created { ...feedbackRecord }
```

### Dashboard Load

```
GET /api/feedback
      │
      └─ dbService.getAll()
              │
              ├─ [Supabase] → SELECT * ORDER BY created_at DESC
              └─ [Mock]     → [...globalForDb.serverMockDb].sort(...)

Client receives []Feedback
      │
      ├─ DashboardStats.tsx  (aggregate computations, client-side)
      ├─ SentimentTrend.tsx  (group by date, rolling avg)
      ├─ CategoryDistribution.tsx (multi-label count)
      ├─ PriorityBreakdown.tsx    (count by priority)
      └─ FeedbackTable.tsx   (TanStack filter + sort + paginate)
```

---

## Resilience Strategy

| Failure Scenario                    | System Response                                      |
|-------------------------------------|------------------------------------------------------|
| No `GROQ_API_KEY` configured        | Local NLP engine activates automatically             |
| Groq rate limit on primary model    | Cascade to `llama3-70b-8192`                         |
| All Groq models unavailable         | Local NLP engine activates with console warning      |
| No Supabase credentials             | Global in-memory store used (data persists per process)|
| Supabase connection failure at runtime | Falls back to in-memory store with console error   |
| TypeScript build errors             | CI refuses to deploy; developer notified immediately |

---

## Environment Configuration

| Variable                        | Required | Description                                  |
|---------------------------------|----------|----------------------------------------------|
| `GROQ_API_KEY`                  | Optional | Groq Cloud API key for LLM analysis          |
| `NEXT_PUBLIC_SUPABASE_URL`      | Optional | Supabase project URL                         |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional | Supabase anonymous (public) key              |

Copy `.env.example` to `.env.local` and fill in the values you have. The application is fully functional with **zero variables set**.
