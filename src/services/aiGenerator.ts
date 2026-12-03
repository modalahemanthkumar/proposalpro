import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type {
  GenerateProposalInput,
  PricingItem,
  ProposalTone,
  RoiMetric,
  TimelinePhase,
} from '../types/proposal'
import { getActiveAiConfig } from './apiKeyService'

export interface GeneratedProposalContent {
  executive_summary: string
  problem_statement: string
  proposed_solution: string
  deliverables: string[]
  roi_metrics: RoiMetric[]
  timeline: TimelinePhase[]
  pricing_items: PricingItem[]
  terms: string
  engine: 'supabase-edge-ai' | 'direct-api-key' | 'local-synthesizer'
}

const TONE_OPENERS: Record<ProposalTone, (company: string, sender: string, title: string) => string> = {
  executive: (company, sender, title) =>
    `${company} is positioned to capture significant commercial and operational leverage through ${title}. ${sender} proposes a milestone-governed engagement built to accelerate revenue impact, reduce operational overhead, and deliver measurable board-level ROI.`,
  consultative: (company, sender, title) =>
    `Thank you for sharing your strategic priorities around ${title}. After evaluating ${company}'s commercial goals, ${sender} designed this collaborative roadmap to resolve immediate bottlenecks and establish durable long-term growth.`,
  bold: (company, sender, title) =>
    `${company} deserves a decisive competitive advantage—not incremental patchwork. ${sender} will architect and execute ${title} with executive precision, engineered to expand margins and win enterprise buyers from day one.`,
  technical: (company, sender, title) =>
    `This business & implementation specification outlines the commercial scope, governance model, and delivery milestones for ${company}'s ${title}. ${sender} will deploy a clean, auditable operating framework built for reliability and measurable KPI gains.`,
}

function extractFocusKeywords(brief: string, category = ''): string[] {
  const lowered = `${brief} ${category}`.toLowerCase()
  const keywords: string[] = []
  if (lowered.includes('partner') || lowered.includes('channel') || lowered.includes('distribution')) {
    keywords.push('Joint go-to-market charter, co-selling playbook & revenue-share framework')
  }
  if (lowered.includes('consult') || lowered.includes('strategy') || lowered.includes('operations')) {
    keywords.push('Executive operating model audit & KPI governance scorecard')
  }
  if (lowered.includes('sales') || lowered.includes('revenue') || lowered.includes('growth') || lowered.includes('marketing')) {
    keywords.push('Pipeline acceleration strategy, ICP messaging & conversion funnel')
  }
  if (lowered.includes('ai') || lowered.includes('llm') || lowered.includes('automation')) {
    keywords.push('AI workflow automation & structured-output guardrails')
  }
  if (lowered.includes('supabase') || lowered.includes('database') || lowered.includes('backend') || lowered.includes('portal')) {
    keywords.push('Supabase Postgres architecture, Auth & client self-serve portal')
  }
  if (lowered.includes('retainer') || lowered.includes('advisory') || lowered.includes('commercial')) {
    keywords.push('Quarterly executive business reviews & SLA performance reporting')
  }
  return keywords
}

function parseJsonSafe(rawText: string) {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
  return JSON.parse(cleaned)
}

