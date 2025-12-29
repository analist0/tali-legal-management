# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Tali** - Legal Case Management MVP for Israeli Lawyer

A ZERO-MAINTENANCE production app that MUST run on Android via Termux with minimal Kali Linux environment.

**Critical Constraint**: Everything must be Termux-compatible (pure JS/TS only, NO native modules).

## Environment

**Target Runtime**:
- OS: Android (Termux + Kali minimal)
- Node.js: v20 (Termux pkg)
- Python: 3.11 (Termux pkg)
- No root/sudo, no systemd, no Docker
- Limited RAM, no background daemons

**Development Commands**:
```bash
npm install        # Install dependencies (Termux-safe only)
npm run dev        # Start Next.js dev server (http://localhost:3000)
npm run build      # Production build
npm run start      # Start production server
npm run lint       # ESLint
npm run type-check # TypeScript validation
```

**Deployment**: Vercel Free Tier via `npx vercel --prod`

## Tech Stack

**Framework**: Next.js 14 (App Router), TypeScript, Tailwind CSS, RTL (Hebrew)

**Database**: Supabase (PostgreSQL + pgvector)
- No Prisma, no local DB
- Supabase JS SDK only (`@supabase/supabase-js`)
- RLS disabled (single-user MVP)

**AI/ML**:
- Google Gemini 1.5 Flash (primary, via `lib/gemini.ts`)
- XAI integration (via `lib/xai.ts`)
- Fetch API only (no streaming)
- Response caching via `ai_cache` table

**Icons**: Lucide React only

**Styling**:
- Tailwind CSS with `class-variance-authority`, `clsx`, `tailwind-merge`
- Full RTL support for Hebrew
- Dark/light theme via `theme-provider.tsx`

## HARD CONSTRAINTS (DO NOT VIOLATE)

**❌ NEVER USE**:
- Native Node modules: `sharp`, `canvas`, `bcrypt`, `sqlite3`, `better-sqlite3`
- `node-gyp`, `Prisma`, `Puppeteer`, `Playwright`
- WebSocket servers, Docker, PM2, systemd services
- Any package requiring native compilation

**✅ ONLY USE**:
- Pure JS/TS packages
- Fetch API (no axios with native deps)
- Edge-compatible code
- Supabase JS SDK
- REST APIs only

**Next.js Configuration** (`next.config.js`):
- `images.unoptimized: true` - No native image optimization
- `swcMinify: false` - Use Babel fallback instead of SWC
- `forceSwcTransforms: false` - Webpack instead of Turbopack
- Webpack fallbacks: `fs: false, net: false, tls: false`

## Database Schema (Supabase)

All schema in `schema.sql`. Run in Supabase SQL Editor:

```sql
-- Enable pgvector for RAG
CREATE EXTENSION IF NOT EXISTS vector;

-- cases: core case management
CREATE TABLE cases (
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

-- ai_cache: prevent redundant API calls
CREATE TABLE ai_cache (
  hash TEXT PRIMARY KEY,
  response TEXT NOT NULL,
  provider TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- legal_memory: vector embeddings for RAG
CREATE TABLE legal_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding VECTOR(768),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX legal_memory_embedding_idx ON legal_memory
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
CREATE INDEX cases_next_hearing_idx ON cases(next_hearing);
CREATE INDEX cases_status_idx ON cases(status);

-- Vector search function
CREATE FUNCTION match_legal_memory(
  query_embedding VECTOR(768),
  match_threshold FLOAT DEFAULT 0.7,
  match_count INT DEFAULT 3
) RETURNS TABLE (id UUID, case_id UUID, content TEXT, similarity FLOAT);
```

## Project Structure

```
tali/
├── app/
│   ├── page.tsx                           # Dashboard (/)
│   ├── layout.tsx                         # Root layout with RTL, theme provider
│   ├── globals.css                        # Global Tailwind styles
│   ├── cases/
│   │   ├── page.tsx                       # Cases list & single view (/cases)
│   │   ├── cases-client.tsx               # Client component for case list
│   │   ├── smart-summary.tsx              # AI summary component
│   │   └── new-case-dialog.tsx            # Dialog for creating cases
│   ├── generate/
│   │   ├── page.tsx                       # Document generator (/generate)
│   │   └── document-generator.tsx         # RAG-powered generator component
│   ├── calendar/
│   │   ├── page.tsx                       # Google Calendar integration
│   │   └── calendar-client.tsx            # Calendar UI client component
│   └── api/
│       ├── smart-summary/route.ts         # POST - AI court decision summary
│       ├── generate-document/route.ts     # POST - RAG document generation
│       ├── cases/route.ts                 # GET/POST/PUT/DELETE - CRUD for cases
│       └── calendar/
│           ├── auth/route.ts              # Google OAuth flow start
│           ├── callback/route.ts          # Google OAuth callback
│           ├── status/route.ts            # Check OAuth status
│           ├── events/route.ts            # Fetch calendar events
│           └── ai-analyze/route.ts        # AI analysis of calendar events
├── components/
│   ├── navbar.tsx                         # Navigation with theme toggle
│   ├── theme-provider.tsx                 # Dark/light mode context
│   └── ui/                                # Reusable UI components
├── lib/
│   ├── supabase.ts                        # Supabase client + TypeScript types
│   ├── gemini.ts                          # Gemini API wrapper with caching
│   ├── xai.ts                             # XAI integration
│   ├── rag.ts                             # Vector search & embedding functions
│   ├── google-calendar.ts                 # Google Calendar OAuth & API
│   └── utils.ts                           # Utility functions (cn, etc.)
├── schema.sql                             # Complete Supabase schema
├── next.config.js                         # Next.js config (Termux-optimized)
├── tailwind.config.ts                     # Tailwind configuration
└── tsconfig.json                          # TypeScript config (paths: @/*)
```

