import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  ExternalLink,
  Plus,
  Printer,
  Save,
  Send,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { ProposalDocumentView } from '../components/ProposalDocumentView'
import { useAuth } from '../contexts/AuthContext'
import { generateProposalWithAI, rewriteProposalSectionWithAI } from '../services/aiGenerator'
import { getActiveAiConfig } from '../services/apiKeyService'
import { proposalService } from '../services/proposalService'
import type {
  Client,
  PricingItem,
  Proposal,
  ProposalStatus,
  ProposalTone,
  RoiMetric,
  TimelinePhase,
} from '../types/proposal'
import { calculateProposalTotal, proposalToMarkdown } from '../utils/format'

const ACCENT_SWATCHES = ['#4F46E5', '#0F766E', '#0F172A', '#B45309', '#BE185D']

const BUSINESS_CATEGORIES = [
  'B2B Consulting',
  'Strategic Partnership',
  'Commercial Retainer',
  'Enterprise Operations',
  'Growth & Marketing',
  'Vendor Services',
]

const BRIEF_PRESETS = [
  {
    label: 'Strategic Partnership',
    category: 'Strategic Partnership',
    title: 'Strategic B2B Partnership & Joint Revenue Expansion',
    brief:
      'Establish a co-selling commercial partnership, bundled enterprise pricing, shared pipeline attribution, and 90-day joint account expansion targets.',
    budget: 45000,
    weeks: 8,
    tone: 'executive' as ProposalTone,
  },
  {
    label: 'Operations & AI Consulting',
    category: 'B2B Consulting',
    title: 'Enterprise Operations & AI Workflow Transformation',
    brief:
      'Audit manual commercial workflows, deploy unified role-based data architecture, and automate quoting & executive reporting with AI.',
    budget: 28500,
    weeks: 6,
    tone: 'technical' as ProposalTone,
  },
  {
    label: 'Commercial Retainer',
    category: 'Commercial Retainer',
    title: 'Commercial Growth & Market Expansion Retainer',
    brief:
      'Reposition enterprise ICP messaging, launch a high-converting digital funnel, and deliver executive sales collateral to boost demo velocity.',
    budget: 18000,
    weeks: 4,
    tone: 'bold' as ProposalTone,
  },
]

