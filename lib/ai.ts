import Groq from "groq-sdk";
import { AIAnalysisResult, Sentiment, Priority } from "./types";

const apiKey = process.env.GROQ_API_KEY || "";
const hasApiKey = apiKey !== "" && apiKey !== "YOUR_GROQ_API_KEY";

// Initialize Groq client only if key is available
const groq = hasApiKey ? new Groq({ apiKey }) : null;

/**
 * Intelligent rules-based NLP fallback engine that computes categorization,
 * sentiment scores, priorities, summaries, and writes professional drafts
 * locally in the browser/server when no Groq API Key is present.
 */
function analyzeFeedbackHeuristically(text: string): AIAnalysisResult {
  const normalizedText = text.toLowerCase();
  
  // 1. Sentiment Heuristics
  const positiveWords = ["love", "stunning", "great", "excellent", "perfect", "good", "happy", "thrilled", "saved", "wonderful", "outstanding", "smooth", "satisfy", "like", "awesome", "cool", "faster", "impressed", "recommend"];
  const negativeWords = ["crash", "error", "broken", "lag", "tedious", "confusing", "charge", "refund", "annoyed", "frustrated", "bug", "issue", "slow", "locked out", "ridiculous", "poor", "worst", "hang", "freeze", "delayed", "fail", "failing"];
  
  let positiveMatches = 0;
  let negativeMatches = 0;
  
  positiveWords.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'g');
    positiveMatches += (normalizedText.match(regex) || []).length;
  });
  
  negativeWords.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'g');
    negativeMatches += (normalizedText.match(regex) || []).length;
  });
  
  let sentiment: Sentiment = "neutral";
  let sentimentScore = 0.5;
  
  if (positiveMatches > negativeMatches) {
    sentiment = "positive";
    const gap = positiveMatches - negativeMatches;
    sentimentScore = Math.min(0.99, 0.6 + gap * 0.1);
  } else if (negativeMatches > positiveMatches) {
    sentiment = "negative";
    const gap = negativeMatches - positiveMatches;
    sentimentScore = Math.max(0.01, 0.4 - gap * 0.1);
  } else {
    // If no matches but positive/negative words present in general substrings
    if (positiveWords.some(w => normalizedText.includes(w))) {
      sentiment = "positive";
      sentimentScore = 0.7;
    } else if (negativeWords.some(w => normalizedText.includes(w))) {
      sentiment = "negative";
      sentimentScore = 0.3;
    }
  }

  // 2. Multi-label Category Classification
  const categories: string[] = [];
  
  const bugKeywords = ["bug", "crash", "500", "404", "error", "freeze", "hang", "lag", "slow", "broken", "fails", "fail", "incorrect", "incorrectly", "glitch", "broken"];
  const featureKeywords = ["feature", "request", "integration", "integrate", "add", "allow", "support", "branding", "custom", "export", "option", "roadmap"];
  const complaintKeywords = ["slow", "lag", "tedious", "frustration", "wasted", "annoyed", "double", "charge", "refund", "locked out", "ridiculous", "spikes", "paying", "invoice", "lagging", "annoying"];
  const praiseKeywords = ["love", "stunning", "great", "excellent", "perfect", "happy", "wonderful", "outstanding", "brilliant", "satisfy", "thanks", "thank you", "fantastic", "amazing"];
  const questionKeywords = ["is there", "how", "what", "can we", "can i", "does it", "support hours", "documentation", "guide", "setup", "help", "question", "inquire", "ask"];

  if (bugKeywords.some(w => normalizedText.includes(w))) categories.push("Bug Report");
  if (featureKeywords.some(w => normalizedText.includes(w))) categories.push("Feature Request");
  if (complaintKeywords.some(w => normalizedText.includes(w))) categories.push("Complaint");
  if (praiseKeywords.some(w => normalizedText.includes(w))) categories.push("Praise");
  if (questionKeywords.some(w => normalizedText.includes(w))) categories.push("Question");
  
  if (categories.length === 0) {
    categories.push("Other");
  }

  // 3. Priority Assessment
  let priority: Priority = "medium";
  const highKeywords = ["crash", "500", "error", "locked out", "charged", "refund", "double charge", "urgent", "emergency", "broken", "unresponsive", "broken", "critical"];
  const lowKeywords = ["praise", "love", "question", "branding", "layout", "thanks", "outstanding", "fantastic"];
  
  if (highKeywords.some(w => normalizedText.includes(w)) || sentimentScore < 0.25) {
    priority = "high";
  } else if (lowKeywords.some(w => normalizedText.includes(w)) && sentimentScore > 0.7 && !categories.includes("Bug Report")) {
    priority = "low";
  }

  // 4. Summarization Heuristics
  let summary = "Customer submitted general inquiries regarding application operations.";
  if (categories.includes("Bug Report") && categories.includes("Complaint")) {
    summary = "Customer reports an urgent application error or performance bottleneck hampering their workflow.";
  } else if (categories.includes("Bug Report")) {
    summary = "Customer reported an operational bug or error occurring within the system.";
  } else if (categories.includes("Complaint")) {
    summary = "Customer expressed frustration regarding a billing error, lag, or user experience bottleneck.";
  } else if (categories.includes("Feature Request")) {
    summary = "Customer requested a product capability enhancement or external service integration.";
  } else if (categories.includes("Praise")) {
    summary = "Customer expressed high satisfaction with the product's UX, interface, or AI classification features.";
  } else if (categories.includes("Question")) {
    summary = "Customer inquired with a question about billing, settings guides, or support availability.";
  }

  // 5. Dynamic Professional Draft Replies
  let suggested_reply = "";
  
  if (categories.includes("Bug Report")) {
    suggested_reply = `Dear Customer,

Thank you for reaching out and reporting this issue. I am very sorry for the frustration and inconvenience this system glitch is causing.

I have opened a technical ticket with our engineering team, linking your message and notes. We are actively investigating what caused this behavior and are treating it as a priority. We expect to deploy a hotfix shortly, and I will personally reach back out to you as soon as the patch is fully validated.

Thank you for your patience and for helping us make our platform better!

Best regards,
The FeedbackFlow Technical Support Team`;
  } else if (categories.includes("Complaint")) {
    suggested_reply = `Dear Customer,

Thank you for contacting us and sharing your experience. I sincerely apologize for the frustration and friction you have experienced with this aspect of our service. We hold ourselves to a high standard, and it is clear we fell short in this instance.

I have escalated your complaint to our Operations Lead to review immediately. We want to make this right for you as quickly as possible. If this involves a billing discrepancy or invoice mismatch, rest assured we will issue any appropriate adjustments or refunds.

Thank you for your valuable feedback, which helps us correct our bottlenecks.

Sincerely,
The FeedbackFlow Customer Success Team`;
  } else if (categories.includes("Feature Request")) {
    suggested_reply = `Hello,

Thank you so much for this feature suggestion! Connecting or enhancing these tools is a fantastic idea, and it is actually aligned with our product roadmap plans.

I have logged your request directly into our active backlog and attached your notes. This helps our product planning team gauge demand for upcoming releases and prioritize integration features. We'll be sure to notify you as soon as beta testing opens!

Thanks again for helping shape the future of FeedbackFlow.

Warm regards,
The FeedbackFlow Product Team`;
  } else if (categories.includes("Praise")) {
    suggested_reply = `Hello,

Thank you so much for the wonderful feedback! The team is absolutely delighted to hear that you are enjoying our dashboard layout and AI categorization features.

Hearing results like this makes our hard work extremely rewarding. We are continually building out new components and analytic insights, and we're excited to have you with us on this journey. If you ever have any new ideas or suggestions, please don't hesitate to share!

Warmest regards,
The FeedbackFlow Team`;
  } else {
    suggested_reply = `Hello,

Thank you for reaching out to us. We have received your inquiry and want to ensure we address it completely.

To give you the most accurate answer regarding your question, I have routed this ticket to our dedicated specialist team. They will review your account particulars and follow up with a detailed response shortly.

In the meantime, please let us know if there is any other context or details you would like to add.

Best regards,
The FeedbackFlow Support Team`;
  }

  return {
    sentiment,
    sentiment_score: parseFloat(sentimentScore.toFixed(2)),
    categories,
    priority,
    summary,
    suggested_reply
  };
}

