# ProposalPro AI

An editorial, high-craft AI Proposal SaaS platform built with **React**, **TypeScript**, **Tailwind CSS v4**, and a complete **Supabase** backend (Postgres + Row Level Security + Auth + Realtime + Token-Gated Client Portal RPCs + Deno Edge Function for AI generation).

## Features
- **Marketing Landing Page & Live AI Brief Sandbox** (`/`)
- **Split-Screen Auth & Magic Link Sign-In** (`/auth`) with optional browser-based Supabase connector
- **AI Proposal Synthesizer & Studio** (`/app/new` & `/app/proposals/:id`): Generates tailored executive summaries, problem statements, proposed solutions, deliverables, milestone timelines, and itemized pricing tiers from a brief, plus inline **"Polish with AI"** section rewriting, custom brand accents, Markdown export, and Print/PDF support.
- **Public Client Portal & Draw/Type E-Signature** (`/p/:shareToken`): Token-gated view where clients can toggle optional line items, leave notes/PO references, download PDFs, and draw or type their electronic acceptance signature.
- **Realtime Pipeline Dashboard, Templates Library, Clients CRM & Workspace Settings**.
- **Seamless Local Demo Mode**: Works immediately out of the box even before Supabase keys are added.

## Connecting Your Live Supabase Backend & API Keys

1. **Create a Supabase Project** at [supabase.com](https://supabase.com).
2. **Apply Database Schema & Seed Templates** in the Supabase SQL Editor (in order):
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_realtime_and_portal_enhancements.sql`
   - `supabase/migrations/003_business_proposals_and_api_keys.sql`
   - Optionally `supabase/seed.sql` to populate starter business proposal templates.
3. **Configure Frontend Environment & AI API Keys**:
   - Either copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (and optional `VITE_GEMINI_API_KEY` / `VITE_OPENAI_API_KEY`), **or** enter your Supabase and Gemini/OpenAI API keys directly in `/app/settings`.
4. **Deploy the AI Edge Function** (supports both Supabase JWT and Workspace `x-api-key` auth):
   ```bash
   supabase functions deploy generate-proposal
   supabase secrets set GEMINI_API_KEY=your_gemini_api_key
   ```
5. **Run Locally (Frontend + Backend + API Tests)**:
   ```bash
   npm install
   npm run server     # Starts backend API on http://127.0.0.1:8787
   npm run dev        # Starts Vite frontend (proxies /api to backend)
   npm run test:api   # Runs automated backend API test suite
   ```
