import { supabase } from "./supabase";

/**
 * Bot Functions - CRUD operations for the AI assistant
 * These functions are called by Grok-3-mini via function calling
 */

// ==================== CLIENTS ====================

export async function createClient(params: {
  name: string;
  phone?: string;
  email?: string;
  id_number?: string;
  address?: string;
  notes?: string;
}) {
  const { data, error } = await supabase
    .from("clients")
    .insert(params)
    .select()
    .single();

  if (error) throw new Error(`Failed to create client: ${error.message}`);
  return { success: true, client: data };
}

export async function searchClients(query: string) {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .or(`name.ilike.%${query}%,phone.ilike.%${query}%,email.ilike.%${query}%`)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) throw new Error(`Failed to search clients: ${error.message}`);
  return { success: true, clients: data };
}

export async function getClient(clientId: string) {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .single();

  if (error) throw new Error(`Failed to get client: ${error.message}`);
  return { success: true, client: data };
}

export async function updateClient(
  clientId: string,
  updates: {
    name?: string;
    phone?: string;
    email?: string;
    id_number?: string;
    address?: string;
    notes?: string;
  }
) {
  const { data, error } = await supabase
    .from("clients")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", clientId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update client: ${error.message}`);
  return { success: true, client: data };
}

export async function deleteClient(clientId: string) {
  const { error } = await supabase.from("clients").delete().eq("id", clientId);

  if (error) throw new Error(`Failed to delete client: ${error.message}`);
  return { success: true, message: "Client deleted successfully" };
}

// ==================== CASES ====================

export async function createCase(params: {
  title: string;
  client_id?: string;
  case_number?: string;
  court?: string;
  next_hearing?: string;
  status?: string;
  metadata?: any;
}) {
  const { data, error } = await supabase
    .from("cases")
    .insert(params)
    .select()
    .single();

  if (error) throw new Error(`Failed to create case: ${error.message}`);
  return { success: true, case: data };
}

export async function searchCases(query: string) {
  const { data, error } = await supabase
    .from("cases")
    .select("*, clients(name)")
    .or(
      `title.ilike.%${query}%,case_number.ilike.%${query}%,court.ilike.%${query}%`
    )
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) throw new Error(`Failed to search cases: ${error.message}`);
  return { success: true, cases: data };
}

export async function getCase(caseId: string) {
  const { data, error } = await supabase
    .from("cases")
    .select("*, clients(name, phone, email)")
    .eq("id", caseId)
    .single();

  if (error) throw new Error(`Failed to get case: ${error.message}`);
  return { success: true, case: data };
}

export async function updateCase(
  caseId: string,
  updates: {
    title?: string;
    client_id?: string;
    case_number?: string;
    court?: string;
    next_hearing?: string;
    status?: string;
    metadata?: any;
  }
) {
  const { data, error } = await supabase
    .from("cases")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", caseId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update case: ${error.message}`);
  return { success: true, case: data };
}

export async function deleteCase(caseId: string) {
  const { error } = await supabase.from("cases").delete().eq("id", caseId);

  if (error) throw new Error(`Failed to delete case: ${error.message}`);
  return { success: true, message: "Case deleted successfully" };
}

// ==================== CASE ARGUMENTS ====================

export async function addCaseArgument(params: {
  case_id: string;
  argument_type: string;
  title: string;
  content: string;
  order_index?: number;
}) {
  const { data, error } = await supabase
    .from("case_arguments")
    .insert(params)
    .select()
    .single();

  if (error) throw new Error(`Failed to add argument: ${error.message}`);
  return { success: true, argument: data };
}

export async function getCaseArguments(caseId: string) {
  const { data, error } = await supabase
    .from("case_arguments")
    .select("*")
    .eq("case_id", caseId)
    .order("order_index", { ascending: true });

  if (error) throw new Error(`Failed to get arguments: ${error.message}`);
  return { success: true, arguments: data };
}

export async function updateCaseArgument(
  argumentId: string,
  updates: {
    title?: string;
    content?: string;
    argument_type?: string;
    order_index?: number;
  }
) {
  const { data, error } = await supabase
    .from("case_arguments")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", argumentId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update argument: ${error.message}`);
  return { success: true, argument: data };
}

export async function deleteCaseArgument(argumentId: string) {
  const { error } = await supabase
    .from("case_arguments")
    .delete()
    .eq("id", argumentId);

  if (error) throw new Error(`Failed to delete argument: ${error.message}`);
  return { success: true, message: "Argument deleted successfully" };
}

// ==================== CALENDAR EVENTS ====================

export async function createCalendarEvent(params: {
  title: string;
  description?: string;
  event_type: string;
  start_time: string;
  end_time?: string;
  location?: string;
  case_id?: string;
  client_id?: string;
}) {
  const { data, error } = await supabase
    .from("calendar_events")
    .insert(params)
    .select()
    .single();

  if (error) throw new Error(`Failed to create event: ${error.message}`);
  return { success: true, event: data };
}

export async function getUpcomingEvents(days: number = 30) {
  const startDate = new Date().toISOString();
  const endDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("calendar_events")
    .select("*, cases(title, case_number), clients(name)")
    .gte("start_time", startDate)
    .lte("start_time", endDate)
    .eq("status", "scheduled")
    .order("start_time", { ascending: true });

  if (error) throw new Error(`Failed to get events: ${error.message}`);
  return { success: true, events: data };
}

