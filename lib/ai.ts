/**
 * @file lib/ai.ts
 * @description FeedbackFlow AI Analysis Engine
 *
 * This module is the core intelligence layer of FeedbackFlow. It exposes a single
 * public function `analyzeFeedback(text)` that produces a rich, structured triage
 * report for any incoming customer feedback message.
 *
 * Execution strategy (in priority order):
 *  1. Groq Cloud — llama-3.1-70b-versatile  (fastest, most accurate)
 *  2. Groq Cloud — llama3-70b-8192          (cascade fallback on rate-limit / model unavailability)
 *  3. Local NLP Heuristic Engine             (zero-config offline fallback)
 *
 * The local NLP engine implements:
 *  - Negation-context processing  (inverts polarity within a 3-token window)
 *  - Weighted term-frequency scoring (severity tiers: severe / mild / positive)
 *  - Joint category × sentiment priority matrix
 *
 * @module ai
 */

import Groq from "groq-sdk";
import { AIAnalysisResult, Sentiment, Priority } from "./types";

// ---------------------------------------------------------------------------
// Groq client initialisation
// ---------------------------------------------------------------------------

const apiKey = process.env.GROQ_API_KEY?.trim() ?? "";
const hasApiKey = apiKey !== "" && apiKey !== "YOUR_GROQ_API_KEY";

const groq = hasApiKey ? new Groq({ apiKey }) : null;

// Models attempted in order during cascade failover
const MODEL_CASCADE: string[] = [
  "llama-3.1-70b-versatile",
  "llama3-70b-8192",
];

// ---------------------------------------------------------------------------
// Few-shot exemplar set — calibrates LLM on known edge cases
// ---------------------------------------------------------------------------

const FEW_SHOT_EXAMPLES = `
## Exemplar set (for calibration — do NOT echo these back)

INPUT: "Do you offer any discount plans for startups?"
OUTPUT: {"sentiment":"neutral","sentiment_score":0.52,"categories":["Question"],"priority":"low","summary":"Customer inquires about startup discount pricing options.","suggested_reply":"Hello,\\n\\nThank you for reaching out! We do offer special startup and non-profit pricing tiers.\\n\\nPlease reply with your company details and we will share the applicable plan.\\n\\nBest regards,\\nThe FeedbackFlow Support Team"}

INPUT: "Our billing CSV export crashes with a 500 error every single time. This is urgent — our accounting team needs these files today."
OUTPUT: {"sentiment":"negative","sentiment_score":0.08,"categories":["Bug Report","Complaint"],"priority":"high","summary":"Critical CSV billing export crash blocking accounting operations.","suggested_reply":"Dear Customer,\\n\\nI sincerely apologise for the disruption this is causing. Our engineering team has been alerted and is treating this as a P1 incident.\\n\\nA hotfix will be deployed within 2 hours. In the meantime I have manually exported your report and attached it here.\\n\\nBest regards,\\nThe FeedbackFlow Support Team"}

INPUT: "The new UI dark mode is absolutely stunning. Super smooth transitions — great work!"
OUTPUT: {"sentiment":"positive","sentiment_score":0.97,"categories":["Praise"],"priority":"low","summary":"Customer praises the new dark mode UI design and transitions.","suggested_reply":"Hi,\\n\\nThank you so much for the kind words! We are thrilled you are enjoying the new design.\\n\\nWe have more improvements coming soon — stay tuned!\\n\\nWarmly,\\nThe FeedbackFlow Team"}

INPUT: "Can I upload our company logo to white-label the customer forms?"
OUTPUT: {"sentiment":"neutral","sentiment_score":0.55,"categories":["Question","Feature Request"],"priority":"low","summary":"Customer asks about white-label branding options for customer-facing forms.","suggested_reply":"Hello,\\n\\nYes! Custom branding is available on our Enterprise plan.\\n\\nI would love to schedule a quick demo to show you how it works. What time suits you?\\n\\nBest regards,\\nThe FeedbackFlow Growth Team"}

INPUT: "I was charged twice this month. I need an immediate refund for the duplicate invoice."
OUTPUT: {"sentiment":"negative","sentiment_score":0.11,"categories":["Complaint"],"priority":"high","summary":"Customer reports an urgent duplicate billing charge and requests refund.","suggested_reply":"Dear Customer,\\n\\nI sincerely apologise for this billing error. I have confirmed the duplicate charge and issued a full refund immediately.\\n\\nIt will reflect in your account within 3–5 business days.\\n\\nSincerely,\\nThe FeedbackFlow Billing Team"}
`;