export function synthesizeLocalProposal(input: GenerateProposalInput): GeneratedProposalContent {
  const company = input.clientCompany.trim() || input.clientName.trim() || 'Your Organization'
  const sender = input.senderCompany.trim() || 'Our Firm'
  const category = input.businessCategory || 'B2B Commercial'
  const budget = Math.max(2500, Number(input.budgetHint) || 24000)
  const weeks = Math.max(2, Number(input.timelineWeeks) || 6)
  const keywords = extractFocusKeywords(input.brief + ' ' + input.projectTitle, category)

  const phase1Weeks = 1
  const phase2Weeks = Math.max(1, Math.round(weeks * 0.4))
  const phase3Weeks = Math.max(1, weeks - phase1Weeks - phase2Weeks)

  const discoveryFee = Math.round((budget * 0.2) / 100) * 100
  const strategyFee = Math.round((budget * 0.3) / 100) * 100
  const executionFee = Math.max(500, budget - discoveryFee - strategyFee)
  const retainerFee = Math.round((budget * 0.18) / 100) * 100

  const deliverables = [
    ...keywords,
    'Executive stakeholder alignment workshops & monthly KPI dashboard',
    'Final commercial handoff, enablement playbooks & governance runbook',
  ].slice(0, 5)

  if (deliverables.length < 4) {
    deliverables.unshift(
      'Commercial discovery audit, baseline metrics & opportunity blueprint',
      'Core operating framework & stakeholder implementation plan',
      'Full rollout execution, enablement & ROI verification review'
    )
  }

  const briefSnippet = input.brief.trim()
    ? ` Specifically addressing your objective: "${input.brief.trim().slice(0, 180)}${input.brief.trim().length > 180 ? '...' : ''}"`
    : ''

  return {
    executive_summary: `${TONE_OPENERS[input.tone](company, sender, input.projectTitle)}${briefSnippet}`,
    problem_statement: `${company} currently faces fragmented commercial workflows, manual coordination overhead, and inconsistent execution visibility around ${input.projectTitle}. Left unaddressed, these bottlenecks compress operating margins and delay strategic growth targets.`,
    proposed_solution: `${sender} will execute ${input.projectTitle} across a structured ${weeks}-week ${category} engagement. By pairing executive alignment with disciplined milestone delivery, ${input.clientName || 'your leadership team'} gains predictable outcomes, clear accountability, and rapid ROI.`,
    deliverables,
    roi_metrics: [
      {
        label: 'Projected 12-Month ROI',
        value: '3.4x',
        detail: 'Net value from revenue expansion & cost efficiency',
      },
      {
        label: 'Target Payback Period',
        value: `${Math.max(2, Math.round(weeks * 0.8))} Months`,
        detail: 'Based on phased milestone rollout',
      },
      {
        label: 'Operational Time Saved',
        value: '18+ hrs/wk',
        detail: 'Eliminated manual handoffs across teams',
      },
    ],
    timeline: [
      {
        phase: 'Phase 1',
        duration: 'Week 1',
        milestone: 'Commercial Discovery & Baseline Audit',
        description: `Executive kickoff with ${input.clientName || company}, KPI baseline alignment, and governance charter sign-off.`,
      },
      {
        phase: 'Phase 2',
        duration: phase2Weeks > 1 ? `Weeks 2–${1 + phase2Weeks}` : 'Week 2',
        milestone: 'Strategy Blueprint & Pilot Rollout',
        description: 'Deliver core commercial architecture, stakeholder workshops, and initial pilot validation.',
      },
      {
        phase: 'Phase 3',
        duration:
          phase3Weeks > 1 ? `Weeks ${2 + phase2Weeks}–${weeks}` : `Week ${weeks}`,
        milestone: 'Full Deployment & ROI Handover',
        description: 'Organization-wide execution, team enablement, and 90-day KPI tracking setup.',
      },
    ],
    pricing_items: [
      {
        id: 'ai-item-1',
        name: 'Commercial Discovery & Strategic Blueprint',
        description: 'Executive interviews, baseline audit, and KPI success charter',
        quantity: 1,
        unit_price: discoveryFee,
        optional: false,
        selected: true,
      },
      {
        id: 'ai-item-2',
        name: 'Operating Model & Solution Architecture',
        description: 'Core workflow design, commercial playbooks, and stakeholder alignment',
        quantity: 1,
        unit_price: strategyFee,
        optional: false,
        selected: true,
      },
      {
        id: 'ai-item-3',
        name: `${input.projectTitle} — Implementation & Launch`,
        description: 'End-to-end execution, rollout governance, and team enablement',
        quantity: 1,
        unit_price: executionFee,
        optional: false,
        selected: true,
      },
      {
        id: 'ai-item-4',
        name: 'Quarterly Executive Advisory & Optimization Retainer',
        description: 'Ongoing KPI reviews, commercial tuning, and priority leadership support',
        quantity: 1,
        unit_price: retainerFee,
        optional: true,
        selected: false,
      },
    ],
    terms: `40% mobilization deposit upon acceptance, 30% at Phase 2 milestone sign-off, 30% upon final delivery. Net 14 payment terms. Proposal valid for 30 days. All bespoke deliverables and intellectual property transfer 100% to ${company} upon final settlement.`,
    engine: 'local-synthesizer',
  }
}

async function callDirectAiProvider(
  promptText: string
): Promise<{ json: Record<string, unknown>; engine: 'direct-api-key' } | null> {
  const cfg = getActiveAiConfig()
  if (!cfg.apiKey) return null

  if (cfg.provider === 'gemini') {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cfg.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.7,
          },
        }),
      }
    )
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}))
      throw new Error(err?.error?.message || `Gemini API failed (HTTP ${resp.status})`)
    }
    const data = await resp.json()
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
    if (text) return { json: parseJsonSafe(text), engine: 'direct-api-key' }
  } else {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: promptText }],
      }),
    })
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}))
      throw new Error(err?.error?.message || `OpenAI API failed (HTTP ${resp.status})`)
    }
    const data = await resp.json()
    const text = data?.choices?.[0]?.message?.content
    if (text) return { json: parseJsonSafe(text), engine: 'direct-api-key' }
  }
  return null
}

