# ProposalPro AI

ProposalPro AI helps teams create, manage, and share polished client proposals. The app combines a React and TypeScript workspace with optional Supabase services and an Express-compatible Node API.

## What it includes

- Proposal workspace with a dashboard, proposal editor, templates, client list, and settings
- AI-assisted proposal generation and section rewriting, with provider keys configured in workspace settings or environment variables
- Shareable client portal at `/p/:shareToken`, including proposal review and acceptance flows
- Supabase authentication, database migrations, and an Edge Function for proposal generation
- Local demo data for exploring the app without connecting a Supabase project

## Technology

React 19 · TypeScript · Vite · Tailwind CSS 4 · Supabase · Node.js

## Requirements

- Node.js 18 or newer
- npm
- (Optional) A Supabase project for hosted authentication and database features

## Run locally

```bash
npm install
npm run dev
```

Vite prints the local development URL when it starts. To run the backend API in a second terminal:

```bash
npm run server
```

The API listens on `http://127.0.0.1:8787`; Vite is configured to proxy `/api` requests to it. Run the backend API checks with:

```bash
npm run test:api
```

Create a production build with `npm run build`. The generated site is written to `dist/`.

## Optional Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Apply these migrations in order using the Supabase SQL Editor:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_realtime_and_portal_enhancements.sql`
   - `supabase/migrations/003_business_proposals_and_api_keys.sql`
3. Optionally run `supabase/seed.sql` to add starter templates.
4. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. AI provider keys can be configured in workspace settings; for hosted Edge Function use, store them as Supabase secrets.
5. Deploy the proposal generation function when needed:

   ```bash
   supabase functions deploy generate-proposal
   supabase secrets set GEMINI_API_KEY=your_gemini_api_key
   ```

Keep `.env` and service-role or provider secrets private. Never put privileged keys in browser-exposed `VITE_` variables.

## Project layout

```text
backend/                 Node API and API checks
src/                     React application
  components/             Shared interface components
  contexts/               Authentication state
  pages/                  Application pages
  services/               Proposal and AI services
supabase/
  functions/               Edge Functions
  migrations/              Database schema changes
  seed.sql                 Starter data
```

## Repository notes

- `npm run dev` starts the frontend; `npm run server` starts the API. There is no `npm start` script currently.
- Build output (`dist/`), installed packages (`node_modules/`), and local secrets (`.env`) are excluded by `.gitignore`.
