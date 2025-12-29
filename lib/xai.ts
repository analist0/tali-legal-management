/**
 * xAI Grok Integration for Twitter Bot
 * Using Grok-3-mini model
 */

const XAI_API_KEY = process.env.XAI_API_KEY!;
const XAI_API_URL = "https://api.x.ai/v1/chat/completions";

export type GrokMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type GrokResponse = {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
};

/**
 * Call xAI Grok API
 */
export async function callGrok(
  messages: GrokMessage[],
  temperature: number = 0.7
): Promise<string> {
  const response = await fetch(XAI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${XAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "grok-3-mini",
      messages,
      temperature,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`xAI API error: ${response.statusText} - ${error}`);
  }

  const data: GrokResponse = await response.json();
  return data.choices[0]?.message?.content || "";
}

/**
 * Legal assistant system prompt for Grok
 */
export const LEGAL_ASSISTANT_PROMPT = `אתה עוזר משפטי חכם לעורך דין ישראלי.

התפקיד שלך:
- לנתח תיקים משפטיים
- לסכם החלטות בית משפט
- לעזור בכתיבת מסמכים משפטיים
- לזהות תאריכי דיון חשובים
- לתת תזכורות והתראות

עקרונות:
- השתמש בשפה משפטית מקצועית
- היה תמציתי אך מדויק
- ציין מקורות ופסיקה רלוונטית כשרלוונטי
- שמור על סודיות וחיסיון עו"ד-לקוח

השב בעברית, בטון מקצועי אך נגיש.`;

/**
 * Generate Twitter/X post about case update
 */
export async function generateCaseUpdateTweet(
  caseTitle: string,
  update: string
): Promise<string> {
  const messages: GrokMessage[] = [
    {
      role: "system",
      content: "אתה מנסח ציוצים (tweets) מקצועיים לעורכי דין. צור ציוץ קצר (עד 280 תווים) על עדכון בתיק משפטי.",
    },
    {
      role: "user",
      content: `תיק: ${caseTitle}\nעדכון: ${update}\n\nצור ציוץ מקצועי ותמציתי.`,
    },
  ];

  return await callGrok(messages, 0.8);
}

/**
 * Analyze calendar and suggest priorities
 */
export async function analyzeCalendarPriorities(
  events: Array<{ title: string; date: string; type: string }>
): Promise<string> {
  const messages: GrokMessage[] = [
    {
      role: "system",
      content: LEGAL_ASSISTANT_PROMPT,
    },
    {
      role: "user",
      content: `נתח את היומן הבא והמלץ על סדרי עדיפויות:

${events.map((e) => `- ${e.title} (${e.date}) [${e.type}]`).join("\n")}

תן המלצות קצרות ותמציתיות לניהול זמן.`,
    },
  ];

  return await callGrok(messages);
}
