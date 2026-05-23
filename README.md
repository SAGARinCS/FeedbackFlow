# FeedbackFlow 🌊 | AI Customer Feedback CRM Dashboard

FeedbackFlow is a production-ready, AI-powered internal CRM dashboard designed for small businesses to automatically ingest, analyze, prioritize, and respond to customer reviews, emails, and support tickets in real-time.

Built using **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Recharts**, **TanStack Table**, **Supabase**, and **Groq Llama-3.1-70B**, the application automatically runs sentiment classification, multi-label categorizations, priority gravity assignments, drafts empathetic email auto-replies, and aggregates insights on an interactive analytics dashboard.

---

## 🚀 Resilient Dual-Mode Architecture (Zero-Config)

FeedbackFlow is engineered with a **zero-config runnability** standard:
- **Sandbox Fallback Mode (Default)**: If no environment credentials are set, the application works *instantly* out of the box. It loads state-persisted database operations to an in-memory server cache bound to the Node.js global context (safe from Next.js HMR refreshes) and runs a semantic NLP heuristics engine to classify incoming tickets.
- **Production Mode**: As soon as you define your Supabase and Groq keys in your `.env.local` file, the application automatically elevates to leverage a **live PostgreSQL database** and the **Groq Llama-3.1-70B model** in strict JSON-schema mode for advanced triaging and email drafting.

---

## ⚙️ Quick Start

### 1. Clone & Set Up Directory
Ensure you have Node.js 18+ installed on your machine.
```bash
# Navigate to the project folder
cd /Users/sabpndy/.gemini/antigravity/scratch/feedbackflow

# Install all dependencies (with legacy-peer-deps to prevent Next 15 / React 19 type overrides)
npm install --legacy-peer-deps
```

### 2. Configure Environment Variables
Create a file named `.env.local` in the root of the project:
```env
# =========================================================================
# FEEDBACKFLOW ENVIRONMENT VARIABLES
# =========================================================================

# 1. Groq Cloud SDK API Key (For Llama 3.1 70B AI Categorization & Auto-Replies)
# Obtain from: https://console.groq.com/
GROQ_API_KEY=YOUR_GROQ_API_KEY_HERE

# 2. Supabase Client Keys (For PostgreSQL Storage & Analytics)
# Obtain from your Supabase Project Settings > API
NEXT_PUBLIC_SUPABASE_URL=https://your-supabase-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-public-jwt-key
```

### 3. Run Locally in Development
```bash
# Launch the development server
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser to view the CRM.

---

## 🗄️ Supabase PostgreSQL Schema Script

If you are elevating to **Production Mode**, open your [Supabase Workspace SQL Editor](https://supabase.com) and execute this script to construct the `feedback` table and configure access permissions:

```sql
-- 1. Create custom types for strict validations
CREATE TYPE sentiment_type AS ENUM ('positive', 'negative', 'neutral');
CREATE TYPE priority_type AS ENUM ('low', 'medium', 'high');
CREATE TYPE status_type AS ENUM ('open', 'processing', 'resolved');

-- 2. Create the core feedback queue table
CREATE TABLE feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  sentiment sentiment_type NOT NULL DEFAULT 'neutral',
  sentiment_score FLOAT NOT NULL DEFAULT 0.5,
  categories TEXT[] NOT NULL DEFAULT '{}',
  priority priority_type NOT NULL DEFAULT 'medium',
  summary TEXT NOT NULL,
  suggested_reply TEXT NOT NULL,
  status status_type NOT NULL DEFAULT 'open'
);

-- 3. Configure Row-Level Security (RLS) policies
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read and write access" ON feedback 
  FOR ALL TO public USING (true) WITH CHECK (true);

-- 4. Set performance query indexes
CREATE INDEX idx_feedback_sentiment ON feedback (sentiment);
CREATE INDEX idx_feedback_priority ON feedback (priority);
CREATE INDEX idx_feedback_status ON feedback (status);
```

---

## 📁 CSV Import Specification

FeedbackFlow incorporates a resilient client-side CSV drag-and-drop parser. To batch-import historical feedback, upload a `.csv` file matching this header template:

```csv
customer_name,email,message
Sarah Jenkins,sarah@techcorp.io,The export keeps crashing with a 500 error!
David Chen,dchen@designs.com,The dark mode UI is absolutely stunning, fantastic job!
Marcus Vance,marcus.v@cloudscale.net,Do you plan on adding Slack integration?
```

*Note: The importer is flexible and automatically tolerates alternative headers like `name`, `customer`, `mail`, `text`, `ticket`, or `feedback`.*

---

## 🛠️ Main Tech Stack Used

- **Next.js 15 (App Router)**: Fast, server-side rendered layouts and robust serverless backend routes.
- **TypeScript**: Standard strict typing across state variables, CRM databases, and API interfaces.
- **Tailwind CSS**: Seamless responsive SaaS theme styling with fully support for Dark Mode transition layers.
- **TanStack Table (`@tanstack/react-table`)**: Fast filterable grids supporting alphanumeric queries, column sorting, status triage filters, and active CSV downloads.
- **Recharts**: Beautiful animated area charts, Doughnuts, and rounded priority bars for real-time workload forecasting.
- **Groq Cloud SDK**: Llama-3.1-70B model API executing secure, micro-temperature triaging prompts with JSON responses.
- **Zod Schema Validator**: Input contract checks safeguarding API ingestion routes.
