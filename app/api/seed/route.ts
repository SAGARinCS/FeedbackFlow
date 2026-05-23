import { NextResponse } from "next/server";
import { dbService } from "@/lib/supabase";
import { MOCK_FEEDBACK_DATA } from "@/utils/mockData";

export async function POST() {
  try {
    console.log("Seeding database with default mock reviews...");
    const seededData = await dbService.seed(MOCK_FEEDBACK_DATA);
    
    return NextResponse.json({
      success: true,
      message: `Successfully seeded database with ${seededData.length} records.`,
      count: seededData.length,
      data: seededData
    });
  } catch (error) {
    console.error("Database seed error:", error);
    return NextResponse.json(
      { error: "Failed to seed database records." },
      { status: 500 }
    );
  }
}