## Application Architecture

### Route Structure

- `/` - Dashboard (next hearings, alerts, status badges)
- `/cases` - Case list view
- `/cases?id=UUID` - Single case view (same page, conditional rendering)
- `/generate?case_id=UUID` - Document generator with RAG
- `/calendar` - Google Calendar integration

### Feature: Dashboard (`/`)

Server-rendered dashboard showing:
- Next upcoming hearing
- Case status badges (open/closed)
- Alerts for hearings <48h away
- **NO polling, NO background jobs** - static SSR only

### Feature: Smart Case Summary (`/cases`)

**Client Component Pattern**: `smart-summary.tsx`

**Flow**:
1. User pastes court decision text
2. Client calls `POST /api/smart-summary` with text
3. API route:
   - Hashes input (SHA-256 via `hashInput()`)
   - Checks `ai_cache` table
   - If cached → return immediately
   - Else → call `getCachedOrGenerate()` from `lib/gemini.ts`
4. Gemini generates summary with `COURT_SUMMARY_SYSTEM_PROMPT`
5. Response cached in `ai_cache` table
6. Returns Markdown with:
   - **שורה תחתונה (הלכה)**: one sentence
   - **רלוונטיות**: why it matters
   - **ציטוט מנצח**: key quote

**API Route Pattern** (`app/api/smart-summary/route.ts`):
```typescript
import { getCachedOrGenerate, COURT_SUMMARY_SYSTEM_PROMPT } from "@/lib/gemini";

export async function POST(request: NextRequest) {
  const { text } = await request.json();
  const summary = await getCachedOrGenerate(text, COURT_SUMMARY_SYSTEM_PROMPT);
  return NextResponse.json({ summary });
}
```

### Feature: RAG Document Generator (`/generate`)

**RAG-Powered Letter of Demand**:

1. Select case by UUID (from query param `?case_id=UUID`)
2. User provides template or uses default
3. System queries pgvector for 2-3 similar paragraphs
4. Gemini generates draft maintaining lawyer's tone
5. **NEVER invents legal claims** - reuses existing language only

**Vector Search** (`lib/rag.ts`):
```typescript
// Simple embedding for MVP (replace with real model in production)
export function generateSimpleEmbedding(text: string): number[] {
  // 768-dimensional vector, hash-based for MVP
  // TODO: Use Google's text-embedding-004 in production
}

export async function findSimilarParagraphs(
  queryText: string,
  caseId?: string,
  limit: number = 3
) {
  const queryEmbedding = generateSimpleEmbedding(queryText);
  const { data } = await supabase.rpc("match_legal_memory", {
    query_embedding: queryEmbedding,
    match_threshold: 0.3,
    match_count: limit,
  });
  return data || [];
}
```

**Prompt Engineering** (`lib/gemini.ts`):
```typescript
export const DOCUMENT_GEN_SYSTEM_PROMPT = `אתה עורך דין ישראלי מנוסה המנסח מכתב דרישה.
השתמש בניסוחים הקודמים של עורך הדין במדויק ככל האפשר.
שמור על טון מקצועי ועקבי.
אל תמציא טענות משפטיות חדשות - השתמש בשפה קיימת בלבד.`;
```

### Feature: Google Calendar Integration (`/calendar`)

**OAuth Flow**:
1. `GET /api/calendar/auth` - Redirects to Google OAuth
2. `GET /api/calendar/callback` - Handles OAuth callback
3. `GET /api/calendar/status` - Check if authenticated
4. `GET /api/calendar/events` - Fetch calendar events
5. `POST /api/calendar/ai-analyze` - AI analysis of events

**Implementation**: See `lib/google-calendar.ts` for OAuth helpers

## Core Library Patterns

### Gemini API (`lib/gemini.ts`)

```typescript
// Pure fetch-based (Termux-safe)
export async function callGemini(
  prompt: string,
  systemPrompt?: string
): Promise<string> {
  const body: any = {
    contents: [{ parts: [{ text: prompt }] }],
  };
  if (systemPrompt) {
    body.systemInstruction = { parts: [{ text: systemPrompt }] };
  }
  const response = await fetch(
    `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
  );
  const data: GeminiResponse = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