export async function updateCalendarEvent(
  eventId: string,
  updates: {
    title?: string;
    description?: string;
    start_time?: string;
    end_time?: string;
    location?: string;
    status?: string;
  }
) {
  const { data, error } = await supabase
    .from("calendar_events")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", eventId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update event: ${error.message}`);
  return { success: true, event: data };
}

export async function deleteCalendarEvent(eventId: string) {
  const { error } = await supabase
    .from("calendar_events")
    .delete()
    .eq("id", eventId);

  if (error) throw new Error(`Failed to delete event: ${error.message}`);
  return { success: true, message: "Event deleted successfully" };
}

// ==================== FUNCTION DEFINITIONS FOR GROK ====================

export const BOT_FUNCTIONS = [
  {
    name: "create_client",
    description: "יצירת לקוח חדש במערכת",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "שם הלקוח" },
        phone: { type: "string", description: "מספר טלפון" },
        email: { type: "string", description: "כתובת אימייל" },
        id_number: { type: "string", description: "תעודת זהות" },
        address: { type: "string", description: "כתובת" },
        notes: { type: "string", description: "הערות" },
      },
      required: ["name"],
    },
  },
  {
    name: "search_clients",
    description: "חיפוש לקוחות לפי שם, טלפון או אימייל",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "מילת חיפוש" },
      },
      required: ["query"],
    },
  },
  {
    name: "get_client",
    description: "קבלת פרטי לקוח לפי מזהה",
    parameters: {
      type: "object",
      properties: {
        clientId: { type: "string", description: "מזהה הלקוח" },
      },
      required: ["clientId"],
    },
  },
  {
    name: "create_case",
    description: "יצירת תיק משפטי חדש",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "כותרת התיק" },
        client_id: { type: "string", description: "מזהה הלקוח" },
        case_number: { type: "string", description: "מספר תיק" },
        court: { type: "string", description: "בית משפט" },
        next_hearing: { type: "string", description: "תאריך דיון הבא (ISO 8601)" },
        status: { type: "string", description: "סטטוס (open/closed)" },
      },
      required: ["title"],
    },
  },
  {
    name: "search_cases",
    description: "חיפוש תיקים לפי כותרת, מספר תיק או בית משפט",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "מילת חיפוש" },
      },
      required: ["query"],
    },
  },
  {
    name: "get_case",
    description: "קבלת פרטי תיק לפי מזהה",
    parameters: {
      type: "object",
      properties: {
        caseId: { type: "string", description: "מזהה התיק" },
      },
      required: ["caseId"],
    },
  },
  {
    name: "add_case_argument",
    description: "הוספת טענה לתיק",
    parameters: {
      type: "object",
      properties: {
        case_id: { type: "string", description: "מזהה התיק" },
        argument_type: {
          type: "string",
          description: "סוג הטענה (claim/defense/evidence/witness)",
        },
        title: { type: "string", description: "כותרת הטענה" },
        content: { type: "string", description: "תוכן הטענה" },
      },
      required: ["case_id", "argument_type", "title", "content"],
    },
  },
  {
    name: "get_case_arguments",
    description: "קבלת כל הטענות של תיק",
    parameters: {
      type: "object",
      properties: {
        caseId: { type: "string", description: "מזהה התיק" },
      },
      required: ["caseId"],
    },
  },
  {
    name: "create_calendar_event",
    description: "יצירת אירוע חדש ביומן",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "כותרת האירוע" },
        description: { type: "string", description: "תיאור" },
        event_type: {
          type: "string",
          description: "סוג אירוע (hearing/meeting/deadline/other)",
        },
        start_time: { type: "string", description: "תאריך התחלה (ISO 8601)" },
        end_time: { type: "string", description: "תאריך סיום (ISO 8601)" },
        location: { type: "string", description: "מיקום" },
        case_id: { type: "string", description: "מזהה תיק (אופציונלי)" },
        client_id: { type: "string", description: "מזהה לקוח (אופציונלי)" },
      },
      required: ["title", "event_type", "start_time"],
    },
  },
  {
    name: "get_upcoming_events",
    description: "קבלת אירועים קרובים",
    parameters: {
      type: "object",
      properties: {
        days: { type: "number", description: "מספר ימים קדימה (ברירת מחדל: 30)" },
      },
    },
  },
];

// Function executor - maps function names to actual implementations
export async function executeFunction(
  functionName: string,
  args: any
): Promise<any> {
  const functions: Record<string, Function> = {
    create_client: () => createClient(args),
    search_clients: () => searchClients(args.query),
    get_client: () => getClient(args.clientId),
    update_client: () => updateClient(args.clientId, args),
    delete_client: () => deleteClient(args.clientId),
    create_case: () => createCase(args),
    search_cases: () => searchCases(args.query),
    get_case: () => getCase(args.caseId),
    update_case: () => updateCase(args.caseId, args),
    delete_case: () => deleteCase(args.caseId),
    add_case_argument: () => addCaseArgument(args),
    get_case_arguments: () => getCaseArguments(args.caseId),
    update_case_argument: () => updateCaseArgument(args.argumentId, args),
    delete_case_argument: () => deleteCaseArgument(args.argumentId),
    create_calendar_event: () => createCalendarEvent(args),
    get_upcoming_events: () => getUpcomingEvents(args.days || 30),
    update_calendar_event: () => updateCalendarEvent(args.eventId, args),
    delete_calendar_event: () => deleteCalendarEvent(args.eventId),
  };

  const func = functions[functionName];
  if (!func) {
    throw new Error(`Unknown function: ${functionName}`);
  }

  return await func();
}
