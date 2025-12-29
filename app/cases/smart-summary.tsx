"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Sparkles, Copy, Check } from "lucide-react";

export function SmartSummary() {
  const [input, setInput] = useState("");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    if (!input.trim()) {
      setError("אנא הזן טקסט של החלטת בית משפט");
      return;
    }

    setLoading(true);
    setError("");
    setSummary("");

    try {
      const response = await fetch("/api/smart-summary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: input }),
      });

      if (!response.ok) {
        throw new Error("שגיאה ביצירת סיכום");
      }

      const data = await response.json();
      setSummary(data.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "שגיאה לא ידועה");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div>
        <Textarea
          placeholder="הדבק כאן את החלטת בית המשפט..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={8}
          className="resize-none"
        />
      </div>

      <Button onClick={handleGenerate} disabled={loading} className="w-full">
        {loading ? (
          <>
            <Spinner size="sm" className="ml-2" />
            מייצר סיכום...
          </>
        ) : (
          <>
            <Sparkles className="ml-2 h-4 w-4" />
            צור סיכום חכם
          </>
        )}
      </Button>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {summary && (
        <Card className="p-6 bg-muted/50">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold">סיכום</h4>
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
          <div className="prose prose-sm max-w-none dark:prose-invert">
            <div dangerouslySetInnerHTML={{ __html: summary.replace(/\n/g, "<br />") }} />
          </div>
        </Card>
      )}
    </div>
  );
}
