-- ProposalPro AI — Migration 003: Business Proposal ROI Metrics & Workspace API Keys

alter table public.proposals
  add column if not exists business_category text not null default 'B2B Commercial',
  add column if not exists roi_metrics jsonb not null default '[]'::jsonb;

alter table public.proposal_templates
  add column if not exists business_category text not null default 'B2B Commercial';

-- Workspace API Keys (hashed at rest, RLS isolated per workspace owner)
create table if not exists public.workspace_api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  key_prefix text not null,
  key_hash text unique not null,
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_workspace_api_keys_user_id on public.workspace_api_keys(user_id);
create index if not exists idx_workspace_api_keys_hash on public.workspace_api_keys(key_hash);

alter table public.workspace_api_keys enable row level security;

create policy "Users manage own API keys"
  on public.workspace_api_keys for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