// ---------------------------------------------------------------------------
// System prompt factory — rich schema + exemplars
// ---------------------------------------------------------------------------

function buildSystemPrompt(): string {
  return `You are FeedbackFlow's core AI triage engine — an expert support analyst trained to classify customer feedback with precision.

Analyse the customer message and return ONLY a valid raw JSON object (no markdown, no explanation) matching this exact TypeScript schema:

{
  "sentiment": "positive" | "negative" | "neutral",
  "sentiment_score": number,   // 0.0 = maximum frustration, 1.0 = maximum delight. Neutral ≈ 0.5.
  "categories": string[],      // One or more of: "Bug Report" | "Feature Request" | "Complaint" | "Praise" | "Question" | "Other"
  "priority": "high" | "medium" | "low",
  "summary": string,           // Single concise sentence ≤ 20 words describing the core issue or feedback.
  "suggested_reply": string    // Professional, empathetic email draft. Sign off as "The FeedbackFlow Support Team". Use \\n for newlines.
}

Priority assignment rules (apply strictly):
- "high"   → Billing errors, data loss, system outages, crashes, security issues, or sentiment_score < 0.25
- "medium" → Bugs without urgency, UX complaints, general problems, or sentiment_score 0.25–0.55
- "low"    → Praise, general questions, feature requests, branding queries, or sentiment_score > 0.7 with no bug/complaint

Category multi-label rules:
- Apply ALL categories that fit — feedback can have multiple labels.
- "Bug Report" requires a technical malfunction description.
- "Complaint" requires expressed frustration or dissatisfaction.
- A polite feature question can be BOTH "Question" AND "Feature Request".

${FEW_SHOT_EXAMPLES}

Now analyse the following customer message:`;
}

// ---------------------------------------------------------------------------
// Response schema validation helper
// ---------------------------------------------------------------------------

function validateAndNormalize(raw: Record<string, unknown>): AIAnalysisResult {
  const VALID_SENTIMENTS: Sentiment[] = ["positive", "negative", "neutral"];
  const VALID_PRIORITIES: Priority[] = ["high", "medium", "low"];
  const VALID_CATEGORIES = ["Bug Report", "Feature Request", "Complaint", "Praise", "Question", "Other"];

  const sentiment: Sentiment = VALID_SENTIMENTS.includes(raw.sentiment as Sentiment)
    ? (raw.sentiment as Sentiment)
    : "neutral";

  const rawScore = Number(raw.sentiment_score);
  const sentiment_score = isNaN(rawScore)
    ? 0.5
    : parseFloat(Math.min(1, Math.max(0, rawScore)).toFixed(2));

  const rawCats = Array.isArray(raw.categories) ? raw.categories : [];
  const categories = rawCats
    .filter((c) => typeof c === "string" && VALID_CATEGORIES.includes(c))
    .length > 0
    ? rawCats.filter((c) => typeof c === "string" && VALID_CATEGORIES.includes(c)) as string[]
    : ["Other"];

  const priority: Priority = VALID_PRIORITIES.includes(raw.priority as Priority)
    ? (raw.priority as Priority)
    : "medium";

  const summary =
    typeof raw.summary === "string" && raw.summary.trim() !== ""
      ? raw.summary.trim()
      : "Customer submitted general feedback regarding product usage.";

  const suggested_reply =
    typeof raw.suggested_reply === "string" && raw.suggested_reply.trim() !== ""
      ? raw.suggested_reply.trim()
      : "Hello,\n\nThank you for your message. Our team will review this and respond shortly.\n\nBest regards,\nThe FeedbackFlow Support Team";

  return { sentiment, sentiment_score, categories, priority, summary, suggested_reply };
}

// ---------------------------------------------------------------------------
// Local NLP Heuristic Engine — Enhanced (Phase 2)
// ---------------------------------------------------------------------------

/**
 * Term frequency weighted sentiment lexicons.
 * Each entry: [term, weight]
 *  - weight > 1.0  → amplified (severe impact)
 *  - weight = 1.0  → standard
 *  - weight = 0.6  → mild
 */
