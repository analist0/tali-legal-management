import { NextRequest, NextResponse } from "next/server";
import { analyzeCalendarPriorities } from "@/lib/xai";

export async function POST(request: NextRequest) {
  try {
    const { events } = await request.json();

    if (!events || events.length === 0) {
      return NextResponse.json({ suggestions: "אין אירועים לניתוח" });
    }

    const formattedEvents = events.map((e: any) => ({
      title: e.summary,
      date: new Date(e.start.dateTime).toLocaleDateString("he-IL"),
      type: e.summary.includes("דיון") ? "דיון" : "פגישה",
    }));

    const suggestions = await analyzeCalendarPriorities(formattedEvents);

    return NextResponse.json({ suggestions });
  } catch (error) {
    console.error("Error analyzing calendar:", error);
    return NextResponse.json({ error: "שגיאה בניתוח יומן" }, { status: 500 });
  }
}