export function ProposalBuilderPage() {
  const { id } = useParams<{ id?: string }>()
  const [searchParams] = useSearchParams()
  const templateId = searchParams.get('template')
  const clientIdParam = searchParams.get('clientId')
  const navigate = useNavigate()
  const { userId, profile } = useAuth()

  const isEditMode = Boolean(id)

  const [clients, setClients] = useState<Client[]>([])
  const [selectedClientId, setSelectedClientId] = useState<string>('')

  // AI Intake state (used for new proposals)
  const [projectTitle, setProjectTitle] = useState('Strategic B2B Partnership & Revenue Expansion')
  const [businessCategory, setBusinessCategory] = useState('B2B Consulting')
  const [clientName, setClientName] = useState('Jordan Avery')
  const [clientCompany, setClientCompany] = useState('Meridian Holdings')
  const [clientEmail, setClientEmail] = useState('jordan@meridianholdings.com')
  const [brief, setBrief] = useState(
    'We need a structured commercial proposal covering enterprise operations transformation, milestone governance, projected ROI, and phased commercial pricing.'
  )
  const [tone, setTone] = useState<ProposalTone>('executive')
  const [currency, setCurrency] = useState(profile?.default_currency || 'USD')
  const [budgetHint, setBudgetHint] = useState(28500)
  const [timelineWeeks, setTimelineWeeks] = useState(6)
  const activeAi = getActiveAiConfig()

  const [generating, setGenerating] = useState(false)
  const [rewritingKey, setRewritingKey] = useState<string | null>(null)
  const [progressStage, setProgressStage] = useState('')
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'narrative' | 'scope' | 'pricing' | 'brand'>(
    'narrative'
  )

  const [proposal, setProposal] = useState<Proposal | null>(null)

  useEffect(() => {
    if (!userId) return
    proposalService.listClients(userId).then((cliList) => {
      setClients(cliList)
      if (clientIdParam) {
        const match = cliList.find((c) => c.id === clientIdParam)
        if (match) {
          setSelectedClientId(match.id)
          setClientName(match.name)
          setClientCompany(match.company)
          setClientEmail(match.email)
          if (match.notes) setBrief(match.notes)
        }
      }
    })
  }, [userId, clientIdParam])

  useEffect(() => {
    if (!userId) return
    if (id) {
      proposalService.getProposal(userId, id).then((found) => {
        if (found) setProposal(found)
      })
    } else if (templateId) {
      proposalService.getTemplate(userId, templateId).then((tpl) => {
        if (!tpl) return
        const now = new Date().toISOString()
        setProposal({
          id: 'draft-unsaved',
          user_id: userId,
          share_token: 'preview',
          title: tpl.name,
          business_category: tpl.business_category || tpl.category,
          client_name: 'Client Contact',
          client_company: 'Client Company',
          client_email: '',
          sender_name: profile?.full_name || 'Alex Morgan',
          sender_company: profile?.company_name || 'Atelier Advisory & Digital',
          status: 'draft',
          tone: tpl.tone,
          currency: profile?.default_currency || 'USD',
          total_amount: calculateProposalTotal(tpl.pricing_items),
          valid_until: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString().slice(0, 10),
          executive_summary: tpl.executive_summary,
          problem_statement: tpl.problem_statement,
          proposed_solution: tpl.proposed_solution,
          deliverables: tpl.deliverables,
          roi_metrics: tpl.roi_metrics ?? [],
          timeline: tpl.timeline,
          pricing_items: tpl.pricing_items,
          terms: tpl.terms,
          brand_accent: profile?.brand_accent || '#4F46E5',
          ai_prompt: '',
          view_count: 0,
          created_at: now,
          updated_at: now,
        })
      })
    }
  }, [id, templateId, userId, profile])

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const handleSelectClient = (cid: string) => {
    setSelectedClientId(cid)
    const found = clients.find((c) => c.id === cid)
    if (!found) return
    setClientName(found.name)
    setClientCompany(found.company)
    setClientEmail(found.email)
    if (found.notes) setBrief(found.notes)
  }

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userId) return
    setGenerating(true)
    try {
      const generated = await generateProposalWithAI(
        {
          projectTitle,
          businessCategory,
          clientName,
          clientCompany,
          senderCompany: profile?.company_name || 'Atelier Advisory & Digital',
          brief,
          tone,
          currency,
          budgetHint,
          timelineWeeks,
        },
        (stage) => setProgressStage(stage)
      )

      const created = await proposalService.createProposal(userId, {
        client_id: selectedClientId || null,
        title: projectTitle,
        business_category: businessCategory,
        client_name: clientName,
        client_company: clientCompany,
        client_email: clientEmail,
        sender_name: profile?.full_name || 'Alex Morgan',
        sender_company: profile?.company_name || 'Atelier Advisory & Digital',
        status: 'draft',
        tone,
        currency,
        total_amount: calculateProposalTotal(generated.pricing_items),
        valid_until: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString().slice(0, 10),
        executive_summary: generated.executive_summary,
        problem_statement: generated.problem_statement,
        proposed_solution: generated.proposed_solution,
        deliverables: generated.deliverables,
        roi_metrics: generated.roi_metrics ?? [],
        timeline: generated.timeline,
        pricing_items: generated.pricing_items,
        terms: generated.terms,
        brand_accent: profile?.brand_accent || '#4F46E5',
        ai_prompt: brief,
      })

      setProposal(created)
      navigate(`/app/proposals/${created.id}`, { replace: true })
      showToast(
        generated.engine === 'supabase-edge-ai'
          ? 'Business proposal generated via Backend AI Engine!'
          : generated.engine === 'direct-api-key'
          ? 'Business proposal generated via your AI API Key!'
          : 'Business proposal synthesized & saved to your workspace!'
      )
    } finally {
      setGenerating(false)
      setProgressStage('')
    }
  }

  const handleRewriteSection = async (
    sectionKey: 'executive_summary' | 'problem_statement' | 'proposed_solution' | 'terms'
  ) => {
    if (!proposal) return
    setRewritingKey(sectionKey)
    try {
      const result = await rewriteProposalSectionWithAI({
        sectionKey,
        projectTitle: proposal.title,
        clientName: proposal.client_name,
        clientCompany: proposal.client_company,
        senderCompany: proposal.sender_company,
        tone: proposal.tone,
        brief: proposal.ai_prompt || proposal.title,
        currentText: proposal[sectionKey],
      })
      updateField(sectionKey, result.text)
      showToast(
        result.engine === 'supabase-edge-ai'
          ? 'Section polished via Backend AI Engine!'
          : 'Section refined with AI!'
      )
    } finally {
      setRewritingKey(null)
    }
  }

  const handleSave = async (nextStatus?: ProposalStatus): Promise<Proposal | null> => {
    if (!userId || !proposal) return null
    setSaving(true)
    try {
      const payloadStatus = nextStatus ?? proposal.status
      if (proposal.id === 'draft-unsaved') {
        const created = await proposalService.createProposal(userId, {
          ...proposal,
          status: payloadStatus,
          total_amount: calculateProposalTotal(proposal.pricing_items),
        })
        setProposal(created)
        navigate(`/app/proposals/${created.id}`, { replace: true })
        showToast('Proposal saved!')
        return created
      } else {
        const updated = await proposalService.updateProposal(
          userId,
          proposal.id,
          {
            ...proposal,
            status: payloadStatus,
            total_amount: calculateProposalTotal(proposal.pricing_items),
          },
          nextStatus === 'sent'
            ? `Marked "${proposal.title}" as sent to ${proposal.client_email || proposal.client_name}.`
            : undefined
        )
        setProposal(updated)
        showToast(nextStatus === 'sent' ? 'Marked as Sent & ready for client!' : 'Changes saved')
        return updated
      }
    } finally {
      setSaving(false)
    }
  }

  const handleSaveAsTemplate = async () => {
    if (!userId || !proposal) return
    await proposalService.createTemplate(userId, {
      name: proposal.title,
      category: 'Custom',
      description: proposal.executive_summary.slice(0, 140),
      tone: proposal.tone,
      estimated_value: calculateProposalTotal(proposal.pricing_items),
      executive_summary: proposal.executive_summary,
      problem_statement: proposal.problem_statement,
      proposed_solution: proposal.proposed_solution,
      deliverables: proposal.deliverables,
      timeline: proposal.timeline,
      pricing_items: proposal.pricing_items,
      terms: proposal.terms,
    })
    showToast('Saved to your Templates library!')
  }

  const handleCopyShareLink = async () => {
    if (!proposal) return
    let activeToken = proposal.share_token
    if (proposal.id === 'draft-unsaved' || proposal.status === 'draft') {
      const savedProposal = await handleSave('sent')
      if (savedProposal) activeToken = savedProposal.share_token
    }
    const url = `${window.location.origin}/p/${activeToken}`
    navigator.clipboard?.writeText(url)
    setCopied(true)
    showToast('Client portal link copied to clipboard!')
    setTimeout(() => setCopied(false), 2500)
  }

  const handleExportMarkdown = () => {
    if (!proposal) return
    const md = proposalToMarkdown(proposal)
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${proposal.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const updateField = <K extends keyof Proposal>(key: K, value: Proposal[K]) => {
    setProposal((prev) => (prev ? { ...prev, [key]: value } : prev))
  }

  const addPricingItem = () => {
    if (!proposal) return
    const next: PricingItem = {
      id: `item-${Date.now()}`,
      name: 'New Scope Item',
      description: 'Deliverable description',
      quantity: 1,
      unit_price: 2500,
      optional: false,
      selected: true,
    }
    updateField('pricing_items', [...proposal.pricing_items, next])
  }

  const updatePricingItem = (itemId: string, patch: Partial<PricingItem>) => {
    if (!proposal) return
    updateField(
      'pricing_items',
      proposal.pricing_items.map((item) => (item.id === itemId ? { ...item, ...patch } : item))
    )
  }

  const removePricingItem = (itemId: string) => {
    if (!proposal) return
    updateField(
      'pricing_items',
      proposal.pricing_items.filter((item) => item.id !== itemId)
    )
  }

  const addTimelinePhase = () => {
    if (!proposal) return
    const next: TimelinePhase = {
      phase: `Phase ${proposal.timeline.length + 1}`,
      duration: 'Week +1',
      milestone: 'New Milestone',
      description: 'Key deliverables and stakeholder review.',
    }
    updateField('timeline', [...proposal.timeline, next])
  }

  const removeTimelinePhase = (idx: number) => {
    if (!proposal) return
    updateField(
      'timeline',
      proposal.timeline.filter((_, i) => i !== idx)
    )
  }

  return (
    <AppShell>
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-xl flex items-center gap-2">
          <Check className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Mode A: AI Intake Wizard */}
      {!proposal && !isEditMode ? (
        <div className="max-w-4xl mx-auto px-6 py-10">
          <Link
            to="/app"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-6"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to pipeline
          </Link>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xl shadow-slate-900/5 overflow-hidden">
            <div className="px-8 py-6 bg-slate-950 text-white flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-indigo-300 uppercase tracking-wider">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Proposal Studio
                </div>
                <h1 className="font-serif text-3xl mt-1">Synthesize a winning proposal</h1>
              </div>
              <Link
                to="/app/templates"
                className="text-xs font-medium text-slate-300 hover:text-white underline underline-offset-4"
              >
                Or start from a template
              </Link>
            </div>

            <form onSubmit={handleGenerate} className="p-8 space-y-6">
              {/* Quick Brief Presets + CRM Picker */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-mono uppercase text-slate-400 mr-1">
                    Quick Fill:
                  </span>
                  {BRIEF_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setProjectTitle(preset.title)
                        setBusinessCategory(preset.category)
                        setBrief(preset.brief)
                        setBudgetHint(preset.budget)
                        setTimelineWeeks(preset.weeks)
                        setTone(preset.tone)
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-[11px] font-medium text-slate-700 transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {clients.length > 0 && (
                  <select
                    value={selectedClientId}
                    onChange={(e) => handleSelectClient(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                  >
                    <option value="">Load from Clients CRM...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.company})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Client Name
                  </label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Client Company
                  </label>
                  <input
                    type="text"
                    required
                    value={clientCompany}
                    onChange={(e) => setClientCompany(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Client Email
                  </label>
                  <input
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Business Proposal Title
                  </label>
                  <input
                    type="text"
                    required
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Business Category
                  </label>
                  <select
                    value={businessCategory}
                    onChange={(e) => setBusinessCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {BUSINESS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Discovery Notes / Project Brief
                </label>
                <textarea
                  rows={4}
                  required
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  placeholder="Describe client pain points, goals, tech stack, and key deliverables..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Tone</label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value as ProposalTone)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="executive">Executive</option>
                    <option value="consultative">Consultative</option>
                    <option value="bold">Bold &amp; Persuasive</option>
                    <option value="technical">Technical Spec</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">INR (₹)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Target Budget
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    value={budgetHint}
                    onChange={(e) => setBudgetHint(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Timeline (Weeks)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={52}
                    value={timelineWeeks}
                    onChange={(e) => setTimelineWeeks(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-xs text-slate-500 space-y-1">
                  <p>
                    {generating
                      ? progressStage
                      : 'Generates executive summary, ROI metrics, roadmap, pricing & client portal link.'}
                  </p>
                  <p className="text-[11px]">
                    AI Engine:{' '}
                    {activeAi.apiKey ? (
                      <span className="font-medium text-emerald-700">
                        {activeAi.provider === 'gemini' ? 'Gemini 2.5 Flash' : 'OpenAI GPT-4o-mini'} API Key Active
                      </span>
                    ) : (
                      <Link to="/app/settings" className="text-indigo-600 hover:underline font-medium">
                        Add Gemini / OpenAI API Key in Settings →
                      </Link>
                    )}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={generating}
                  className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-lg shadow-indigo-600/20 transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer shrink-0"
                >
                  <Wand2 className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
                  {generating ? 'Synthesizing...' : 'Generate Business Proposal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : !proposal ? (
        <div className="p-16 text-center text-sm text-slate-500">Loading proposal studio...</div>
      ) : (
        /* Mode B: Split-Screen Editor + Live Preview */
        <div className="flex flex-col h-full">
          {/* Studio Top Toolbar */}
          <div className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                to="/app"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">{proposal.title}</p>
                <p className="text-xs text-slate-500 truncate">
                  {proposal.client_name} · {proposal.client_company}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleSaveAsTemplate}
                title="Save as reusable template"
                className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                Save Template
              </button>
              <button
                onClick={handleExportMarkdown}
                className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                .MD
              </button>
              <button
                onClick={() => window.print()}
                className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                PDF
              </button>
              {proposal.id !== 'draft-unsaved' && (
                <Link
                  to={`/p/${proposal.share_token}`}
                  className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Client Portal
                </Link>
              )}
              <button
                onClick={() => handleSave()}
                disabled={saving}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button
                onClick={handleCopyShareLink}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}
                {copied ? 'Link Copied' : 'Send & Copy Link'}
                <Copy className="h-3 w-3 opacity-75" />
              </button>
            </div>
          </div>

          {/* Split Panes */}
          <div className="grid grid-cols-1 xl:grid-cols-12 flex-1">
            {/* Left: Structured Editor */}
            <div className="no-print xl:col-span-5 bg-white border-r border-slate-200 p-6 space-y-5 overflow-y-auto">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {(
                  [
                    ['narrative', 'Narrative'],
                    ['scope', 'Scope & Roadmap'],
                    ['pricing', 'Pricing'],
                    ['brand', 'Client & Brand'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setActiveTab(key)}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === key
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {activeTab === 'narrative' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Proposal Title
                    </label>
                    <input
                      type="text"
                      value={proposal.title}
                      onChange={(e) => updateField('title', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-medium text-slate-700">
                        Executive Summary
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRewriteSection('executive_summary')}
                        disabled={rewritingKey === 'executive_summary'}
                        className="text-[11px] font-medium text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        {rewritingKey === 'executive_summary' ? 'Polishing...' : 'Polish with AI'}
                      </button>
                    </div>
                    <textarea
                      rows={4}
                      value={proposal.executive_summary}
                      onChange={(e) => updateField('executive_summary', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm leading-relaxed"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-medium text-slate-700">The Challenge</label>
                      <button
                        type="button"
                        onClick={() => handleRewriteSection('problem_statement')}
                        disabled={rewritingKey === 'problem_statement'}
                        className="text-[11px] font-medium text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        {rewritingKey === 'problem_statement' ? 'Polishing...' : 'Polish with AI'}
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={proposal.problem_statement}
                      onChange={(e) => updateField('problem_statement', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm leading-relaxed"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-medium text-slate-700">
                        Proposed Solution
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRewriteSection('proposed_solution')}
                        disabled={rewritingKey === 'proposed_solution'}
                        className="text-[11px] font-medium text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        {rewritingKey === 'proposed_solution' ? 'Polishing...' : 'Polish with AI'}
                      </button>
                    </div>
                    <textarea
                      rows={4}
                      value={proposal.proposed_solution}
                      onChange={(e) => updateField('proposed_solution', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm leading-relaxed"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'scope' && (
                <div className="space-y-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Business ROI Metrics
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateField('roi_metrics', [
                            ...(proposal.roi_metrics ?? []),
                            { label: 'Projected ROI', value: '3.0x', detail: '12-month impact' },
                          ])
                        }
                        className="text-xs text-indigo-600 font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add KPI
                      </button>
                    </div>
                    <div className="space-y-2">
                      {(proposal.roi_metrics ?? []).map((metric: RoiMetric, idx: number) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 grid grid-cols-12 gap-2 items-center"
                        >
                          <input
                            type="text"
                            value={metric.label}
                            placeholder="Label"
                            onChange={(e) => {
                              const copy = [...(proposal.roi_metrics ?? [])]
                              copy[idx] = { ...metric, label: e.target.value }
                              updateField('roi_metrics', copy)
                            }}
                            className="col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                          />
                          <input
                            type="text"
                            value={metric.value}
                            placeholder="Value"
                            onChange={(e) => {
                              const copy = [...(proposal.roi_metrics ?? [])]
                              copy[idx] = { ...metric, value: e.target.value }
                              updateField('roi_metrics', copy)
                            }}
                            className="col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                          />
                          <input
                            type="text"
                            value={metric.detail}
                            placeholder="Detail"
                            onChange={(e) => {
                              const copy = [...(proposal.roi_metrics ?? [])]
                              copy[idx] = { ...metric, detail: e.target.value }
                              updateField('roi_metrics', copy)
                            }}
                            className="col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'roi_metrics',
                                (proposal.roi_metrics ?? []).filter((_, i) => i !== idx)
                              )
                            }
                            className="col-span-1 p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Deliverables
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateField('deliverables', [...proposal.deliverables, 'New Deliverable'])
                        }
                        className="text-xs text-indigo-600 font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    </div>
                    <div className="space-y-2">
                      {proposal.deliverables.map((d, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={d}
                            onChange={(e) => {
                              const copy = [...proposal.deliverables]
                              copy[idx] = e.target.value
                              updateField('deliverables', copy)
                            }}
                            className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'deliverables',
                                proposal.deliverables.filter((_, i) => i !== idx)
                              )
                            }
                            className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Timeline Milestones
                      </label>
                      <button
                        type="button"
                        onClick={addTimelinePhase}
                        className="text-xs text-indigo-600 font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Phase
                      </button>
                    </div>
                    <div className="space-y-3">
                      {proposal.timeline.map((step, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={step.phase}
                              onChange={(e) => {
                                const copy = [...proposal.timeline]
                                copy[idx] = { ...step, phase: e.target.value }
                                updateField('timeline', copy)
                              }}
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium"
                            />
                            <input
                              type="text"
                              value={step.duration}
                              onChange={(e) => {
                                const copy = [...proposal.timeline]
                                copy[idx] = { ...step, duration: e.target.value }
                                updateField('timeline', copy)
                              }}
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => removeTimelinePhase(idx)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={step.milestone}
                            onChange={(e) => {
                              const copy = [...proposal.timeline]
                              copy[idx] = { ...step, milestone: e.target.value }
                              updateField('timeline', copy)
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                          />
                          <textarea
                            rows={2}
                            value={step.description}
                            onChange={(e) => {
                              const copy = [...proposal.timeline]
                              copy[idx] = { ...step, description: e.target.value }
                              updateField('timeline', copy)
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'pricing' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Line Items ({proposal.currency})
                    </span>
                    <button
                      type="button"
                      onClick={addPricingItem}
                      className="text-xs text-indigo-600 font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Line Item
                    </button>
                  </div>

                  <div className="space-y-3">
                    {proposal.pricing_items.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => updatePricingItem(item.id, { name: e.target.value })}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() => removePricingItem(item.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) =>
                            updatePricingItem(item.id, { description: e.target.value })
                          }
                          placeholder="Description"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        />
                        <div className="grid grid-cols-3 gap-2 items-center">
                          <div>
                            <label className="text-[10px] text-slate-500">Qty</label>
                            <input
                              type="number"
                              min={1}
                              value={item.quantity}
                              onChange={(e) =>
                                updatePricingItem(item.id, { quantity: Number(e.target.value) })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-500">Unit Price</label>
                            <input
                              type="number"
                              min={0}
                              step={100}
                              value={item.unit_price}
                              onChange={(e) =>
                                updatePricingItem(item.id, { unit_price: Number(e.target.value) })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs tabular-nums"
                            />
                          </div>
                          <label className="flex items-center gap-1.5 text-xs text-slate-700 pt-4 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={item.optional}
                              onChange={(e) =>
                                updatePricingItem(item.id, { optional: e.target.checked })
                              }
                            />
                            Optional
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'brand' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Client Name
                      </label>
                      <input
                        type="text"
                        value={proposal.client_name}
                        onChange={(e) => updateField('client_name', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Client Company
                      </label>
                      <input
                        type="text"
                        value={proposal.client_company}
                        onChange={(e) => updateField('client_company', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Client Email
                      </label>
                      <input
                        type="email"
                        value={proposal.client_email}
                        onChange={(e) => updateField('client_email', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Valid Until
                      </label>
                      <input
                        type="date"
                        value={proposal.valid_until || ''}
                        onChange={(e) => updateField('valid_until', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Tone</label>
                      <select
                        value={proposal.tone}
                        onChange={(e) => updateField('tone', e.target.value as ProposalTone)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      >
                        <option value="executive">Executive</option>
                        <option value="consultative">Consultative</option>
                        <option value="bold">Bold &amp; Persuasive</option>
                        <option value="technical">Technical Spec</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Currency
                      </label>
                      <select
                        value={proposal.currency}
                        onChange={(e) => updateField('currency', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                        <option value="INR">INR (₹)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-2">
                      Proposal Brand Accent
                    </label>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {ACCENT_SWATCHES.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => updateField('brand_accent', swatch)}
                          className={`h-8 w-8 rounded-full border-2 transition-transform cursor-pointer ${
                            proposal.brand_accent === swatch
                              ? 'border-slate-900 scale-110'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: swatch }}
                        />
                      ))}
                      <input
                        type="color"
                        value={proposal.brand_accent}
                        onChange={(e) => updateField('brand_accent', e.target.value)}
                        title="Custom accent color"
                        className="h-8 w-10 rounded-lg border border-slate-200 p-0.5 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-medium text-slate-700">
                        Terms &amp; Payment Schedule
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRewriteSection('terms')}
                        disabled={rewritingKey === 'terms'}
                        className="text-[11px] font-medium text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        {rewritingKey === 'terms' ? 'Polishing...' : 'Polish with AI'}
                      </button>
                    </div>
                    <textarea
                      rows={4}
                      value={proposal.terms}
                      onChange={(e) => updateField('terms', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs leading-relaxed"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Right: Live Document Preview */}
            <div className="xl:col-span-7 bg-[#FAF9F6] p-6 sm:p-8 overflow-y-auto">
              <div className="max-w-3xl mx-auto">
                <ProposalDocumentView
                  proposal={proposal}
                  interactivePricing
                  onToggleOptionalItem={(itemId) =>
                    updatePricingItem(itemId, {
                      selected: !proposal.pricing_items.find((i) => i.id === itemId)?.selected,
                    })
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}