const NEGATIVE_LEXICON: [string, number][] = [
  // Severe (weight 1.5 — critical incidents)
  ["crash",           1.5], ["crashes",         1.5], ["crashing",        1.5],
  ["outage",          1.5], ["down",             1.5], ["data loss",       1.5],
  ["locked out",      1.5], ["lost my data",     1.5], ["security breach", 1.5],
  ["charged twice",   1.5], ["double charge",    1.5], ["duplicate charge",1.5],
  ["worst",           1.5], ["terrible",         1.5], ["horrible",        1.5],
  ["timeout",         1.4], ["timed out",        1.4], ["500 error",       1.5],
  ["404",             1.2], ["unresponsive",     1.4], ["broken",          1.3],
  ["critical",        1.4], ["urgent",           1.3], ["emergency",       1.4],
  // Standard (weight 1.0 — clear negative signals)
  ["error",           1.0], ["bug",              1.0], ["fail",            1.0],
  ["failing",         1.0], ["failed",           1.0], ["issue",           1.0],
  ["problem",         1.0], ["angry",            1.0], ["furious",         1.0],
  ["frustrated",      1.0], ["annoyed",          1.0], ["disappointed",    1.0],
  ["refund",          1.0], ["cancel",           1.0], ["cancelling",      1.0],
  ["freeze",          1.0], ["hang",             1.0], ["hanging",         1.0],
  ["ridiculous",      1.0], ["unacceptable",     1.0], ["useless",         1.0],
  // Mild (weight 0.6 — friction without severity)
  ["slow",            0.6], ["lag",              0.6], ["lagging",         0.6],
  ["tedious",         0.6], ["confusing",        0.6], ["outdated",        0.6],
  ["unclear",         0.6], ["missing",          0.6], ["lacking",         0.6],
  ["delay",           0.6], ["delayed",          0.6], ["poor",            0.6],
  ["hard to",         0.6], ["difficult",        0.6], ["wrong",           0.6],
];

const POSITIVE_LEXICON: [string, number][] = [
  // High (weight 1.3)
  ["love",            1.3], ["stunning",         1.3], ["brilliant",       1.3],
  ["outstanding",     1.3], ["exceptional",      1.3], ["incredible",      1.3],
  ["flawless",        1.3], ["amazing",          1.3], ["game-changer",    1.3],
  // Standard (weight 1.0)
  ["great",           1.0], ["excellent",        1.0], ["wonderful",       1.0],
  ["fantastic",       1.0], ["perfect",          1.0], ["impressive",      1.0],
  ["smooth",          1.0], ["fast",             1.0], ["easy",            1.0],
  ["intuitive",       1.0], ["helpful",          1.0], ["useful",          1.0],
  ["happy",           1.0], ["pleased",          1.0], ["satisfied",       1.0],
  ["recommend",       1.0], ["impressed",        1.0], ["thankful",        1.0],
  // Mild (weight 0.7)
  ["good",            0.7], ["nice",             0.7], ["cool",            0.7],
  ["okay",            0.7], ["fine",             0.7], ["decent",          0.7],
  ["appreciate",      0.7], ["thanks",           0.7], ["thank you",       0.7],
];

/** Negation words that flip the polarity of a nearby sentiment term */
const NEGATION_TOKENS = new Set([
  "not", "no", "never", "don't", "doesn't", "didn't", "won't", "wouldn't",
  "can't", "cannot", "isn't", "aren't", "wasn't", "weren't", "hardly",
  "barely", "neither", "nor", "nothing", "nowhere", "nobody",
]);

/**
 * Tokenise text into lowercase words.
 */
function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9'\s-]/gi, " ").split(/\s+/).filter(Boolean);
}

/**
 * Compute a weighted sentiment score for a text using the enhanced lexicons
 * and a 3-token negation window.
 *
 * @returns { positiveWeight, negativeWeight }
 */
