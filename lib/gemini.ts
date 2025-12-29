import { createHash } from "crypto";
import { supabase } from "./supabase";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY!;
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

export type GeminiResponse = {
  candidates?: Array<{
    content: {
      parts: Array<{ text: string }>;
    };
  }>;
};

/**
 * Call Gemini API with optional system instruction
 * Pure fetch-based implementation (Termux-safe)
 */
export async function callGemini(
  prompt: string,
  systemPrompt?: string
): Promise<string> {
  const body: any = {
    contents: [{ parts: [{ text: prompt }] }],
  };

  if (systemPrompt) {
    body.systemInstruction = {
      parts: [{ text: systemPrompt }],
    };
  }

  const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.statusText}`);
  }

  const data: GeminiResponse = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

/**
 * Hash input for cache lookup
 */
export function hashInput(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

/**
 * Get cached response or generate new one
 */
export async function getCachedOrGenerate(
  input: string,
  systemPrompt?: string
): Promise<string> {
  const hash = hashInput(input);

  // Check cache
  const { data: cached } = await supabase
    .from("ai_cache")
    .select("response")
    .eq("hash", hash)
    .single();

  if (cached) {
    return cached.response;
  }

  // Generate new response
  const response = await callGemini(input, systemPrompt);

  // Store in cache
  await supabase.from("ai_cache").insert({
    hash,
    response,
    provider: "gemini",
  });

  return response;
}

/**
 * Smart summary system prompt for court decisions
 */
export const COURT_SUMMARY_SYSTEM_PROMPT = `אתה עוזר משפטי לעורך דין ישראלי בכיר.
סכם את החלטת בית המשפט.

פלט ב-Markdown:
- שורה תחתונה (הלכה): משפט אחד
- רלוונטיות: מדוע זה חשוב
- ציטוט מנצח: משפט מפתח`;

/**
 * Document generation system prompt
 */
export const DOCUMENT_GEN_SYSTEM_PROMPT = `אתה עורך דין ישראלי מנוסה המנסח מכתב דרישה.
השתמש בניסוחים הקודמים של עורך הדין במדויק ככל האפשר.
שמור על טון מקצועי ועקבי.
אל תמציא טענות משפטיות חדשות - השתמש בשפה קיימת בלבד.`;