// Cache-aware wrapper
export async function getCachedOrGenerate(
  input: string,
  systemPrompt?: string
): Promise<string> {
  const hash = hashInput(input);
  const { data: cached } = await supabase
    .from("ai_cache")
    .select("response")
    .eq("hash", hash)
    .single();
  if (cached) return cached.response;

  const response = await callGemini(input, systemPrompt);
  await supabase.from("ai_cache").insert({ hash, response, provider: "gemini" });
  return response;
}
```

### Supabase Client (`lib/supabase.ts`)

```typescript
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// TypeScript types exported
export type Case = { id: string; title: string; ... };
export type AICache = { hash: string; response: string; ... };
export type LegalMemory = { id: string; content: string; embedding: number[]; ... };
```

### API Route Pattern

All API routes in `app/api/**/route.ts` follow this pattern:

```typescript
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { param } = await request.json();

    // Validation
    if (!param) {
      return NextResponse.json({ error: "הודעה בעברית" }, { status: 400 });
    }

    // Business logic (call lib functions)
    const result = await someLibFunction(param);

    return NextResponse.json({ result });
  } catch (error) {
    console.error("Error description:", error);
    return NextResponse.json({ error: "הודעה בעברית" }, { status: 500 });
  }
}
```

## UI/UX Requirements

**Language**: Hebrew only, full RTL support
- `<html dir="rtl" lang="he">` in `layout.tsx`
- Tailwind RTL classes where needed

**Theme**: Light/Dark mode toggle
- Implemented via `theme-provider.tsx` (context)
- Toggle in `navbar.tsx`

**Design**: Clean, professional, "cockpit feel"
- Minimal animations (mobile optimization)
- Lucide React icons only
- Tailwind utility classes

## Security & Privacy

- Stateless API calls (no sessions)
- No prompt logging to external services
- No model training on user data
- Single-user MVP (no multi-tenancy)
- Supabase RLS disabled for simplicity
- Environment variables:
  - `NEXT_PUBLIC_SUPABASE_URL` - Public
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Public
  - `GEMINI_API_KEY` - Server-side only

## Environment Variables

Required in `.env.local` and Vercel:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
GEMINI_API_KEY=your-gemini-api-key
```

Copy from `.env.example` to get started.

## Deployment Checklist

**Before Deploy**:
- [ ] All dependencies are pure JS (check `package.json`)
- [ ] `npm install` succeeds in Termux
- [ ] `npm run build` completes without errors
- [ ] `npm run type-check` passes
- [ ] Environment variables set in Vercel
- [ ] Supabase schema deployed (`schema.sql`)
- [ ] RTL styles verified in Hebrew
- [ ] Test on mobile device

**Vercel Deploy**:
```bash
# Install Vercel CLI (if needed)
npm i -g vercel

# Login
vercel login

# Deploy to production
npx vercel --prod
```

## Troubleshooting

**Issue**: npm install fails with "node-gyp" error
**Solution**: A native dependency was added. Remove it from `package.json`. Check against allowed dependencies.

**Issue**: Prettier hook fails in Termux
**Solution**: Known issue in Termux hooks. Files are created successfully - ignore Prettier errors.

**Issue**: Supabase connection fails
**Solution**:
1. Verify `.env.local` has correct URL and key
2. Check schema was run in Supabase SQL Editor
3. Verify network permissions in Termux

**Issue**: Gemini API errors
**Solution**:
1. Verify API key is valid in `.env.local`
2. Check quota at [Google AI Studio](https://makersuite.google.com)
3. Free tier should be sufficient for MVP usage

**Issue**: Build fails with SWC errors
**Solution**: This is expected - `next.config.js` disables SWC for Termux. Should fall back to Babel automatically.

**Issue**: Vector search returns no results
**Solution**:
1. Embeddings are simple hashes for MVP (see `lib/rag.ts`)
2. Lower `match_threshold` to 0.3 or below
3. For production, implement real embeddings (Google text-embedding-004)

## Development Notes

**MVP Limitations** (acceptable for v1):
- Simple hash-based embeddings instead of real ML embeddings
- No real-time WebSocket updates
- Single-user only (no authentication)
- No file uploads (text-only)
- No email notifications

**Future Enhancements** (don't implement yet):
- Real embedding model (Google text-embedding-004)
- Multi-user with Supabase Auth
- File upload to Supabase Storage
- Email notifications via SendGrid/Resend
- Real-time collaboration via Supabase Realtime

## Project Philosophy

**Zero Maintenance**: No cron jobs, no daemons, no background processes
**Stateless**: Every request is independent
**Cacheable**: Aggressive caching to minimize API costs
**Termux-First**: If it doesn't run in Termux, it doesn't exist

## Important Path Aliases

TypeScript paths configured in `tsconfig.json`:

```typescript
import { supabase } from "@/lib/supabase";  // → lib/supabase.ts
import Navbar from "@/components/navbar";   // → components/navbar.tsx
```

The `@/*` alias maps to project root.