function computeWeightedSentiment(text: string): { positiveWeight: number; negativeWeight: number } {
  const tokens = tokenize(text);
  let positiveWeight = 0;
  let negativeWeight = 0;

  // Check multi-word phrases first (up to 3-gram)
  const checkPhrase = (phrase: string, weight: number, isNegative: boolean) => {
    const idx = text.toLowerCase().indexOf(phrase);
    if (idx === -1) return;

    // Determine negation by inspecting the 3-token window before the phrase
    const before = text.toLowerCase().slice(Math.max(0, idx - 40), idx);
    const beforeTokens = tokenize(before).slice(-3);
    const negated = beforeTokens.some((t) => NEGATION_TOKENS.has(t));

    if (negated) {
      // Invert polarity
      if (isNegative) positiveWeight += weight * 0.8;
      else negativeWeight += weight * 0.8;
    } else {
      if (isNegative) negativeWeight += weight;
      else positiveWeight += weight;
    }
  };

  for (const [term, weight] of NEGATIVE_LEXICON) {
    checkPhrase(term, weight, true);
  }
  for (const [term, weight] of POSITIVE_LEXICON) {
    checkPhrase(term, weight, false);
  }

  // Single-token pass with positional negation window
  tokens.forEach((token, i) => {
    const window3 = tokens.slice(Math.max(0, i - 3), i);
    const negated = window3.some((t) => NEGATION_TOKENS.has(t));

    for (const [term, weight] of NEGATIVE_LEXICON) {
      if (term.split(" ").length === 1 && token === term) {
        if (negated) positiveWeight += weight * 0.6;
        else negativeWeight += weight;
      }
    }
    for (const [term, weight] of POSITIVE_LEXICON) {
      if (term.split(" ").length === 1 && token === term) {
        if (negated) negativeWeight += weight * 0.6;
        else positiveWeight += weight;
      }
    }
  });

  return { positiveWeight, negativeWeight };
}

/**
 * Derive final Sentiment + sentimentScore from weighted components.
 */
function deriveSentiment(pos: number, neg: number): { sentiment: Sentiment; sentimentScore: number } {
  const total = pos + neg;

  if (total === 0) {
    return { sentiment: "neutral", sentimentScore: 0.5 };
  }

  // Normalised score: 1.0 = all positive, 0.0 = all negative
  const raw = pos / total;

  if (raw >= 0.65) {
    return { sentiment: "positive", sentimentScore: parseFloat(Math.min(0.99, 0.6 + (raw - 0.65) * 1.1).toFixed(2)) };
  }
  if (raw <= 0.35) {
    return { sentiment: "negative", sentimentScore: parseFloat(Math.max(0.01, raw * 0.8).toFixed(2)) };
  }
  // Neutral band
  return { sentiment: "neutral", sentimentScore: parseFloat((0.45 + (raw - 0.35) * 0.3).toFixed(2)) };
}

/**
 * Multi-label category classifier using keyword signals.
 */
function classifyCategories(text: string): string[] {
  const t = text.toLowerCase();
  const categories: string[] = [];

  const has = (terms: string[]) => terms.some((w) => t.includes(w));

  const bugSignals    = ["bug", "crash", "crashes", "500", "404", "error", "freeze", "frozen", "hang",
                         "lag", "slow", "broken", "fails", "fail", "glitch", "timeout", "unresponsive",
                         "incorrect data", "wrong data", "not working", "doesn't work", "stopped working"];
  const featureSignals= ["feature", "would love", "wish", "add", "integrate", "integration", "roadmap",
                         "support for", "allow", "enable", "white-label", "white label", "branding",
                         "custom", "export", "option", "bulk", "api", "webhook", "slack", "oauth"];
  const complainSignals=["frustrated", "annoyed", "disappointed", "waste", "wasted", "tedious", "confusing",
                         "double charge", "charged twice", "duplicate", "refund", "ridiculous",
                         "unacceptable", "terrible", "locked out", "can't log", "cannot log",
                         "billing error", "invoice", "angry"];
  const praiseSignals  = ["love", "stunning", "great", "excellent", "fantastic", "wonderful", "amazing",
                          "brilliant", "outstanding", "smooth", "fast", "impressed", "thank", "appreciate",
                          "game changer", "life-saver", "highly recommend", "perfect", "best"];
  const questionSignals= ["how do", "how can", "is there", "do you", "does it", "can i", "can we",
                           "what is", "what are", "where", "when will", "support hours", "pricing",
                           "plans", "billing", "documentation", "guide", "tutorial", "help"];

  if (has(bugSignals))     categories.push("Bug Report");
  if (has(featureSignals)) categories.push("Feature Request");
  if (has(complainSignals))categories.push("Complaint");
  if (has(praiseSignals))  categories.push("Praise");
  if (has(questionSignals))categories.push("Question");

  return categories.length > 0 ? categories : ["Other"];
}

/**
 * Joint priority matrix: combines categories + sentiment score + severe keywords.
 *
 * Priority matrix:
 * ┌────────────────────────────┬───────────────┐
 * │ Condition                  │ Priority      │
 * ├────────────────────────────┼───────────────┤
 * │ Severe keyword present     │ high          │
 * │ Bug + Complaint + score<0.3│ high          │
 * │ Bug Report + score < 0.4   │ high          │
 * │ Complaint + score < 0.35   │ high          │
 * │ Bug Report alone           │ medium        │
 * │ Complaint alone            │ medium        │
 * │ Feature Request            │ medium        │
 * │ Question / Praise only     │ low           │
 * │ score > 0.75, no bug/comp  │ low           │
 * └────────────────────────────┴───────────────┘
 */
