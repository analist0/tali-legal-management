import { NextRequest, NextResponse } from "next/server";
import { getCachedOrGenerate, COURT_SUMMARY_SYSTEM_PROMPT } from "@/lib/gemini";

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();

    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { error: "חסר טקסט להסכמה" },
        { status: 400 }
      );
    }

    // Use cached response or generate new one
    const summary = await getCachedOrGenerate(text, COURT_SUMMARY_SYSTEM_PROMPT);

    return NextResponse.json({ summary });
  } catch (error) {
    console.error("Smart summary error:", error);
    return NextResponse.json(
      { error: "שגיאה ביצירת סיכום" },
      { status: 500 }
    );
  }
}
