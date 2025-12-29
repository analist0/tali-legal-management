import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FileText, Calendar, ArrowRight, Sparkles } from "lucide-react";
import type { Case } from "@/lib/supabase";
import { SmartSummary } from "./smart-summary";

async function getAllCases() {
  const { data, error } = await supabase
    .from("cases")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching cases:", error);
    return [];
  }

  return data as Case[];
}

async function getCaseById(id: string) {
  const { data, error } = await supabase
    .from("cases")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching case:", error);
    return null;
  }

  return data as Case;
}

function formatDate(dateString: string | null) {
  if (!dateString) return "לא נקבע";
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("he-IL", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

// Cases List View
function CasesList({ cases }: { cases: Case[] }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">תיקים</h1>
          <p className="text-muted-foreground">ניהול כל התיקים המשפטיים</p>
        </div>
        <Button>
          <FileText className="ml-2 h-4 w-4" />
          תיק חדש
        </Button>
      </div>

      {cases.length === 0 ? (
        <Card className="p-12">
          <div className="text-center">
            <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">אין תיקים עדיין</h3>
            <p className="text-muted-foreground mb-4">התחל על ידי יצירת תיק חדש</p>
            <Button>יצירת תיק ראשון</Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4">
          {cases.map((caseItem) => (
            <Card key={caseItem.id} className="hover:shadow-md transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-xl font-semibold">{caseItem.title}</h3>
                      <Badge variant={caseItem.status === "open" ? "default" : "secondary"}>
                        {caseItem.status === "open" ? "פעיל" : "סגור"}
                      </Badge>
                    </div>

                    <div className="space-y-1 text-sm text-muted-foreground">
                      {caseItem.client_name && (
                        <p>לקוח: {caseItem.client_name}</p>
                      )}
                      {caseItem.case_number && (
                        <p>מספר תיק: {caseItem.case_number}</p>
                      )}
                      {caseItem.court && <p>בית משפט: {caseItem.court}</p>}
                      {caseItem.next_hearing && (
                        <div className="flex items-center gap-2 mt-2">
                          <Calendar className="h-4 w-4" />
                          <span>דיון הבא: {formatDate(caseItem.next_hearing)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <Link href={`/cases?id=${caseItem.id}`}>
                    <Button>
                      פתח תיק
                      <ArrowRight className="mr-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// Single Case View
function SingleCaseView({ caseData }: { caseData: Case }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/cases">
          <Button variant="ghost" size="sm">
            ← חזרה לתיקים
          </Button>
        </Link>
      </div>

      <div>
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-3xl font-bold">{caseData.title}</h1>
          <Badge variant={caseData.status === "open" ? "default" : "secondary"}>
            {caseData.status === "open" ? "פעיל" : "סגור"}
          </Badge>
        </div>
        {caseData.case_number && (
          <p className="text-muted-foreground">מספר תיק: {caseData.case_number}</p>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h3 className="font-semibold mb-4">פרטי תיק</h3>
          <div className="space-y-3">
            <div>
              <p className="text-sm text-muted-foreground">לקוח</p>
              <p className="font-medium">{caseData.client_name || "לא צוין"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">בית משפט</p>
              <p className="font-medium">{caseData.court || "לא צוין"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">דיון הבא</p>
              <p className="font-medium">{formatDate(caseData.next_hearing)}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold mb-4">פעולות מהירות</h3>
          <div className="space-y-3">
            <Link href={`/generate?case_id=${caseData.id}`} className="block">
              <Button className="w-full" variant="outline">
                <FileText className="ml-2 h-4 w-4" />
                יצירת מסמך
              </Button>
            </Link>
            <Button className="w-full" variant="outline">
              <Calendar className="ml-2 h-4 w-4" />
              עדכון דיון
            </Button>
          </div>
        </Card>
      </div>

      {/* Smart Summary Section */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-lg">סיכום חכם של החלטת בית משפט</h3>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          הדבק את החלטת בית המשפט למטה וקבל סיכום מבוסס AI עם ההלכה, הרלוונטיות והציטוט המנצח
        </p>
        <SmartSummary />
      </Card>

      {/* Metadata */}
      {caseData.metadata && (
        <Card className="p-6">
          <h3 className="font-semibold mb-4">מטא-דאטה</h3>
          <pre className="text-sm bg-muted p-4 rounded-md overflow-auto">
            {JSON.stringify(caseData.metadata, null, 2)}
          </pre>
        </Card>
      )}
    </div>
  );
}

// Main Page Component
export default async function CasesPage({
  searchParams,
}: {
  searchParams: { id?: string };
}) {
  const { id } = searchParams;

  if (id) {
    const caseData = await getCaseById(id);
    if (!caseData) {
      return (
        <div className="space-y-6">
          <Alert variant="destructive">
            <AlertDescription>תיק לא נמצא</AlertDescription>
          </Alert>
          <Link href="/cases">
            <Button>חזרה לתיקים</Button>
          </Link>
        </div>
      );
    }
    return <SingleCaseView caseData={caseData} />;
  }

  const cases = await getAllCases();
  return <CasesList cases={cases} />;
}
