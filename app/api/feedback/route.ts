import { NextResponse } from "next/server";
import { z } from "zod";
import { dbService } from "@/lib/supabase";
import { analyzeFeedback } from "@/lib/ai";

// Zod schema for input validation
const FeedbackInputSchema = z.object({
  customer_name: z.string().min(2, "Customer name must be at least 2 characters."),
  email: z.string().email("Please provide a valid email address."),
  message: z.string().min(5, "Message must be at least 5 characters long.")
});

export async function GET() {
  try {
    const feedbackList = await dbService.getAll();
    return NextResponse.json(feedbackList);
  } catch (error) {
    console.error("GET feedback error:", error);
    return NextResponse.json(
      { error: "Failed to fetch feedback records." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Validate request body
    const validation = FeedbackInputSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const { customer_name, email, message } = validation.data;

    // Run AI analysis
    const aiAnalysis = await analyzeFeedback(message);

    // Prepare complete feedback database payload
    const feedbackPayload = {
      customer_name,
      email,
      message,
      sentiment: aiAnalysis.sentiment,
      sentiment_score: aiAnalysis.sentiment_score,
      categories: aiAnalysis.categories,
      priority: aiAnalysis.priority,
      summary: aiAnalysis.summary,
      suggested_reply: aiAnalysis.suggested_reply,
      status: "open" as const // New feedback is open by default
    };

    // Save to PostgreSQL/Mock database
    const savedFeedback = await dbService.insert(feedbackPayload);

    return NextResponse.json(savedFeedback, { status: 201 });

  } catch (error) {
    console.error("POST feedback ingestion error:", error);
    return NextResponse.json(
      { error: "Failed to process and analyze feedback message." },
      { status: 500 }
    );
  }
}
