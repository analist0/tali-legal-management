"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Send, Trash2, Bot, User } from "lucide-react";

type Message = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  metadata?: {
    functionCalls?: Array<{
      name: string;
      arguments: any;
      result: any;
    }>;
  };
  created_at: string;
};

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadHistory = async () => {
    try {
      const response = await fetch("/api/chat?limit=50");
      const data = await response.json();
      setMessages(data.messages || []);
    } catch (error) {
      console.error("Failed to load history:", error);
    } finally {
      setInitialLoad(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput("");
    setLoading(true);

    // Optimistically add user message
    const tempUserMsg: Message = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: userMessage,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage }),
      });

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      // Add assistant response
      const assistantMsg: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.message,
        metadata: { functionCalls: data.functionCalls },
        created_at: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (error: any) {
      console.error("Chat error:", error);

      // Show error message
      const errorMsg: Message = {
        id: `error-${Date.now()}`,
        role: "assistant",
        content: `שגיאה: ${error.message}`,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = async () => {
    if (!confirm("למחוק את כל ההיסטוריה?")) return;

    try {
      await fetch("/api/chat", { method: "DELETE" });
      setMessages([]);
    } catch (error) {
      console.error("Failed to clear history:", error);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (initialLoad) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Bot className="h-6 w-6" />
            טלי - העוזרת החכמה
          </h2>
          <p className="text-sm text-muted-foreground">
            נהלי לקוחות, תיקים, יומן ועוד - פשוט בקשי
          </p>
        </div>
        {messages.length > 0 && (
          <Button variant="outline" size="sm" onClick={clearHistory}>
            <Trash2 className="h-4 w-4 ml-2" />
            נקה היסטוריה
          </Button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto mb-4 space-y-4 p-4 border rounded-lg bg-muted/20">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <Bot className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">התחל שיחה עם טלי</h3>
            <p className="text-sm text-muted-foreground mb-6">
              דוגמאות למה אפשר לשאול:
            </p>
            <div className="text-sm text-muted-foreground space-y-1 max-w-md mx-auto">
              <p>💬 "צור לקוח חדש בשם יוסי כהן, טלפון 050-1234567"</p>
              <p>💬 "חפש תיק של שרה לוי"</p>
              <p>💬 "הוסף דיון ליום רביעי הקרוב בשעה 10:00"</p>
              <p>💬 "מה יש לי השבוע?"</p>
              <p>💬 "קרא לי את הטענות בתיק X"</p>
            </div>
          </div>
        )}

        {messages
          .filter((msg) => msg.role !== "system")
          .map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {message.role === "assistant" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                  <Bot className="h-5 w-5 text-primary-foreground" />
                </div>
              )}

              <div
                className={`max-w-[80%] ${
                  message.role === "user" ? "order-first" : ""
                }`}
              >
                <Card
                  className={`p-4 ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-card"
                  }`}
                >
                  <div className="whitespace-pre-wrap text-sm">
                    {message.content}
                  </div>

                  {/* Function Calls */}
                  {message.metadata?.functionCalls &&
                    message.metadata.functionCalls.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-border/50 space-y-2">
                        <div className="text-xs font-semibold opacity-70">
                          פעולות שבוצעו:
                        </div>
                        {message.metadata.functionCalls.map((call, idx) => (
                          <div key={idx} className="text-xs">
                            <Badge variant="secondary" className="text-xs">
                              {call.name}
                            </Badge>
                            {call.result?.success && (
                              <span className="mr-2 opacity-70">✓</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                </Card>

                <div className="text-xs text-muted-foreground mt-1 px-1">
                  {new Date(message.created_at).toLocaleTimeString("he-IL", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>

              {message.role === "user" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                  <User className="h-5 w-5 text-muted-foreground" />
                </div>
              )}
            </div>
          ))}

        {loading && (
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <Bot className="h-5 w-5 text-primary-foreground" />
            </div>
            <Card className="p-4">
              <Spinner size="sm" />
              <span className="mr-2 text-sm text-muted-foreground">
                טלי חושבת...
              </span>
            </Card>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="שאל את טלי משהו... (Enter לשלוח, Shift+Enter לשורה חדשה)"
          className="min-h-[80px] resize-none"
          disabled={loading}
        />
        <Button
          onClick={sendMessage}
          disabled={!input.trim() || loading}
          size="lg"
          className="px-8"
        >
          <Send className="h-5 w-5 ml-2" />
          שלח
        </Button>
      </div>
    </div>
  );
}
