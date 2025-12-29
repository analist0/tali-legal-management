import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, client_name, case_number, court, next_hearing, status } = body;

    if (!title) {
      return NextResponse.json(
        { error: "שם התיק הוא שדה חובה" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("cases")
      .insert({
        title,
        client_name: client_name || null,
        case_number: case_number || null,
        court: court || null,
        next_hearing: next_hearing || null,
        status: status || "open",
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating case:", error);
      return NextResponse.json(
        { error: "שגיאה ביצירת תיק" },
        { status: 500 }
      );
    }

    return NextResponse.json({ case: data });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "שגיאה בשרת" },
      { status: 500 }
    );
  }
}
