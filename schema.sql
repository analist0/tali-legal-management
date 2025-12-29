-- Tali Database Schema for Supabase
-- Run this in your Supabase SQL Editor

-- Enable pgvector extension for RAG
CREATE EXTENSION IF NOT EXISTS vector;

-- Cases table: core case management
CREATE TABLE IF NOT EXISTS cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  client_name TEXT,
  case_number TEXT,
  court TEXT,
  next_hearing TIMESTAMPTZ,
  status TEXT DEFAULT 'open',
  metadata JSONB,
  tone_profile JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- AI Cache table: prevent redundant API calls
CREATE TABLE IF NOT EXISTS ai_cache (
  hash TEXT PRIMARY KEY,
  response TEXT NOT NULL,
  provider TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Legal Memory table: vector embeddings for RAG
CREATE TABLE IF NOT EXISTS legal_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding VECTOR(768),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create index for vector similarity search
CREATE INDEX IF NOT EXISTS legal_memory_embedding_idx
ON legal_memory USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Create index for case lookups
CREATE INDEX IF NOT EXISTS cases_next_hearing_idx ON cases(next_hearing);
CREATE INDEX IF NOT EXISTS cases_status_idx ON cases(status);

-- Function for finding similar legal paragraphs
CREATE OR REPLACE FUNCTION match_legal_memory(
  query_embedding VECTOR(768),
  match_threshold FLOAT DEFAULT 0.7,
  match_count INT DEFAULT 3
)
RETURNS TABLE (
  id UUID,
  case_id UUID,
  content TEXT,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    legal_memory.id,
    legal_memory.case_id,
    legal_memory.content,
    1 - (legal_memory.embedding <=> query_embedding) AS similarity
  FROM legal_memory
  WHERE 1 - (legal_memory.embedding <=> query_embedding) > match_threshold
  ORDER BY legal_memory.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Insert some sample data for testing
INSERT INTO cases (title, client_name, case_number, court, next_hearing, status)
VALUES
  ('תביעה אזרחית - נזקי גוף', 'יוסף כהן', 'ת.א. 12345-01-23', 'בית משפט השלום תל אביב', now() + interval '3 days', 'open'),
  ('תיק פלילי - תעבורה', 'שרה לוי', 'ת.פ. 54321-02-23', 'בית משפט השלום ירושלים', now() + interval '7 days', 'open'),
  ('תביעה קטנה', 'דוד אברהם', 'ת.ק. 98765-03-23', 'בית משפט השלום חיפה', now() - interval '2 days', 'closed')
ON CONFLICT DO NOTHING;

-- Insert sample legal memory (without embeddings for now)
INSERT INTO legal_memory (case_id, content)
SELECT id, 'לכבוד בית המשפט הנכבד, אני פונה אליכם בעניין תיק זה על מנת להעלות את הטענות הבאות...'
FROM cases
LIMIT 1
ON CONFLICT DO NOTHING;

-- Clients table: separate client management
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  id_number TEXT,
  address TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Update cases to reference clients
ALTER TABLE cases ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES clients(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS cases_client_id_idx ON cases(client_id);

-- Internal Calendar Events table
CREATE TABLE IF NOT EXISTS calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  event_type TEXT, -- 'hearing', 'meeting', 'deadline', 'other'
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  location TEXT,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  reminder_sent BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'scheduled', -- 'scheduled', 'completed', 'cancelled'
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS calendar_events_start_time_idx ON calendar_events(start_time);
CREATE INDEX IF NOT EXISTS calendar_events_case_id_idx ON calendar_events(case_id);
CREATE INDEX IF NOT EXISTS calendar_events_client_id_idx ON calendar_events(client_id);
CREATE INDEX IF NOT EXISTS calendar_events_status_idx ON calendar_events(status);

-- Case Arguments/Claims table
CREATE TABLE IF NOT EXISTS case_arguments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE,
  argument_type TEXT, -- 'claim', 'defense', 'evidence', 'witness'
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  order_index INTEGER,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS case_arguments_case_id_idx ON case_arguments(case_id);

-- Chat Messages table: bot conversation history
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role TEXT NOT NULL, -- 'user', 'assistant', 'system'
  content TEXT NOT NULL,
  metadata JSONB, -- function calls, context, etc.
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_messages_created_at_idx ON chat_messages(created_at DESC);

COMMENT ON TABLE cases IS 'Core case management table';
COMMENT ON TABLE ai_cache IS 'Cache for AI-generated responses to reduce API costs';
COMMENT ON TABLE legal_memory IS 'Vector embeddings of legal paragraphs for RAG-based document generation';
COMMENT ON TABLE clients IS 'Client management - contacts and personal info';
COMMENT ON TABLE calendar_events IS 'Internal calendar for hearings, meetings, deadlines';
COMMENT ON TABLE case_arguments IS 'Legal arguments, claims, evidence for each case';
COMMENT ON TABLE chat_messages IS 'Bot conversation history for context and audit';