/**
 * Main automated analysis function. Runs Llama-3.1-70B on Groq in strict JSON mode
 * when the API key is present. Smoothly triggers the NLP heuristics engine when no key is found.
 */
export async function analyzeFeedback(text: string): Promise<AIAnalysisResult> {
  if (!text || text.trim() === "") {
    throw new Error("Feedback text cannot be empty.");
  }

  // Fallback to rules if Groq API key is missing or not configured
  if (!groq) {
    console.log("GROQ_API_KEY not found. Running resilient NLP rules-based analysis fallback.");
    return analyzeFeedbackHeuristically(text);
  }

  try {
    const systemPrompt = `You are FeedbackFlow's core AI analysis engine. Analyze the provided customer feedback message.
You must return a single JSON object (and nothing else) matching this TypeScript schema:
{
  "sentiment": "positive" | "negative" | "neutral",
  "sentiment_score": number, // A float between 0.0 (highly negative/frustrated) and 1.0 (highly positive/delighted). Neutral is around 0.5.
  "categories": string[], // Choose one or more from: "Bug Report", "Feature Request", "Complaint", "Praise", "Question", "Other"
  "priority": "high" | "medium" | "low", // Map urgent bugs/outages/billing double-charges to high, minor bugs/tedious workflows to medium, questions/praise/feature requests to low.
  "summary": string, // A concise, professional, single-sentence summary of the user's issue or feedback (max 15 words).
  "suggested_reply": string // A professional, highly empathetic, personalized email draft addressing their feedback. Address them by name if available, sign off as "The FeedbackFlow Support Team". Keep it concise and helpful.
}
Do not write markdown code blocks, just return raw JSON.`;

    const response = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: text }
      ],
      model: "llama-3.1-70b-versatile", // Using Llama 3.1 70B Versatile
      temperature: 0.1,
      response_format: { type: "json_object" } // Strict JSON Mode
    });

    const responseText = response.choices[0]?.message?.content;
    if (!responseText) {
      throw new Error("Empty response returned from Groq API.");
    }

    const parsedResult = JSON.parse(responseText);
    
    // Ensure all required fields exist and are validated
    const validatedResult: AIAnalysisResult = {
      sentiment: ["positive", "negative", "neutral"].includes(parsedResult.sentiment)
        ? parsedResult.sentiment
        : "neutral",
      sentiment_score: typeof parsedResult.sentiment_score === "number"
        ? parsedResult.sentiment_score
        : 0.5,
      categories: Array.isArray(parsedResult.categories) && parsedResult.categories.length > 0
        ? parsedResult.categories
        : ["Other"],
      priority: ["high", "medium", "low"].includes(parsedResult.priority)
        ? parsedResult.priority
        : "medium",
      summary: typeof parsedResult.summary === "string" && parsedResult.summary !== ""
        ? parsedResult.summary
        : "Customer submitted general feedback regarding product usage.",
      suggested_reply: typeof parsedResult.suggested_reply === "string" && parsedResult.suggested_reply !== ""
        ? parsedResult.suggested_reply
        : "Hello,\n\nThank you for sharing your feedback with us. We have received your notes and are reviewing them with our product team.\n\nBest regards,\nFeedbackFlow Support Team"
    };

    return validatedResult;

  } catch (error) {
    console.error("Groq SDK analysis error. Triggering resilient NLP rules-based analysis fallback. Error:", error);
    // Resilient fallback in case API fails due to network, rate-limiting, or bad key
    return analyzeFeedbackHeuristically(text);
  }
}
