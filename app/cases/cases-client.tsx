"use client";

import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, ArrowRight, Calendar } from "lucide-react";
import type { Case } from "@/lib/supabase";
import { NewCaseDialog } from "./new-case-dialog";

function formatDate(dateString: string | null) {
  if (!dateString) return "לא נקבע";
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("he-IL", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

interface CasesClientProps {
  cases: Case[];
}

export function CasesClient({ cases }: CasesClientProps) {
  const [showNewCase, setShowNewCase] = useState(false);

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">תיקים</h1>
            <p className="text-muted-foreground">ניהול כל התיקים המשפטיים</p>
          </div>
          <Button onClick={() => setShowNewCase(true)}>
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
              <Button onClick={() => setShowNewCase(true)}>יצירת תיק ראשון</Button>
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
                        {caseItem.client_name && <p>לקוח: {caseItem.client_name}</p>}
                        {caseItem.case_number && <p>מספר תיק: {caseItem.case_number}</p>}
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

      {showNewCase && <NewCaseDialog onClose={() => setShowNewCase(false)} />}
    </>
  );
}
