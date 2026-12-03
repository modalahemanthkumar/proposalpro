-- ProposalPro AI — Initial Supabase Schema, RLS Policies, Triggers & Secure Client-Portal RPCs

create extension if not exists "pgcrypto";

-- 1. Helper trigger function for updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. User Profiles (synced with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  company_name text not null default '',
  role_title text not null default 'Founder & Principal',
  brand_accent text not null default '#4F46E5',
  default_currency text not null default 'USD',
  default_terms text not null default '50% deposit upon acceptance, 50% upon final milestone delivery. Net 14 payment terms.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Auto-create profile on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, company_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'company_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Clients CRM table
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  company text not null default '',
  email text not null default '',
  industry text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_clients_user_id on public.clients(user_id);

create trigger trg_clients_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

alter table public.clients enable row level security;

create policy "Users manage own clients"
  on public.clients for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Proposals table
create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  share_token text unique not null default encode(gen_random_bytes(12), 'hex'),
  title text not null,
  client_name text not null,
  client_company text not null default '',
  client_email text not null default '',
  sender_name text not null default '',
  sender_company text not null default '',
  status text not null default 'draft' check (status in ('draft', 'sent', 'viewed', 'accepted', 'declined')),
  tone text not null default 'executive' check (tone in ('executive', 'consultative', 'bold', 'technical')),
  currency text not null default 'USD',
  total_amount numeric(12, 2) not null default 0,
  valid_until date,
  executive_summary text not null default '',
  problem_statement text not null default '',
  proposed_solution text not null default '',
  deliverables jsonb not null default '[]'::jsonb,
  timeline jsonb not null default '[]'::jsonb,
  pricing_items jsonb not null default '[]'::jsonb,
  terms text not null default '',
  brand_accent text not null default '#4F46E5',
  ai_prompt text not null default '',
  view_count integer not null default 0,
  last_viewed_at timestamptz,
  accepted_at timestamptz,
  accepted_by_name text,
  accepted_signature text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_proposals_user_id on public.proposals(user_id);
create index if not exists idx_proposals_share_token on public.proposals(share_token);
create index if not exists idx_proposals_status on public.proposals(status);

create trigger trg_proposals_updated_at
  before update on public.proposals
  for each row execute function public.set_updated_at();

alter table public.proposals enable row level security;

create policy "Users manage own proposals"
  on public.proposals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Proposal Templates table
create table if not exists public.proposal_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  is_public boolean not null default false,
  name text not null,
  category text not null,
  description text not null default '',
  tone text not null default 'executive',
  estimated_value numeric(12, 2) not null default 0,
  executive_summary text not null default '',
  problem_statement text not null default '',
  proposed_solution text not null default '',
  deliverables jsonb not null default '[]'::jsonb,
  timeline jsonb not null default '[]'::jsonb,
  pricing_items jsonb not null default '[]'::jsonb,
  terms text not null default '',
  created_at timestamptz not null default now()
);

alter table public.proposal_templates enable row level security;

create policy "Anyone can read public templates or own templates"
  on public.proposal_templates for select
  using (is_public = true or auth.uid() = user_id);

create policy "Users manage own templates"
  on public.proposal_templates for insert
  with check (auth.uid() = user_id and is_public = false);

create policy "Users update own templates"
  on public.proposal_templates for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users delete own templates"
  on public.proposal_templates for delete
  using (auth.uid() = user_id);

-- 6. Proposal Activity Log
create table if not exists public.proposal_activities (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  actor_type text not null check (actor_type in ('owner', 'client', 'ai')),
  event_type text not null check (event_type in ('created', 'ai_generated', 'sent', 'viewed', 'accepted', 'declined', 'updated')),
  message text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_proposal_activities_proposal_id on public.proposal_activities(proposal_id);

alter table public.proposal_activities enable row level security;

create policy "Users view activities for own proposals"
  on public.proposal_activities for select
  using (
    exists (
      select 1 from public.proposals p
      where p.id = proposal_id and p.user_id = auth.uid()
    )
  );

create policy "Users insert activities for own proposals"
  on public.proposal_activities for insert
  with check (
    exists (
      select 1 from public.proposals p
      where p.id = proposal_id and p.user_id = auth.uid()
    )
  );

-- 7. Secure Client Portal RPCs (token-gated, no broad anon table access)
create or replace function public.get_shared_proposal(p_share_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_proposal public.proposals%rowtype;
begin
  select * into v_proposal
  from public.proposals
  where share_token = p_share_token;

  if not found then
    return null;
  end if;

  update public.proposals
  set
    view_count = view_count + 1,
    last_viewed_at = now(),
    status = case when status = 'sent' then 'viewed' else status end
  where id = v_proposal.id
  returning * into v_proposal;

  insert into public.proposal_activities (proposal_id, actor_type, event_type, message)
  values (v_proposal.id, 'client', 'viewed', 'Client opened the shared proposal link.');

  return to_jsonb(v_proposal);
end;
$$;

grant execute on function public.get_shared_proposal(text) to anon, authenticated;

create or replace function public.respond_to_shared_proposal(
  p_share_token text,
  p_status text,
  p_signer_name text default null,
  p_signature text default null,
  p_pricing_items jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_proposal public.proposals%rowtype;
  v_total numeric(12, 2);
  v_items jsonb;
begin
  if p_status not in ('accepted', 'declined') then
    raise exception 'Invalid response status';
  end if;

  select * into v_proposal
  from public.proposals
  where share_token = p_share_token;

  if not found then
    raise exception 'Proposal not found';
  end if;

  v_items := coalesce(p_pricing_items, v_proposal.pricing_items);

  select coalesce(sum(
    case
      when coalesce((item ->> 'optional')::boolean, false) = false
        or coalesce((item ->> 'selected')::boolean, true) = true
      then coalesce((item ->> 'quantity')::numeric, 1) * coalesce((item ->> 'unit_price')::numeric, 0)
      else 0
    end
  ), 0)
  into v_total
  from jsonb_array_elements(v_items) as item;

  update public.proposals
  set
    status = p_status,
    pricing_items = v_items,
    total_amount = v_total,
    accepted_at = case when p_status = 'accepted' then now() else accepted_at end,
    accepted_by_name = coalesce(p_signer_name, accepted_by_name),
    accepted_signature = coalesce(p_signature, accepted_signature)
  where id = v_proposal.id
  returning * into v_proposal;

  insert into public.proposal_activities (proposal_id, actor_type, event_type, message)
  values (
    v_proposal.id,
    'client',
    p_status,
    case
      when p_status = 'accepted' then coalesce(p_signer_name, 'Client') || ' accepted and signed the proposal.'
      else coalesce(p_signer_name, 'Client') || ' declined the proposal.'
    end
  );

  return to_jsonb(v_proposal);
end;
$$;

grant execute on function public.respond_to_shared_proposal(text, text, text, text, jsonb) to anon, authenticated;
