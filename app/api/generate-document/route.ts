import { NextRequest, NextResponse } from "next/server";
import { callGemini, DOCUMENT_GEN_SYSTEM_PROMPT } from "@/lib/gemini";
import { findSimilarParagraphs } from "@/lib/rag";

export async function POST(request: NextRequest) {
  try {
    const { caseId, template, caseContext } = await request.json();

    if (!template || typeof template !== "string") {
      return NextResponse.json(
        { error: "חסרה תבנית למסמך" },
        { status: 400 }
      );
    }

    // Find similar paragraphs using RAG
    const similarParagraphs = await findSimilarParagraphs(template, caseId, 3);

    // Build context for Gemini
    const ragContext =
      similarParagraphs.length > 0
        ? `
פסקאות דומות מהמסמכים הקודמים שלך (השתמש בניסוח זה):

${similarParagraphs
  .map(
    (p, i) => `
${i + 1}. ${p.content}
(דמיון: ${Math.round(p.similarity * 100)}%)
`
  )
  .join("\n")}
`
        : "אין פסקאות דומות זמינות. השתמש בשפה משפטית סטנדרטית.";

    const prompt = `
פרטי התיק:
- כותרת: ${caseContext.title || "לא צוין"}
- לקוח: ${caseContext.client_name || "לא צוין"}
- בית משפט: ${caseContext.court || "לא צוין"}
- מספר תיק: ${caseContext.case_number || "לא צוין"}

${ragContext}

תבנית המסמך:
${template}

הוראות:
1. מלא את התבנית עם פרטי התיק
2. השתמש בניסוחים מהפסקאות הדומות כשאפשר
3. שמור על טון מקצועי ועקבי
4. אל תמציא עובדות - השתמש רק במידע שניתן
5. החזר את המסמך המלא והמושלם
`;

    const document = await callGemini(prompt, DOCUMENT_GEN_SYSTEM_PROMPT);

    return NextResponse.json({ document });
  } catch (error) {
    console.error("Document generation error:", error);
    return NextResponse.json(
      { error: "שגיאה ביצירת מסמך" },
      { status: 500 }
    );
  }
}
