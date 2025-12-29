import { NextRequest, NextResponse } from "next/server";
import { callGrok } from "@/lib/xai";
import { executeFunction, BOT_FUNCTIONS } from "@/lib/bot-functions";
import { supabase } from "@/lib/supabase";

const SYSTEM_PROMPT = `אתה עוזר משפטי חכם לעורך דין ישראלי - שמך טלי.

התפקיד שלך:
- לנהל את כל המערכת: לקוחות, תיקים, יומן, טענות
- לענות על שאלות בעברית בצורה מקצועית אך ידידותית
- להשתמש בפונקציות כדי לבצע פעולות במערכת
- לתת תשובות תמציתיות ומדויקות

עקרונות:
- השתמש בשפה משפטית מקצועית אך נגישה
- היה יעיל - לא צריך להסביר כל צעד
- אם אתה צריך מידע נוסף, שאל
- תמיד אשר פעולות חשובות לפני ביצוע (מחיקה, שינויים גדולים)

דוגמאות לפקודות:
- "צור לקוח חדש בשם יוסי כהן"
- "חפש תיק של שרה"
- "הוסף דיון ליום שלישי הקרוב בשעה 10:00"
- "תקריא לי את הטענות בתיק X"
- "מה יש לי היום?"

השב תמיד בעברית, בטון מקצועי אך חברי.`;

export async function POST(request: NextRequest) {
  try {
    const { message, conversationId } = await request.json();

    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "חסר הודעה" }, { status: 400 });
    }

    // Save user message to history
    await supabase.from("chat_messages").insert({
      role: "user",
      content: message,
      metadata: { conversationId },
    });

    // Get recent conversation history (last 10 messages)
    const { data: history } = await supabase
      .from("chat_messages")
      .select("role, content")
      .order("created_at", { ascending: false })
      .limit(10);

    const messages = [
      { role: "system" as const, content: SYSTEM_PROMPT },
      ...(history || [])
        .reverse()
        .map((msg) => ({
          role: msg.role as "user" | "assistant" | "system",
          content: msg.content,
        })),
    ];

    // Call Grok with function calling support
    let response = await callGrokWithFunctions(messages);
    let functionCalls: any[] = [];

    // Handle function calls (Grok might request multiple rounds)
    let maxIterations = 5; // Prevent infinite loops
    while (response.functionCall && maxIterations > 0) {
      const { name, arguments: args } = response.functionCall;

      console.log(`Executing function: ${name}`, args);

      try {
        const result = await executeFunction(name, args);
        functionCalls.push({ name, arguments: args, result });

        // Add function result to messages
        messages.push({
          role: "assistant",
          content: `[קריאה לפונקציה: ${name}]`,
        });
        messages.push({
          role: "user",
          content: `תוצאה: ${JSON.stringify(result, null, 2)}`,
        });

        // Get next response from Grok
        response = await callGrokWithFunctions(messages);
      } catch (error: any) {
        console.error(`Function execution error:`, error);

        messages.push({
          role: "user",
          content: `שגיאה בביצוע ${name}: ${error.message}`,
        });

        response = await callGrokWithFunctions(messages);
        break;
      }

      maxIterations--;
    }

    // Save assistant response to history
    await supabase.from("chat_messages").insert({
      role: "assistant",
      content: response.message,
      metadata: { conversationId, functionCalls },
    });

    return NextResponse.json({
      message: response.message,
      functionCalls,
    });
  } catch (error: any) {
    console.error("Chat error:", error);
    return NextResponse.json(
      { error: "שגיאה בשיחה עם הבוט" },
      { status: 500 }
    );
  }
}

/**
 * Call Grok with function calling support
 */
async function callGrokWithFunctions(messages: any[]): Promise<{
  message: string;
  functionCall?: { name: string; arguments: any };
}> {
  const XAI_API_KEY = process.env.XAI_API_KEY!;
  const XAI_API_URL = "https://api.x.ai/v1/chat/completions";

  const response = await fetch(XAI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${XAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "grok-beta",
      messages,
      functions: BOT_FUNCTIONS,
      function_call: "auto",
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`xAI API error: ${response.statusText} - ${error}`);
  }

  const data = await response.json();
  const choice = data.choices[0];

  // Check if Grok wants to call a function
  if (choice.message.function_call) {
    return {
      message: "",
      functionCall: {
        name: choice.message.function_call.name,
        arguments: JSON.parse(choice.message.function_call.arguments),
      },
    };
  }

  // Regular text response
  return {
    message: choice.message.content || "",
  };
}

/**
 * Get conversation history
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "50");

    const { data, error } = await supabase
      .from("chat_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      throw error;
    }

    return NextResponse.json({ messages: data.reverse() });
  } catch (error) {
    console.error("Get history error:", error);
    return NextResponse.json(
      { error: "שגיאה בטעינת היסטוריה" },
      { status: 500 }
    );
  }
}

/**
 * Clear conversation history
 */
export async function DELETE() {
  try {
    const { error } = await supabase.from("chat_messages").delete().neq("id", "00000000-0000-0000-0000-000000000000"); // Delete all

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Clear history error:", error);
    return NextResponse.json(
      { error: "שגיאה במחיקת היסטוריה" },
      { status: 500 }
    );
  }
}
