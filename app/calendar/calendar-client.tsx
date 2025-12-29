"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Calendar as CalendarIcon,
  Plus,
  Edit,
  Trash2,
  ExternalLink,
  RefreshCw,
  Sparkles,
} from "lucide-react";

type CalendarEvent = {
  id: string;
  summary: string;
  description?: string;
  start: { dateTime: string };
  end: { dateTime: string };
  location?: string;
};

export function CalendarClient() {
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [showNewEvent, setShowNewEvent] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState("");

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    try {
      const response = await fetch("/api/calendar/status");
      const data = await response.json();
      setConnected(data.connected);
      if (data.connected) {
        loadEvents();
      }
    } catch (error) {
      console.error("Error checking connection:", error);
    }
  };

  const connectCalendar = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/calendar/auth");
      const data = await response.json();
      window.location.href = data.authUrl;
    } catch (error) {
      console.error("Error connecting calendar:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadEvents = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/calendar/events");
      const data = await response.json();
      setEvents(data.events || []);
    } catch (error) {
      console.error("Error loading events:", error);
    } finally {
      setLoading(false);
    }
  };

  const getAiSuggestions = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/calendar/ai-analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events }),
      });
      const data = await response.json();
      setAiSuggestions(data.suggestions);
    } catch (error) {
      console.error("Error getting AI suggestions:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("he-IL", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const isUpcoming = (dateString: string) => {
    return new Date(dateString) > new Date();
  };

  if (!connected) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">יומן Google</h1>
          <p className="text-muted-foreground">
            חבר את יומן Google שלך לניהול דיונים ופגישות
          </p>
        </div>

        <Card className="p-12">
          <div className="text-center max-w-md mx-auto">
            <CalendarIcon className="h-16 w-16 mx-auto mb-6 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2">חיבור ליומן Google</h3>
            <p className="text-muted-foreground mb-6">
              חבר את יומן Google שלך כדי לסנכרן אוטומטית דיונים, קבוע פגישות חדשות,
              וקבל תזכורות חכמות מבוססות AI
            </p>

            <Alert className="mb-6 text-right">
              <Sparkles className="h-4 w-4" />
              <AlertTitle>מה תקבל?</AlertTitle>
              <AlertDescription>
                <ul className="list-disc list-inside space-y-1 mt-2">
                  <li>סנכרון אוטומטי של כל הדיונים</li>
                  <li>יצירת אירועים ישירות מהמערכת</li>
                  <li>תזכורות חכמות 24/48 שעות לפני</li>
                  <li>ניתוח AI לסדרי עדיפויות</li>
                  <li>עדכון אוטומטי בשינויי תאריכים</li>
                </ul>
              </AlertDescription>
            </Alert>

            <Button onClick={connectCalendar} disabled={loading} size="lg">
              {loading ? (
                <>
                  <Spinner size="sm" className="ml-2" />
                  מתחבר...
                </>
              ) : (
                <>
                  <CalendarIcon className="ml-2 h-5 w-5" />
                  התחבר ליומן Google
                </>
              )}
            </Button>

            <p className="text-sm text-muted-foreground mt-4">
              תועבר לדף אימות של Google. נדרשת הרשאה לקריאה ועריכה של היומן.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">יומן Google</h1>
          <p className="text-muted-foreground">
            {events.length} אירועים בחודש הקרוב
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={getAiSuggestions}>
            <Sparkles className="ml-2 h-4 w-4" />
            המלצות AI
          </Button>
          <Button variant="outline" onClick={loadEvents}>
            <RefreshCw className="ml-2 h-4 w-4" />
            רענן
          </Button>
          <Button onClick={() => setShowNewEvent(true)}>
            <Plus className="ml-2 h-4 w-4" />
            אירוע חדש
          </Button>
        </div>
      </div>

      {aiSuggestions && (
        <Alert>
          <Sparkles className="h-4 w-4" />
          <AlertTitle>המלצות AI לניהול זמן</AlertTitle>
          <AlertDescription className="whitespace-pre-wrap mt-2">
            {aiSuggestions}
          </AlertDescription>
        </Alert>
      )}

      {loading && (
        <div className="flex justify-center py-12">
          <Spinner size="lg" />
        </div>
      )}

      {!loading && events.length === 0 && (
        <Card className="p-12">
          <div className="text-center">
            <CalendarIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">אין אירועים קרובים</h3>
            <p className="text-muted-foreground mb-4">
              היומן שלך ריק עבור החודש הקרוב
            </p>
            <Button onClick={() => setShowNewEvent(true)}>צור אירוע ראשון</Button>
          </div>
        </Card>
      )}

      {!loading && events.length > 0 && (
        <div className="space-y-4">
          {events.map((event) => (
            <Card key={event.id} className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold text-lg">{event.summary}</h3>
                    {isUpcoming(event.start.dateTime) && (
                      <Badge>קרוב</Badge>
                    )}
                  </div>

                  {event.description && (
                    <p className="text-sm text-muted-foreground mb-2">
                      {event.description}
                    </p>
                  )}

                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>
                      <CalendarIcon className="inline h-3 w-3 ml-1" />
                      {formatDate(event.start.dateTime)}
                    </p>
                    {event.location && <p>📍 {event.location}</p>}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="ghost" size="icon">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
