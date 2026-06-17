# FeedbackFlow — Database Schema Reference

> **Supported Database:** Supabase (PostgreSQL 15+)
> **Fallback:** Node.js in-memory global store (zero-config)

---

## Table: `feedback`

The single core table that stores all ingested customer feedback records along with their AI-computed triage metadata.

### Column Definitions

| Column           | Type          | Nullable | Default                      | Description                                   |
|------------------|---------------|----------|------------------------------|-----------------------------------------------|
| `id`             | `uuid`        | No       | `gen_random_uuid()`          | Primary key                                   |
| `created_at`     | `timestamptz` | No       | `timezone('utc', now())`     | Record creation timestamp (UTC)               |
| `customer_name`  | `varchar(255)`| No       | —                            | Full name of the customer                     |
| `email`          | `varchar(255)`| No       | —                            | Customer email address                        |
| `message`        | `text`        | No       | —                            | Raw feedback message body                     |
| `sentiment`      | `sentiment_type`| No     | `'neutral'`                  | AI-classified sentiment class                 |
| `sentiment_score`| `float`       | No       | `0.5`                        | Confidence score: 0.0 (negative) → 1.0 (positive) |
| `categories`     | `text[]`      | No       | `'{}'`                       | Multi-label category array                    |
| `priority`       | `priority_type`| No      | `'medium'`                   | AI-assigned urgency level                     |
| `summary`        | `text`        | No       | —                            | AI-generated one-sentence summary             |
| `suggested_reply`| `text`        | No       | —                            | AI-generated professional email reply draft   |
| `status`         | `status_type` | No       | `'open'`                     | Workflow status                               |

### Custom ENUM Types

```sql
CREATE TYPE sentiment_type AS ENUM ('positive', 'negative', 'neutral');
CREATE TYPE priority_type  AS ENUM ('low', 'medium', 'high');
CREATE TYPE status_type    AS ENUM ('open', 'processing', 'resolved');
```

---

## Complete Migration Script

Execute this in your **Supabase SQL Editor** to create the full schema from scratch:

```sql
-- ============================================================
-- FeedbackFlow — Database Migration v2.0
-- ============================================================

-- 1. Custom ENUM types
CREATE TYPE sentiment_type AS ENUM ('positive', 'negative', 'neutral');
CREATE TYPE priority_type  AS ENUM ('low', 'medium', 'high');
CREATE TYPE status_type    AS ENUM ('open', 'processing', 'resolved');

-- 2. Core feedback table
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

-- 3. Indexes for common query patterns
CREATE INDEX idx_feedback_created_at    ON feedback (created_at DESC);
CREATE INDEX idx_feedback_sentiment     ON feedback (sentiment);
CREATE INDEX idx_feedback_priority      ON feedback (priority);
CREATE INDEX idx_feedback_status        ON feedback (status);
CREATE INDEX idx_feedback_email         ON feedback (email);

-- 4. Row Level Security
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

-- Public read + write (internal tool — tighten for multi-tenant use)
CREATE POLICY "feedbackflow_public_access"
  ON feedback FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);

-- ============================================================
-- Optional: Analytics helper view
-- ============================================================
CREATE OR REPLACE VIEW feedback_analytics AS
SELECT
  DATE_TRUNC('day', created_at)                     AS day,
  COUNT(*)                                          AS total,
  AVG(sentiment_score)                              AS avg_sentiment,
  COUNT(*) FILTER (WHERE sentiment = 'positive')    AS positive_count,
  COUNT(*) FILTER (WHERE sentiment = 'negative')    AS negative_count,
  COUNT(*) FILTER (WHERE sentiment = 'neutral')     AS neutral_count,
  COUNT(*) FILTER (WHERE priority  = 'high')        AS high_priority_count,
  COUNT(*) FILTER (WHERE status    = 'resolved')    AS resolved_count
FROM feedback
GROUP BY DATE_TRUNC('day', created_at)
ORDER BY day DESC;
```

---

## Supabase RLS — Production Hardening

For a multi-tenant or user-authenticated deployment, replace the public access policy with:

```sql
-- Remove public policy
DROP POLICY "feedbackflow_public_access" ON feedback;

-- Authenticated users only
CREATE POLICY "authenticated_read"
  ON feedback FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "authenticated_insert"
  ON feedback FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "authenticated_update"
  ON feedback FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "authenticated_delete"
  ON feedback FOR DELETE
  TO authenticated
  USING (true);
```

Then configure Supabase Auth in the application and pass the user JWT to the client.

---

## Categories Reference

The `categories` column stores a PostgreSQL text array (`TEXT[]`). Valid values:

```
"Bug Report"       — Technical malfunction or system error
"Feature Request"  — Request for new functionality
"Complaint"        — Expressed frustration or dissatisfaction
"Praise"           — Positive feedback
"Question"         — Information or support inquiry
"Other"            — Uncategorised feedback
```

A single record may have **multiple categories** simultaneously (multi-label classification).

---

## In-Memory Fallback Schema

When Supabase is not configured, the application uses a Node.js `global` object as a persistent in-memory store. Records conform to the same `Feedback` TypeScript interface. The mock IDs follow the pattern:

```
mock-id-{index}          (seeded records)
mock-id-{timestamp}-{random}  (new submissions)
```

Data persists for the lifetime of the Node.js process. A server restart clears the in-memory store (unless the seed route is called again).
