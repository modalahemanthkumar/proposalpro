-- ProposalPro AI — Migration 002: Client Portal Notes, Drawn Signatures & Realtime

alter table public.proposals
  add column if not exists client_note text not null default '',
  add column if not exists signature_image text;

-- Enable Supabase Realtime for live pipeline & telemetry updates
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'proposals'
    ) then
      alter publication supabase_realtime add table public.proposals;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'proposal_activities'
    ) then
      alter publication supabase_realtime add table public.proposal_activities;
    end if;
  end if;
end $$;

-- Upgrade Client Portal response RPC to support drawn signatures & client feedback notes
create or replace function public.respond_to_shared_proposal(
  p_share_token text,
  p_status text,
  p_signer_name text default null,
  p_signature text default null,
  p_pricing_items jsonb default null,
  p_client_note text default null,
  p_signature_image text default null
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
    accepted_signature = coalesce(p_signature, accepted_signature),
    signature_image = coalesce(p_signature_image, signature_image),
    client_note = coalesce(p_client_note, client_note)
  where id = v_proposal.id
  returning * into v_proposal;

  insert into public.proposal_activities (proposal_id, actor_type, event_type, message, metadata)
  values (
    v_proposal.id,
    'client',
    p_status,
    case
      when p_status = 'accepted' then coalesce(p_signer_name, 'Client') || ' accepted and signed the proposal.'
      else coalesce(p_signer_name, 'Client') || ' declined the proposal.'
    end,
    jsonb_build_object(
      'note', coalesce(p_client_note, ''),
      'total_amount', v_total
    )
  );

  return to_jsonb(v_proposal);
end;
$$;

grant execute on function public.respond_to_shared_proposal(text, text, text, text, jsonb, text, text) to anon, authenticated;
