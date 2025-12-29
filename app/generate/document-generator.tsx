"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FileText, Copy, Check, Lightbulb } from "lucide-react";
import type { Case } from "@/lib/supabase";

interface DocumentGeneratorProps {
  caseData: Case;
}

export function DocumentGenerator({ caseData }: DocumentGeneratorProps) {
  const [template, setTemplate] = useState("");
  const [generatedDoc, setGeneratedDoc] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const exampleTemplate = `לכבוד
[שם הנתבע]
[כתובת]

הנדון: דרישה לתשלום פיצויים בגין [פרט את הנזק]

א.ג.נ.,

אני פונה אליך בשם לקוחי, ${caseData.client_name || "[שם הלקוח]"}, בעניין [תאר את הנושא].

[פרט את העובדות]

לפיכך, אני דורש ממך לשלם ללקוחי סך של [סכום] ₪ בגין [הנזק], וזאת בתוך 7 ימים מקבלת מכתב זה.

במידה ולא יתקבל התשלום במועד, אאלץ לנקוט בהליכים משפטיים נוספים.

בכבוד רב,
[חתימה]`;

  const handleGenerate = async () => {
    if (!template.trim()) {
      setError("אנא הזן תבנית למסמך");
      return;
    }

    setLoading(true);
    setError("");
    setGeneratedDoc("");

    try {
      const response = await fetch("/api/generate-document", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          caseId: caseData.id,
          template,
          caseContext: {
            title: caseData.title,
            client_name: caseData.client_name,
            court: caseData.court,
            case_number: caseData.case_number,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("שגיאה ביצירת מסמך");
      }

      const data = await response.json();
      setGeneratedDoc(data.document);
    } catch (err) {
      setError(err instanceof Error ? err.message : "שגיאה לא ידועה");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedDoc);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const useExample = () => {
    setTemplate(exampleTemplate);
  };

  return (
    <div className="space-y-6">
      <Alert>
        <Lightbulb className="h-4 w-4" />
        <AlertTitle>כיצד זה עובד?</AlertTitle>
        <AlertDescription>
          המערכת משתמשת ב-RAG (Retrieval-Augmented Generation) כדי למצוא פסקאות דומות
          מהמסמכים הקודמים שלך ולשמור על הטון והניסוח המקוריים שלך. פשוט הזן תבנית,
          והמערכת תמלא אותה עם השפה המשפטית שלך.
        </AlertDescription>
      </Alert>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg">תבנית המסמך</h3>
          <Button variant="outline" size="sm" onClick={useExample}>
            השתמש בדוגמה
          </Button>
        </div>

        <Textarea
          placeholder="הזן את תבנית המסמך כאן... השתמש ב-[שדות] למילוי אוטומטי"
          value={template}
          onChange={(e) => setTemplate(e.target.value)}
          rows={12}
          className="resize-none font-mono text-sm"
        />

        <div className="mt-4">
          <Button onClick={handleGenerate} disabled={loading} className="w-full">
            {loading ? (
              <>
                <Spinner size="sm" className="ml-2" />
                מייצר מסמך...
              </>
            ) : (
              <>
                <FileText className="ml-2 h-4 w-4" />
                צור מסמך עם RAG
              </>
            )}
          </Button>
        </div>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {generatedDoc && (
        <Card className="p-6 bg-muted/50">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lg">מסמך שנוצר</h3>
            <Button variant="ghost" size="sm" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check className="ml-2 h-4 w-4" />
                  הועתק
                </>
              ) : (
                <>
                  <Copy className="ml-2 h-4 w-4" />
                  העתק
                </>
              )}
            </Button>
          </div>
          <div className="bg-background p-6 rounded-lg border">
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
              {generatedDoc}
            </pre>
          </div>
        </Card>
      )}
    </div>
  );
}
