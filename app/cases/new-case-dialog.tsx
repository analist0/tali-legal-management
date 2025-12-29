"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { X } from "lucide-react";

interface NewCaseDialogProps {
  onClose: () => void;
}

export function NewCaseDialog({ onClose }: NewCaseDialogProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    client_name: "",
    case_number: "",
    court: "",
    next_hearing: "",
    status: "open",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title) {
      setError("שם התיק הוא שדה חובה");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/cases", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error("שגיאה ביצירת תיק");
      }

      const { case: newCase } = await response.json();
      router.push(`/cases?id=${newCase.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "שגיאה לא ידועה");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">תיק חדש</h2>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">
                שם התיק <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="לדוגמה: תביעה אזרחית - נזקי גוף"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">שם הלקוח</label>
              <Input
                placeholder="שם מלא"
                value={formData.client_name}
                onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">מספר תיק</label>
              <Input
                placeholder="לדוגמה: ת.א. 12345-01-23"
                value={formData.case_number}
                onChange={(e) => setFormData({ ...formData, case_number: e.target.value })}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">בית משפט</label>
              <Input
                placeholder="לדוגמה: בית משפט השלום תל אביב"
                value={formData.court}
                onChange={(e) => setFormData({ ...formData, court: e.target.value })}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">דיון הבא</label>
              <Input
                type="datetime-local"
                value={formData.next_hearing}
                onChange={(e) => setFormData({ ...formData, next_hearing: e.target.value })}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">סטטוס</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="open">פעיל</option>
                <option value="closed">סגור</option>
              </select>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex gap-3 pt-4">
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? (
                  <>
                    <Spinner size="sm" className="ml-2" />
                    יוצר תיק...
                  </>
                ) : (
                  "צור תיק"
                )}
              </Button>
              <Button type="button" variant="outline" onClick={onClose}>
                ביטול
              </Button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}
