import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Calendar, AlertCircle, FileText, TrendingUp } from "lucide-react";
import type { Case } from "@/lib/supabase";

async function getUpcomingHearings() {
  const { data, error } = await supabase
    .from("cases")
    .select("*")
    .gte("next_hearing", new Date().toISOString())
    .order("next_hearing", { ascending: true })
    .limit(5);

  if (error) {
    console.error("Error fetching hearings:", error);
    return [];
  }

  return data as Case[];
}

async function getRecentCases() {
  const { data, error } = await supabase
    .from("cases")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(3);

  if (error) {
    console.error("Error fetching cases:", error);
    return [];
  }

  return data as Case[];
}

function formatDate(dateString: string | null) {
  if (!dateString) return "לא נקבע";
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("he-IL", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getHoursUntil(dateString: string | null) {
  if (!dateString) return null;
  const now = new Date();
  const hearing = new Date(dateString);
  const hours = Math.floor((hearing.getTime() - now.getTime()) / (1000 * 60 * 60));
  return hours;
}

export default async function Dashboard() {
  const upcomingHearings = await getUpcomingHearings();
  const recentCases = await getRecentCases();

  // Find urgent hearings (< 48 hours)
  const urgentHearings = upcomingHearings.filter((c) => {
    const hours = getHoursUntil(c.next_hearing);
    return hours !== null && hours < 48;
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">לוח בקרה</h1>
        <p className="text-muted-foreground">סקירה כללית של התיקים והדיונים הקרובים</p>
      </div>

      {/* Urgent Alerts */}
      {urgentHearings.length > 0 && (
        <Alert variant="warning">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>דיונים דחופים!</AlertTitle>
          <AlertDescription>
            יש {urgentHearings.length} דיונים בתוך 48 השעות הקרובות
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Quick Stats */}
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-lg">
              <FileText className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">תיקים פעילים</p>
              <p className="text-2xl font-bold">{recentCases.filter((c) => c.status === "open").length}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-500/10 rounded-lg">
              <Calendar className="h-6 w-6 text-blue-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">דיונים קרובים</p>
              <p className="text-2xl font-bold">{upcomingHearings.length}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-500/10 rounded-lg">
              <TrendingUp className="h-6 w-6 text-green-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">תיקים שנסגרו לאחרונה</p>
              <p className="text-2xl font-bold">
                {recentCases.filter((c) => c.status === "closed").length}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Upcoming Hearings */}
      <div>
        <h2 className="text-2xl font-bold mb-4">דיונים קרובים</h2>
        {upcomingHearings.length === 0 ? (
          <Card className="p-6">
            <p className="text-muted-foreground text-center">אין דיונים קרובים</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {upcomingHearings.map((caseItem) => {
              const hoursUntil = getHoursUntil(caseItem.next_hearing);
              const isUrgent = hoursUntil !== null && hoursUntil < 48;

              return (
                <Card key={caseItem.id} className={isUrgent ? "border-yellow-500" : ""}>
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold">{caseItem.title}</h3>
                          <Badge variant={caseItem.status === "open" ? "default" : "secondary"}>
                            {caseItem.status === "open" ? "פעיל" : "סגור"}
                          </Badge>
                          {isUrgent && <Badge variant="destructive">דחוף</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          לקוח: {caseItem.client_name || "לא צוין"}
                        </p>
                        <div className="flex items-center gap-2 text-sm">
                          <Calendar className="h-4 w-4" />
                          <span>{formatDate(caseItem.next_hearing)}</span>
                          {hoursUntil !== null && (
                            <span className="text-muted-foreground">
                              (בעוד {hoursUntil} שעות)
                            </span>
                          )}
                        </div>
                        {caseItem.court && (
                          <p className="text-sm text-muted-foreground mt-1">
                            בית משפט: {caseItem.court}
                          </p>
                        )}
                      </div>
                      <Link href={`/cases?id=${caseItem.id}`}>
                        <Button variant="outline" size="sm">
                          פרטים
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Cases */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">תיקים אחרונים</h2>
          <Link href="/cases">
            <Button variant="ghost">צפה בכל התיקים ←</Button>
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {recentCases.map((caseItem) => (
            <Card key={caseItem.id}>
              <div className="p-6">
                <div className="mb-2">
                  <h3 className="font-semibold mb-1">{caseItem.title}</h3>
                  <Badge variant={caseItem.status === "open" ? "default" : "secondary"}>
                    {caseItem.status === "open" ? "פעיל" : "סגור"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  {caseItem.client_name || "לא צוין לקוח"}
                </p>
                <Link href={`/cases?id=${caseItem.id}`}>
                  <Button variant="outline" size="sm" className="w-full">
                    צפה בתיק
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
