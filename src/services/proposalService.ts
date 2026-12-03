import {
  DEFAULT_PROFILE,
  DEMO_USER_ID,
  STARTER_ACTIVITIES,
  STARTER_CLIENTS,
  STARTER_PROPOSALS,
  STARTER_TEMPLATES,
} from '../data/mockSeed'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type {
  Client,
  PricingItem,
  Proposal,
  ProposalActivity,
  ProposalTemplate,
  UserProfile,
} from '../types/proposal'
import { calculateProposalTotal } from '../utils/format'

const STORAGE_KEYS = {
  proposals: 'proposalpro_demo_proposals_v1',
  clients: 'proposalpro_demo_clients_v1',
  activities: 'proposalpro_demo_activities_v1',
  profile: 'proposalpro_demo_profile_v1',
  templates: 'proposalpro_demo_templates_v1',
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback))
      return fallback
    }
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore storage quota errors
  }
}

function randomToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let out = ''
  for (let i = 0; i < 12; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

function sanitizeProposalPatch(patch: Partial<Proposal>): Record<string, unknown> {
  const {
    id: _id,
    user_id: _uid,
    share_token: _token,
    created_at: _cat,
    updated_at: _uat,
    ...rest
  } = patch
  return {
    ...rest,
    ...(rest.valid_until !== undefined ? { valid_until: rest.valid_until || null } : {}),
    ...(rest.client_id !== undefined ? { client_id: rest.client_id || null } : {}),
  }
}

export const proposalService = {
  async getProfile(userId: string): Promise<UserProfile> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()
      if (!error && data) return data as UserProfile
    }
    return readLocal<UserProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE)
  },

  async updateProfile(userId: string, patch: Partial<UserProfile>): Promise<UserProfile> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { id: _id, ...safePatch } = patch
      const { data, error } = await supabase
        .from('profiles')
        .update(safePatch)
        .eq('id', userId)
        .select('*')
        .single()
      if (error) throw error
      return data as UserProfile
    }
    const current = readLocal<UserProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE)
    const updated = { ...current, ...patch }
    writeLocal(STORAGE_KEYS.profile, updated)
    return updated
  },

  async listProposals(userId: string): Promise<Proposal[]> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { data, error } = await supabase
        .from('proposals')
        .select('*')
        .order('updated_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as Proposal[]
    }
    return readLocal<Proposal[]>(STORAGE_KEYS.proposals, STARTER_PROPOSALS).sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    )
  },

  async getProposal(userId: string, proposalId: string): Promise<Proposal | null> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { data, error } = await supabase
        .from('proposals')
        .select('*')
        .eq('id', proposalId)
        .single()
      if (error) return null
      return data as Proposal
    }
    const list = readLocal<Proposal[]>(STORAGE_KEYS.proposals, STARTER_PROPOSALS)
    return list.find((p) => p.id === proposalId) ?? null
  },

  async createProposal(
    userId: string,
    payload: Omit<
      Proposal,
      'id' | 'user_id' | 'share_token' | 'view_count' | 'created_at' | 'updated_at'
    >
  ): Promise<Proposal> {
    const total = calculateProposalTotal(payload.pricing_items)
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const cleanPayload = sanitizeProposalPatch(payload)
      const { data, error } = await supabase
        .from('proposals')
        .insert({
          ...cleanPayload,
          user_id: userId,
          total_amount: total,
        })
        .select('*')
        .single()
      if (error) throw error
      const created = data as Proposal
      await supabase.from('proposal_activities').insert({
        proposal_id: created.id,
        actor_type: payload.ai_prompt ? 'ai' : 'owner',
        event_type: payload.ai_prompt ? 'ai_generated' : 'created',
        message: payload.ai_prompt
          ? `AI synthesized "${created.title}" for ${created.client_company || created.client_name}.`
          : `Created proposal "${created.title}".`,
      })
      return created
    }

    const now = new Date().toISOString()
    const created: Proposal = {
      ...payload,
      id: `prop-${Date.now()}`,
      user_id: userId,
      share_token: randomToken(),
      total_amount: total,
      view_count: 0,
      created_at: now,
      updated_at: now,
    }
    const list = readLocal<Proposal[]>(STORAGE_KEYS.proposals, STARTER_PROPOSALS)
    writeLocal(STORAGE_KEYS.proposals, [created, ...list])

    const activities = readLocal<ProposalActivity[]>(STORAGE_KEYS.activities, STARTER_ACTIVITIES)
    writeLocal(STORAGE_KEYS.activities, [
      {
        id: `act-${Date.now()}`,
        proposal_id: created.id,
        actor_type: payload.ai_prompt ? 'ai' : 'owner',
        event_type: payload.ai_prompt ? 'ai_generated' : 'created',
        message: `Drafted "${created.title}" for ${created.client_company || created.client_name}.`,
        created_at: now,
      },
      ...activities,
    ])
    return created
  },

  async duplicateProposal(userId: string, source: Proposal): Promise<Proposal> {
    return this.createProposal(userId, {
      client_id: source.client_id ?? null,
      title: `${source.title} (Copy)`,
      business_category: source.business_category,
      client_name: source.client_name,
      client_company: source.client_company,
      client_email: source.client_email,
      sender_name: source.sender_name,
      sender_company: source.sender_company,
      status: 'draft',
      tone: source.tone,
      currency: source.currency,
      total_amount: calculateProposalTotal(source.pricing_items),
      valid_until: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString().slice(0, 10),
      executive_summary: source.executive_summary,
      problem_statement: source.problem_statement,
      proposed_solution: source.proposed_solution,
      deliverables: [...source.deliverables],
      roi_metrics: source.roi_metrics ? source.roi_metrics.map((m) => ({ ...m })) : [],
      timeline: source.timeline.map((t) => ({ ...t })),
      pricing_items: source.pricing_items.map((p) => ({ ...p })),
      terms: source.terms,
      brand_accent: source.brand_accent,
      ai_prompt: source.ai_prompt,
    })
  },

  async updateProposal(
    userId: string,
    proposalId: string,
    patch: Partial<Proposal>,
    activityNote?: string
  ): Promise<Proposal> {
    const computedTotal = patch.pricing_items
      ? calculateProposalTotal(patch.pricing_items)
      : patch.total_amount

    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const cleanPatch = sanitizeProposalPatch(patch)
      const { data, error } = await supabase
        .from('proposals')
        .update({
          ...cleanPatch,
          ...(computedTotal !== undefined ? { total_amount: computedTotal } : {}),
        })
        .eq('id', proposalId)
        .select('*')
        .single()
      if (error) throw error
      if (activityNote) {
        await supabase.from('proposal_activities').insert({
          proposal_id: proposalId,
          actor_type: 'owner',
          event_type: patch.status === 'sent' ? 'sent' : 'updated',
          message: activityNote,
        })
      }
      return data as Proposal
    }

    const now = new Date().toISOString()
    const list = readLocal<Proposal[]>(STORAGE_KEYS.proposals, STARTER_PROPOSALS)
    let updatedItem: Proposal | null = null
    const nextList = list.map((p) => {
      if (p.id !== proposalId) return p
      updatedItem = {
        ...p,
        ...patch,
        ...(computedTotal !== undefined ? { total_amount: computedTotal } : {}),
        updated_at: now,
      }
      return updatedItem
    })
    if (!updatedItem) throw new Error('Proposal not found')
    writeLocal(STORAGE_KEYS.proposals, nextList)

    if (activityNote) {
      const activities = readLocal<ProposalActivity[]>(STORAGE_KEYS.activities, STARTER_ACTIVITIES)
      writeLocal(STORAGE_KEYS.activities, [
        {
          id: `act-${Date.now()}`,
          proposal_id: proposalId,
          actor_type: 'owner',
          event_type: patch.status === 'sent' ? 'sent' : 'updated',
          message: activityNote,
          created_at: now,
        },
        ...activities,
      ])
    }
    return updatedItem
  },

  async deleteProposal(userId: string, proposalId: string): Promise<void> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { error } = await supabase.from('proposals').delete().eq('id', proposalId)
      if (error) throw error
      return
    }
    const list = readLocal<Proposal[]>(STORAGE_KEYS.proposals, STARTER_PROPOSALS)
    writeLocal(
      STORAGE_KEYS.proposals,
      list.filter((p) => p.id !== proposalId)
    )
  },

  async listActivities(userId: string, proposalId?: string): Promise<ProposalActivity[]> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      let query = supabase
        .from('proposal_activities')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30)
      if (proposalId) query = query.eq('proposal_id', proposalId)
      const { data, error } = await query
      if (error) return []
      return (data ?? []) as ProposalActivity[]
    }
    const all = readLocal<ProposalActivity[]>(STORAGE_KEYS.activities, STARTER_ACTIVITIES)
    return (proposalId ? all.filter((a) => a.proposal_id === proposalId) : all).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
  },

  async listTemplates(userId: string): Promise<ProposalTemplate[]> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { data, error } = await supabase
        .from('proposal_templates')
        .select('*')
        .order('created_at', { ascending: false })
      if (!error && data && data.length > 0) {
        return data as ProposalTemplate[]
      }
    }
    return readLocal<ProposalTemplate[]>(STORAGE_KEYS.templates, STARTER_TEMPLATES)
  },

  async getTemplate(userId: string, templateId: string): Promise<ProposalTemplate | null> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { data, error } = await supabase
        .from('proposal_templates')
        .select('*')
        .eq('id', templateId)
        .single()
      if (!error && data) return data as ProposalTemplate
    }
    const local = readLocal<ProposalTemplate[]>(STORAGE_KEYS.templates, STARTER_TEMPLATES)
    return (
      local.find((t) => t.id === templateId) ??
      STARTER_TEMPLATES.find((t) => t.id === templateId) ??
      null
    )
  },

  async createTemplate(
    userId: string,
    payload: Omit<ProposalTemplate, 'id' | 'user_id' | 'is_public'>
  ): Promise<ProposalTemplate> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { data, error } = await supabase
        .from('proposal_templates')
        .insert({
          ...payload,
          user_id: userId,
          is_public: false,
        })
        .select('*')
        .single()
      if (error) throw error
      return data as ProposalTemplate
    }

    const created: ProposalTemplate = {
      ...payload,
      id: `tpl-${Date.now()}`,
      user_id: userId,
      is_public: false,
    }
    const list = readLocal<ProposalTemplate[]>(STORAGE_KEYS.templates, STARTER_TEMPLATES)
    writeLocal(STORAGE_KEYS.templates, [created, ...list])
    return created
  },

  async deleteTemplate(userId: string, templateId: string): Promise<void> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { error } = await supabase
        .from('proposal_templates')
        .delete()
        .eq('id', templateId)
        .eq('user_id', userId)
      if (error) throw error
      return
    }
    const list = readLocal<ProposalTemplate[]>(STORAGE_KEYS.templates, STARTER_TEMPLATES)
    writeLocal(
      STORAGE_KEYS.templates,
      list.filter((t) => t.id !== templateId)
    )
  },

  async listClients(userId: string): Promise<Client[]> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .order('updated_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as Client[]
    }
    return readLocal<Client[]>(STORAGE_KEYS.clients, STARTER_CLIENTS)
  },

  async createClient(
    userId: string,
    payload: Omit<Client, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ): Promise<Client> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { data, error } = await supabase
        .from('clients')
        .insert({ ...payload, user_id: userId })
        .select('*')
        .single()
      if (error) throw error
      return data as Client
    }
    const now = new Date().toISOString()
    const created: Client = {
      ...payload,
      id: `cli-${Date.now()}`,
      user_id: userId,
      created_at: now,
      updated_at: now,
    }
    const list = readLocal<Client[]>(STORAGE_KEYS.clients, STARTER_CLIENTS)
    writeLocal(STORAGE_KEYS.clients, [created, ...list])
    return created
  },

  async updateClient(
    userId: string,
    clientId: string,
    patch: Partial<Omit<Client, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
  ): Promise<Client> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { data, error } = await supabase
        .from('clients')
        .update(patch)
        .eq('id', clientId)
        .select('*')
        .single()
      if (error) throw error
      return data as Client
    }
    const now = new Date().toISOString()
    const list = readLocal<Client[]>(STORAGE_KEYS.clients, STARTER_CLIENTS)
    let updated: Client | null = null
    const next = list.map((c) => {
      if (c.id !== clientId) return c
      updated = { ...c, ...patch, updated_at: now }
      return updated
    })
    if (!updated) throw new Error('Client not found')
    writeLocal(STORAGE_KEYS.clients, next)
    return updated
  },

  async deleteClient(userId: string, clientId: string): Promise<void> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { error } = await supabase.from('clients').delete().eq('id', clientId)
      if (error) throw error
      return
    }
    const list = readLocal<Client[]>(STORAGE_KEYS.clients, STARTER_CLIENTS)
    writeLocal(
      STORAGE_KEYS.clients,
      list.filter((c) => c.id !== clientId)
    )
  },

  // Public Client Portal RPCs
  async getSharedProposal(shareToken: string): Promise<Proposal | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('get_shared_proposal', {
        p_share_token: shareToken,
      })
      if (!error && data) return data as Proposal
    }
    const list = readLocal<Proposal[]>(STORAGE_KEYS.proposals, STARTER_PROPOSALS)
    const found = list.find((p) => p.share_token === shareToken)
    if (!found) return null
    const now = new Date().toISOString()
    const updated: Proposal = {
      ...found,
      view_count: found.view_count + 1,
      last_viewed_at: now,
      status: found.status === 'sent' ? 'viewed' : found.status,
    }
    writeLocal(
      STORAGE_KEYS.proposals,
      list.map((p) => (p.share_token === shareToken ? updated : p))
    )
    return updated
  },

  async respondToSharedProposal(
    shareToken: string,
    status: 'accepted' | 'declined',
    signerName: string,
    signature: string,
    pricingItems: PricingItem[],
    clientNote = '',
    signatureImage: string | null = null
  ): Promise<Proposal> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('respond_to_shared_proposal', {
        p_share_token: shareToken,
        p_status: status,
        p_signer_name: signerName,
        p_signature: signature,
        p_pricing_items: pricingItems,
        p_client_note: clientNote || null,
        p_signature_image: signatureImage || null,
      })
      if (!error && data) return data as Proposal

      // Fallback to 5-arg signature if migration 002 has not been applied yet
      const fallbackResp = await supabase.rpc('respond_to_shared_proposal', {
        p_share_token: shareToken,
        p_status: status,
        p_signer_name: signerName,
        p_signature: signature,
        p_pricing_items: pricingItems,
      })
      if (!fallbackResp.error && fallbackResp.data) return fallbackResp.data as Proposal
    }

    const list = readLocal<Proposal[]>(STORAGE_KEYS.proposals, STARTER_PROPOSALS)
    const found = list.find((p) => p.share_token === shareToken)
    if (!found) throw new Error('Shared proposal not found')

    const now = new Date().toISOString()
    const total = calculateProposalTotal(pricingItems)
    const updated: Proposal = {
      ...found,
      status,
      pricing_items: pricingItems,
      total_amount: total,
      accepted_at: status === 'accepted' ? now : found.accepted_at,
      accepted_by_name: signerName,
      accepted_signature: signature,
      signature_image: signatureImage,
      client_note: clientNote,
      updated_at: now,
    }
    writeLocal(
      STORAGE_KEYS.proposals,
      list.map((p) => (p.share_token === shareToken ? updated : p))
    )

    const activities = readLocal<ProposalActivity[]>(STORAGE_KEYS.activities, STARTER_ACTIVITIES)
    writeLocal(STORAGE_KEYS.activities, [
      {
        id: `act-${Date.now()}`,
        proposal_id: found.id,
        actor_type: 'client',
        event_type: status,
        message:
          status === 'accepted'
            ? `${signerName} accepted and signed the proposal.`
            : `${signerName} declined the proposal.${clientNote ? ` Note: "${clientNote}"` : ''}`,
        created_at: now,
      },
      ...activities,
    ])
    return updated
  },

  subscribeToWorkspaceUpdates(userId: string, onChange: () => void): () => void {
    if (!isSupabaseConfigured || !supabase || userId === DEMO_USER_ID) {
      return () => {}
    }

    const channel = supabase
      .channel(`workspace-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'proposals', filter: `user_id=eq.${userId}` },
        () => onChange()
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'proposal_activities' },
        () => onChange()
      )
      .subscribe()

    return () => {
      supabase?.removeChannel(channel)
    }
  },
}
