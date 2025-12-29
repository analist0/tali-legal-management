import { supabase } from "@/lib/supabase";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { DocumentGenerator } from "./document-generator";
import type { Case } from "@/lib/supabase";

async function getAllCases() {
  const { data, error } = await supabase
    .from("cases")
    .select("id, title, client_name, status")
    .eq("status", "open")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching cases:", error);
    return [];
  }

  return data as Pick<Case, "id" | "title" | "client_name" | "status">[];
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

export default async function GeneratePage({
  searchParams,
}: {
  searchParams: { case_id?: string };
}) {
  const { case_id } = searchParams;

  if (case_id) {
    const caseData = await getCaseById(case_id);
    if (!caseData) {
      return (
        <div className="space-y-6">
          <Alert variant="destructive">
            <AlertDescription>תיק לא נמצא</AlertDescription>
          </Alert>
          <Link href="/generate">
            <Button>בחר תיק אחר</Button>
          </Link>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">יצירת מסמך משפטי</h1>
          <p className="text-muted-foreground">
            יצירת מכתב דרישה עם טכנולוגיית RAG - שומר על הטון והניסוח שלך
          </p>
        </div>

        <Card className="p-6 bg-muted/50">
          <h3 className="font-semibold mb-2">תיק נבחר</h3>
          <p className="text-sm">
            {caseData.title} - {caseData.client_name || "לקוח לא צוין"}
          </p>
        </Card>

        <DocumentGenerator caseData={caseData} />
      </div>
    );
  }

  // No case selected - show case selection
  const cases = await getAllCases();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">יצירת מסמך משפטי</h1>
        <p className="text-muted-foreground">בחר תיק ליצירת מסמך</p>
      </div>

      {cases.length === 0 ? (
        <Card className="p-12">
          <div className="text-center">
            <h3 className="text-lg font-semibold mb-2">אין תיקים פעילים</h3>
            <p className="text-muted-foreground mb-4">
              יש ליצור תיק לפני יצירת מסמכים
            </p>
            <Link href="/cases">
              <Button>מעבר לתיקים</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {cases.map((caseItem) => (
            <Card key={caseItem.id} className="hover:shadow-md transition-shadow">
              <div className="p-6">
                <h3 className="font-semibold mb-2">{caseItem.title}</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {caseItem.client_name || "לקוח לא צוין"}
                </p>
                <Link href={`/generate?case_id=${caseItem.id}`}>
                  <Button className="w-full">בחר תיק זה</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
