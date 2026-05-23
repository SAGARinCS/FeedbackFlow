export type Sentiment = "positive" | "negative" | "neutral";
export type Priority = "high" | "medium" | "low";
export type FeedbackStatus = "open" | "processing" | "resolved";

export interface Feedback {
  id: string;
  created_at: string;
  customer_name: string;
  email: string;
  message: string;
  sentiment: Sentiment;
  sentiment_score: number; // 0.0 to 1.0 (confidence or rating)
  categories: string[];   // Bug Report, Feature Request, Complaint, Praise, Question, Other
  priority: Priority;
  summary: string;
  suggested_reply: string;
  status: FeedbackStatus;
}

export interface AIAnalysisResult {
  sentiment: Sentiment;
  sentiment_score: number;
  categories: string[];
  priority: Priority;
  summary: string;
  suggested_reply: string;
}

export interface DashboardStatsData {
  totalFeedback: number;
  averageSentiment: number;
  openIssues: number;
  resolutionRate: number;
}
