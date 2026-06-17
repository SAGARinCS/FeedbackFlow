# FeedbackFlow AI Engine — Technical Reference

> **Module:** `lib/ai.ts`
> **Version:** 2.0 (Phase 2 — Enhanced Accuracy)

---

## Overview

The FeedbackFlow AI Engine is a **3-tier cascade classifier** that analyses free-form customer feedback text and returns a structured triage report. It is designed for high accuracy, resilience, and zero-config operability.

---

## Output Schema

```typescript
interface AIAnalysisResult {
  sentiment:       "positive" | "negative" | "neutral";
  sentiment_score: number;    // 0.0 → highly negative, 1.0 → highly positive
  categories:      string[];  // Multi-label: see Category Reference below
  priority:        "high" | "medium" | "low";
  summary:         string;    // Single sentence ≤ 20 words
  suggested_reply: string;    // Professional email draft
}
```

---

## Tier 1 & 2 — Groq LLM Analysis

### Models (cascade order)

| Order | Model                      | Context Window | Notes                        |
|-------|----------------------------|----------------|------------------------------|
| 1st   | `llama-3.1-70b-versatile`  | 128 K tokens   | Primary — highest quality    |
| 2nd   | `llama3-70b-8192`          | 8 K tokens     | Cascade — rate-limit fallback|

### Prompt Design

The system prompt employs **few-shot calibration** with five carefully crafted exemplars that teach the model edge cases:

| Exemplar Input                                    | Key Calibration                           |
|---------------------------------------------------|-------------------------------------------|
| "Do you offer startup discounts?"                 | Questions → `low` priority, not `high`    |
| "CSV crashes with 500 error, urgent help!"        | Bug + Complaint → `high` priority         |
| "Dark mode is absolutely stunning!"               | Pure praise → `low` priority, score ≥ 0.95|
| "Can I upload our company logo?"                  | Question + Feature Request (multi-label)  |
| "I was charged twice, need immediate refund"      | Billing complaint → `high` priority       |

### Model Parameters

```typescript
temperature:     0.05   // Near-deterministic → consistent classification
max_tokens:      800    // Sufficient for reply drafts
response_format: { type: "json_object" }  // Strict JSON mode
```

### Response Validation

Every LLM response is passed through `validateAndNormalize()` which:
- Checks enum membership for `sentiment` and `priority`
- Clamps `sentiment_score` to `[0.0, 1.0]`
- Filters `categories` to the known allowed set
- Provides sensible defaults for any missing or malformed fields

---

## Tier 3 — Enhanced Local NLP Engine

Activates when:
1. No `GROQ_API_KEY` is configured, **or**
2. All Groq API calls fail (rate-limit, network, model unavailability)

### Phase 1: Weighted Term-Frequency Sentiment

Keywords are arranged in **severity tiers** rather than flat boolean matches:

#### Negative Lexicon

| Severity | Weight | Example Terms                                         |
|----------|--------|-------------------------------------------------------|
| Severe   | 1.5    | `crash`, `outage`, `locked out`, `500 error`, `worst` |
| Standard | 1.0    | `error`, `bug`, `fail`, `frustrated`, `refund`        |
| Mild     | 0.6    | `slow`, `lag`, `confusing`, `outdated`, `difficult`   |

#### Positive Lexicon

| Tier     | Weight | Example Terms                                          |
|----------|--------|--------------------------------------------------------|
| High     | 1.3    | `love`, `stunning`, `brilliant`, `game-changer`        |
| Standard | 1.0    | `great`, `excellent`, `smooth`, `helpful`, `impressed` |
| Mild     | 0.7    | `good`, `okay`, `decent`, `appreciate`, `thanks`       |

#### Sentiment Score Derivation

```
positiveWeight + negativeWeight = total

normalised = positiveWeight / total

score bands:
  normalised ≥ 0.65  → sentiment = "positive", score ∈ [0.60, 0.99]
  normalised ≤ 0.35  → sentiment = "negative", score ∈ [0.01, 0.28]
  0.35 < normalised < 0.65 → sentiment = "neutral", score ∈ [0.45, 0.54]
```

### Phase 2: Negation-Context Processing

A **3-token sliding window** inspects the tokens preceding each matched keyword. If a negation token appears within the window, the keyword's sentiment contribution is **inverted**.

