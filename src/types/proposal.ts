export type ProposalStatus = 'draft' | 'sent' | 'viewed' | 'accepted' | 'declined'

export type ProposalTone = 'executive' | 'consultative' | 'bold' | 'technical'

export interface TimelinePhase {
  phase: string
  duration: string
  milestone: string
  description: string
}

export interface PricingItem {
  id: string
  name: string
  description: string
  quantity: number
  unit_price: number
  optional: boolean
  selected: boolean
}

export interface RoiMetric {
  label: string
  value: string
  detail: string
}

export interface Proposal {
  id: string
  user_id: string
  client_id?: string | null
  share_token: string
  title: string
  business_category?: string
  client_name: string
  client_company: string
  client_email: string
  sender_name: string
  sender_company: string
  status: ProposalStatus
  tone: ProposalTone
  currency: string
  total_amount: number
  valid_until: string
  executive_summary: string
  problem_statement: string
  proposed_solution: string
  deliverables: string[]
  roi_metrics?: RoiMetric[]
  timeline: TimelinePhase[]
  pricing_items: PricingItem[]
  terms: string
  brand_accent: string
  ai_prompt: string
  view_count: number
  last_viewed_at?: string | null
  accepted_at?: string | null
  accepted_by_name?: string | null
  accepted_signature?: string | null
  signature_image?: string | null
  client_note?: string | null
  created_at: string
  updated_at: string
}

export interface ProposalTemplate {
  id: string
  user_id?: string | null
  is_public: boolean
  name: string
  category: string
  business_category?: string
  description: string
  tone: ProposalTone
  estimated_value: number
  executive_summary: string
  problem_statement: string
  proposed_solution: string
  deliverables: string[]
  roi_metrics?: RoiMetric[]
  timeline: TimelinePhase[]
  pricing_items: PricingItem[]
  terms: string
}

export interface Client {
  id: string
  user_id: string
  name: string
  company: string
  email: string
  industry: string
  notes: string
  created_at: string
  updated_at: string
}

export interface ProposalActivity {
  id: string
  proposal_id: string
  actor_type: 'owner' | 'client' | 'ai'
  event_type: 'created' | 'ai_generated' | 'sent' | 'viewed' | 'accepted' | 'declined' | 'updated'
  message: string
  created_at: string
}

export interface UserProfile {
  id: string
  email: string
  full_name: string
  company_name: string
  role_title: string
  brand_accent: string
  default_currency: string
  default_terms: string
}

export interface GenerateProposalInput {
  projectTitle: string
  businessCategory?: string
  clientName: string
  clientCompany: string
  senderCompany: string
  brief: string
  tone: ProposalTone
  currency: string
  budgetHint: number
  timelineWeeks: number
}

export type AiProvider = 'gemini' | 'openai'

export interface AiProviderConfig {
  provider: AiProvider
  apiKey: string
  source?: 'env' | 'browser' | 'none'
}

export interface WorkspaceApiKey {
  id: string
  user_id: string
  name: string
  key_prefix: string
  last_used_at?: string | null
  revoked_at?: string | null
  created_at: string
}
