import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { listCalendarEvents, createCalendarEvent } from "@/lib/google-calendar";

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("google_access_token")?.value;

    if (!accessToken) {
      return NextResponse.json({ error: "לא מחובר ליומן" }, { status: 401 });
    }

    const events = await listCalendarEvents(accessToken);

    return NextResponse.json({ events });
  } catch (error) {
    console.error("Error fetching events:", error);
    return NextResponse.json({ error: "שגיאה בטעינת אירועים" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("google_access_token")?.value;

    if (!accessToken) {
      return NextResponse.json({ error: "לא מחובר ליומן" }, { status: 401 });
    }

    const body = await request.json();
    const event = await createCalendarEvent(accessToken, body);

    return NextResponse.json({ event });
  } catch (error) {
    console.error("Error creating event:", error);
    return NextResponse.json({ error: "שגיאה ביצירת אירוע" }, { status: 500 });
  }
}