```
Negation tokens: not, no, never, don't, doesn't, didn't, won't,
                 wouldn't, can't, cannot, isn't, aren't, wasn't,
                 weren't, hardly, barely, neither, nor, nothing,
                 nowhere, nobody
```

#### Examples

| Input phrase          | Matched keyword | Negated? | Contribution         |
|-----------------------|-----------------|----------|----------------------|
| `"love the feature"`  | `love` (+1.3)   | No       | +1.3 positive        |
| `"don't love it"`     | `love` (+1.3)   | Yes      | +0.78 **negative**   |
| `"no lag today"`      | `lag` (-0.6)    | Yes      | +0.36 **positive**   |
| `"never crashes"`     | `crash` (-1.5)  | Yes      | +0.90 **positive**   |
| `"not great at all"`  | `great` (+1.0)  | Yes      | +0.60 **negative**   |

### Phase 3: Multi-label Category Classification

Each category has an extended keyword signal list. All matching categories are applied simultaneously (multi-label).

| Category         | Signal Examples                                                    |
|------------------|--------------------------------------------------------------------|
| Bug Report       | `crash`, `error`, `500`, `glitch`, `not working`, `timeout`       |
| Feature Request  | `integrate`, `white-label`, `roadmap`, `add`, `bulk`, `webhook`   |
| Complaint        | `frustrated`, `refund`, `ridiculous`, `locked out`, `angry`       |
| Praise           | `love`, `brilliant`, `game changer`, `highly recommend`            |
| Question         | `how do`, `is there`, `do you`, `what are`, `pricing`, `plans`    |
| Other            | Default when no signals match                                      |

### Phase 4: Joint Priority Matrix

Priority is computed from a **combination of signals** — no single signal dominates in isolation:

```
if any SEVERE keyword present            → HIGH
if Bug + Complaint + score < 0.30       → HIGH
if Bug Report + score < 0.40            → HIGH
if Complaint + score < 0.35             → HIGH
if Bug Report or Complaint (alone)      → MEDIUM
if Feature Request                      → MEDIUM
if score > 0.75 (no bug/complaint)      → LOW
if Question or Praise only              → LOW
else                                    → MEDIUM
```

**Severe keyword triggers (always HIGH):**
`crash`, `crashes`, `crashing`, `outage`, `down`, `locked out`,
`500 error`, `security breach`, `data loss`, `unresponsive`, `refund`,
`charged twice`, `double charge`, `duplicate charge`, `emergency`, `critical`

---

## Accuracy Validation Test Cases

Use these prompts to manually verify classification quality after changes to `lib/ai.ts`:

```
# Negation inversion tests
"We love the new UI and we've had no crashes at all this week."
→ Expected: sentiment=positive, score≥0.75, priority=low

"The system is not great and won't stop lagging."
→ Expected: sentiment=negative, priority=medium (mild lag, not severe)

"I've never had a crash and the performance is excellent."
→ Expected: sentiment=positive, score≥0.85, priority=low

# Severity tier tests
"The export completely crashes with a 500 error. This is critical."
→ Expected: sentiment=negative, score≤0.15, priority=high, categories=[Bug Report, Complaint]

"It's a bit slow sometimes."
→ Expected: sentiment=neutral or negative, priority=medium (mild weight)

# Multi-label + priority edge cases
"Do you offer discounts for startups?"
→ Expected: categories=[Question], priority=low

"Can I white-label the dashboard with our brand?"
→ Expected: categories=[Question, Feature Request], priority=low/medium

"I was charged twice and need an immediate refund."
→ Expected: priority=high, categories=[Complaint]
```

---

## Extending the Engine

### Adding a new sentiment keyword
Add to `NEGATIVE_LEXICON` or `POSITIVE_LEXICON` in `lib/ai.ts`:
```typescript
["your-term", 1.0],  // adjust weight based on severity
```

### Adding a new category
1. Add signal keywords to the appropriate array in `classifyCategories()`.
2. Add a reply template branch in `generateReply()`.
3. Add a summary template branch in `generateSummary()`.
4. Add the category name to `VALID_CATEGORIES` in `validateAndNormalize()`.

### Adjusting the priority matrix
Edit the `computePriority()` function. The matrix is expressed as ordered `if` conditions — place higher-specificity conditions before lower-specificity ones.