function computePriority(categories: string[], sentimentScore: number, text: string): Priority {
  const t = text.toLowerCase();

  const severeKeywords = [
    "crash", "crashes", "crashing", "outage", "down", "locked out", "500 error",
    "security breach", "data loss", "lost my data", "unresponsive", "refund",
    "charged twice", "double charge", "duplicate charge", "emergency", "critical",
  ];

  if (severeKeywords.some((k) => t.includes(k))) return "high";
  if (categories.includes("Bug Report") && categories.includes("Complaint") && sentimentScore < 0.30) return "high";
  if (categories.includes("Bug Report") && sentimentScore < 0.40) return "high";
  if (categories.includes("Complaint") && sentimentScore < 0.35) return "high";
  if (categories.includes("Bug Report") || categories.includes("Complaint")) return "medium";
  if (categories.includes("Feature Request")) return "medium";
  if (sentimentScore > 0.75 && !categories.includes("Bug Report") && !categories.includes("Complaint")) return "low";
  if (categories.includes("Question") || categories.includes("Praise")) return "low";

  return "medium";
}

/**
 * Generate a concise AI-style summary from categories and sentiment.
 */
function generateSummary(categories: string[], sentiment: Sentiment, text: string): string {
  // Try to extract a meaningful subject from the text (first meaningful noun phrase ≤ 5 words)
  const sentences = text.split(/[.!?]/);
  const first = (sentences[0] ?? "").trim().slice(0, 80);

  if (categories.includes("Bug Report") && categories.includes("Complaint")) {
    return `Urgent bug and complaint: ${first.slice(0, 60)}.`;
  }
  if (categories.includes("Bug Report")) {
    return `Technical bug reported: ${first.slice(0, 65)}.`;
  }
  if (categories.includes("Complaint")) {
    return `Customer complaint: ${first.slice(0, 70)}.`;
  }
  if (categories.includes("Praise")) {
    return `Positive feedback: ${first.slice(0, 72)}.`;
  }
  if (categories.includes("Feature Request") && categories.includes("Question")) {
    return `Feature inquiry: ${first.slice(0, 74)}.`;
  }
  if (categories.includes("Feature Request")) {
    return `Feature request: ${first.slice(0, 74)}.`;
  }
  if (categories.includes("Question")) {
    return `Support question: ${first.slice(0, 72)}.`;
  }
  return `General feedback (${sentiment}): ${first.slice(0, 65)}.`;
}

/**
 * Context-aware reply draft generator.
 */
function generateReply(categories: string[], priority: Priority): string {
  const urgencyLine = priority === "high"
    ? "I am treating this as a high-priority incident and have escalated it immediately."
    : "";

  if (categories.includes("Bug Report") && categories.includes("Complaint")) {
    return `Dear Customer,\n\nThank you for contacting us. I sincerely apologise for the inconvenience you are experiencing — this is unacceptable and I understand the urgency.\n\n${urgencyLine}\n\nOur engineering team has been alerted and is actively investigating. I will follow up with a resolution update within the hour.\n\nThank you for your patience.\n\nBest regards,\nThe FeedbackFlow Technical Support Team`;
  }
  if (categories.includes("Bug Report")) {
    return `Dear Customer,\n\nThank you for reporting this issue. I am sorry for the disruption it is causing.\n\n${urgencyLine ? urgencyLine + "\n\n" : ""}Our engineering team is actively investigating and will deploy a fix as soon as it is validated. I will keep you updated on progress.\n\nThank you for helping us improve FeedbackFlow.\n\nBest regards,\nThe FeedbackFlow Technical Support Team`;
  }
  if (categories.includes("Complaint")) {
    return `Dear Customer,\n\nThank you for reaching out. I sincerely apologise for the frustration you have experienced — this falls below the standard we hold ourselves to.\n\n${urgencyLine ? urgencyLine + "\n\n" : ""}I have escalated your case to our Operations Lead for immediate review. We will resolve this and follow up with you directly.\n\nSincerely,\nThe FeedbackFlow Customer Success Team`;
  }
  if (categories.includes("Praise")) {
    return `Hello,\n\nThank you so much for your kind words — this genuinely made our team's day!\n\nWe work hard to deliver the best experience possible, and hearing feedback like yours is incredibly motivating. We have exciting new features on the roadmap and cannot wait to share them with you.\n\nWarmly,\nThe FeedbackFlow Team`;
  }
  if (categories.includes("Feature Request")) {
    return `Hello,\n\nThank you for this suggestion — it is a great idea and aligns well with our product vision.\n\nI have logged your request in our active backlog and tagged it for our next planning sprint. We will notify you as soon as it moves into development.\n\nThanks for helping shape FeedbackFlow.\n\nBest regards,\nThe FeedbackFlow Product Team`;
  }
  if (categories.includes("Question")) {
    return `Hello,\n\nThank you for reaching out. Great question!\n\nI have routed this to the right specialist on our team who will respond with a detailed and accurate answer shortly. In the meantime, our documentation at docs.feedbackflow.com may have what you need.\n\nBest regards,\nThe FeedbackFlow Support Team`;
  }
  return `Hello,\n\nThank you for your message. We have received your feedback and our team will review it carefully.\n\nPlease do not hesitate to reach out if you have additional context to share.\n\nBest regards,\nThe FeedbackFlow Support Team`;
}

