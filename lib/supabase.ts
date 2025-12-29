import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey);

// Database types
export type Case = {
  id: string;
  title: string;
  client_name: string | null;
  case_number: string | null;
  court: string | null;
  next_hearing: string | null;
  status: string;
  metadata: Record<string, any> | null;
  tone_profile: Record<string, any> | null;
};

export type AICache = {
  hash: string;
  response: string;
  provider: string;
  created_at: string;
};

export type LegalMemory = {
  id: string;
  case_id: string | null;
  content: string;
  embedding: number[] | null;
  created_at: string;
};