export async function generateProposalWithAI(
  input: GenerateProposalInput,
  onProgress?: (stage: string) => void
): Promise<GeneratedProposalContent> {
  onProgress?.('Analyzing business brief & commercial objectives...')

  if (isSupabaseConfigured && supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      if (sessionData.session) {
        onProgress?.('Calling Supabase Edge AI strategist...')
        const { data, error } = await supabase.functions.invoke('generate-proposal', {
          body: { mode: 'full', ...input },
        })

        if (!error && data?.proposal) {
          onProgress?.('Formatting ROI metrics, roadmap & commercial pricing...')
          return {
            ...data.proposal,
            engine: 'supabase-edge-ai',
          }
        }
      }
    } catch {
      // Fallback to direct API key or local synthesis
    }
  }

  const aiConfig = getActiveAiConfig()
  if (aiConfig.apiKey) {
    try {
      onProgress?.(
        `Synthesizing business proposal via ${aiConfig.provider === 'gemini' ? 'Gemini 2.5 Flash' : 'OpenAI GPT-4o-mini'} API key...`
      )
      const promptText = `You are ProposalPro AI, an elite B2B business proposal strategist.
Return strictly valid JSON with keys:
- executive_summary (string, 2-3 persuasive executive sentences)
- problem_statement (string, 2-3 crisp sentences diagnosing the client's business challenge)
- proposed_solution (string, 2-4 sentences outlining the commercial strategy and measurable impact)
- deliverables (array of 4-6 concise business deliverables)
- roi_metrics (array of 3 objects: { label, value, detail } quantifying ROI, payback period, and operational gain)
- timeline (array of 3-4 objects: { phase, duration, milestone, description })
- pricing_items (array of 3-4 objects: { id, name, description, quantity, unit_price, optional, selected }) matching roughly ${input.budgetHint} ${input.currency} total for required items plus 1 optional add-on
- terms (string, clear commercial payment & IP terms)
Category: ${input.businessCategory || 'B2B Commercial'}. Tone: ${input.tone}. Client: ${input.clientName} (${input.clientCompany}). Sender: ${input.senderCompany}. Timeline target: ${input.timelineWeeks} weeks.
Proposal Title: ${input.projectTitle}
Business Brief:
${input.brief}`

      const direct = await callDirectAiProvider(promptText)
      if (direct?.json) {
        const j = direct.json as unknown as Omit<GeneratedProposalContent, 'engine'>
        return {
          ...j,
          engine: 'direct-api-key',
        }
      }
    } catch (err) {
      onProgress?.(
        err instanceof Error ? `${err.message} — using local business synthesizer...` : 'Using local business synthesizer...'
      )
    }
  }

  await new Promise((r) => setTimeout(r, 380))
  onProgress?.('Structuring executive summary & business ROI metrics...')
  await new Promise((r) => setTimeout(r, 380))
  onProgress?.('Calibrating milestone roadmap & commercial pricing...')
  await new Promise((r) => setTimeout(r, 300))

  return synthesizeLocalProposal(input)
}

export async function rewriteProposalSectionWithAI(params: {
  sectionKey: 'executive_summary' | 'problem_statement' | 'proposed_solution' | 'terms'
  projectTitle: string
  businessCategory?: string
  clientName: string
  clientCompany: string
  senderCompany: string
  tone: ProposalTone
  brief: string
  currentText: string
}): Promise<{ text: string; engine: 'supabase-edge-ai' | 'direct-api-key' | 'local-synthesizer' }> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      if (sessionData.session) {
        const { data, error } = await supabase.functions.invoke('generate-proposal', {
          body: { mode: 'rewrite_section', ...params },
        })
        if (!error && data?.text) {
          return { text: data.text as string, engine: 'supabase-edge-ai' }
        }
      }
    } catch {
      // fall through
    }
  }

  const aiConfig = getActiveAiConfig()
  if (aiConfig.apiKey) {
    try {
      const direct = await callDirectAiProvider(
        `Rewrite and elevate the "${params.sectionKey}" section for the business proposal "${params.projectTitle}" (${params.businessCategory || 'B2B Commercial'}) prepared for ${params.clientName} (${params.clientCompany}) by ${params.senderCompany}. Tone: ${params.tone}. Context: ${params.brief}. Current draft: ${params.currentText}. Return strictly valid JSON: { "text": "<improved crisp executive prose>" }`
      )
      if (direct?.json && typeof direct.json.text === 'string') {
        return { text: direct.json.text, engine: 'direct-api-key' }
      }
    } catch {
      // fall back
    }
  }

  await new Promise((r) => setTimeout(r, 420))
  const company = params.clientCompany || params.clientName || 'your organization'
  const sender = params.senderCompany || 'our firm'
  const opener = TONE_OPENERS[params.tone](company, sender, params.projectTitle)

  if (params.sectionKey === 'executive_summary') {
    return { text: opener, engine: 'local-synthesizer' }
  }
  if (params.sectionKey === 'problem_statement') {
    return {
      text: `${company} is losing commercial momentum to fragmented processes, manual handoffs, and disconnected stakeholder reporting around ${params.projectTitle}. Resolving these bottlenecks protects margins and accelerates measurable growth.`,
      engine: 'local-synthesizer',
    }
  }
  if (params.sectionKey === 'proposed_solution') {
    return {
      text: `${sender} will execute ${params.projectTitle} using a milestone-governed commercial framework—combining executive strategy, resilient operational execution, and transparent KPI reporting so ${company} captures ROI rapidly.`,
      engine: 'local-synthesizer',
    }
  }
  return {
    text: `40% deposit upon acceptance, 30% upon Phase 2 milestone sign-off, and 30% upon final delivery. Net 14 payment terms. All custom deliverables and intellectual property transfer 100% to ${company} upon final settlement.`,
    engine: 'local-synthesizer',
  }
}