/**
 * Full local NLP analysis — runs when Groq is unavailable.
 */
function analyzeFeedbackHeuristically(text: string): AIAnalysisResult {
  const { positiveWeight, negativeWeight } = computeWeightedSentiment(text);
  const { sentiment, sentimentScore }      = deriveSentiment(positiveWeight, negativeWeight);
  const categories                         = classifyCategories(text);
  const priority                           = computePriority(categories, sentimentScore, text);
  const summary                            = generateSummary(categories, sentiment, text);
  const suggested_reply                    = generateReply(categories, priority);

  return { sentiment, sentiment_score: sentimentScore, categories, priority, summary, suggested_reply };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Analyse a customer feedback message and return a structured triage report.
 *
 * @param text  Raw customer feedback text (min 5 characters).
 * @returns     Structured AIAnalysisResult with sentiment, categories, priority,
 *              summary, and a suggested professional email reply.
 *
 * @example
 * const result = await analyzeFeedback("The export keeps crashing with a 500 error!");
 * // → { sentiment: "negative", priority: "high", categories: ["Bug Report", "Complaint"], ... }
 */
export async function analyzeFeedback(text: string): Promise<AIAnalysisResult> {
  if (!text || text.trim().length < 5) {
    throw new Error("Feedback text must be at least 5 characters.");
  }

  // No API key configured → use local engine immediately
  if (!groq) {
    console.info("[FeedbackFlow AI] No GROQ_API_KEY detected. Using enhanced local NLP engine.");
    return analyzeFeedbackHeuristically(text);
  }

  const systemPrompt = buildSystemPrompt();

  // Model cascade: attempt each model in sequence
  for (const model of MODEL_CASCADE) {
    try {
      console.info(`[FeedbackFlow AI] Attempting analysis with model: ${model}`);

      const response = await groq.chat.completions.create({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user",   content: text         },
        ],
        model,
        temperature:     0.05,   // Near-deterministic for consistent classification
        max_tokens:      800,
        response_format: { type: "json_object" },
      });

      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error("Empty response from Groq.");

      const parsed = JSON.parse(content) as Record<string, unknown>;
      const result = validateAndNormalize(parsed);

      console.info(`[FeedbackFlow AI] Analysis complete via ${model}. Sentiment: ${result.sentiment}, Priority: ${result.priority}`);
      return result;

    } catch (err: unknown) {
      const isRateLimit = err instanceof Error &&
        (err.message.includes("429") || err.message.toLowerCase().includes("rate limit") || err.message.toLowerCase().includes("model"));
      
      if (isRateLimit) {
        console.warn(`[FeedbackFlow AI] Model ${model} rate-limited or unavailable. Cascading to next model.`);
        continue; // try next model in cascade
      }

      // Non-rate-limit error — log and fall through to next model anyway
      console.error(`[FeedbackFlow AI] Error with model ${model}:`, err instanceof Error ? err.message : err);
      continue;
    }
  }

  // All Groq models exhausted → resilient local fallback
  console.warn("[FeedbackFlow AI] All Groq models failed. Engaging enhanced local NLP engine.");
  return analyzeFeedbackHeuristically(text);
}
