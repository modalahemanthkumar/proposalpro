import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  FileSignature,
  Layers,
  Lock,
  Menu,
  Radio,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wand2,
  X,
  Zap,
} from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { useAuth } from '../contexts/AuthContext'
import { STARTER_TEMPLATES } from '../data/mockSeed'
import { synthesizeLocalProposal } from '../services/aiGenerator'
import type { ProposalTone } from '../types/proposal'
import { calculateProposalTotal, formatCurrency } from '../utils/format'

const API_PREVIEW_SNIPPETS = {
  request: {
    label: 'POST /api/proposals/generate',
    badge: 'REST API + x-api-key',
    code: `curl -X POST http://localhost:8787/api/proposals/generate \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: pp_live_9f3a81c4..." \\
  -d '{
    "projectTitle": "Q3 Strategic B2B Partnership",
    "businessCategory": "Strategic Partnership",
    "clientName": "Jordan Avery",
    "clientCompany": "Meridian Holdings",
    "budgetHint": 45000,
    "saveToDatabase": true
  }'`,
  },
  response: {
    label: '200 OK — JSON Output',
    badge: 'Structured Proposal + ROI',
    code: `{
  "engine": "gemini-2.5-flash",
  "proposal": {
    "executive_summary": "Meridian Holdings is positioned to capture...",
    "roi_metrics": [
      { "label": "Projected 12-Mo ROI", "value": "3.4x" },
      { "label": "Target Payback", "value": "3 Months" }
    ],
    "share_url": "/p/meridian-q3-92a1"
  }
}`,
  },
}

export function LandingPage() {
  const { userId, enterDemoMode } = useAuth()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Interactive Sandbox state
  const [activePresetIndex, setActivePresetIndex] = useState(0)
  const [customMode, setCustomMode] = useState(false)
  const [sandboxTitle, setSandboxTitle] = useState('Strategic B2B Partnership & Revenue Expansion')
  const [sandboxBrief, setSandboxBrief] = useState(
    'Structure a joint enterprise go-to-market partnership with co-selling playbooks, projected ROI targets, and phased commercial pricing.'
  )
  const [sandboxBudget, setSandboxBudget] = useState(45000)
  const [sandboxTone, setSandboxTone] = useState<ProposalTone>('executive')
  const [optionalSelected, setOptionalSelected] = useState(false)
  const [activeCodeTab, setActiveCodeTab] = useState<keyof typeof API_PREVIEW_SNIPPETS>('request')

  const activePreset = STARTER_TEMPLATES[activePresetIndex]

  const previewData = useMemo(() => {
    if (!customMode) {
      const items = activePreset.pricing_items.map((item) =>
        item.optional ? { ...item, selected: optionalSelected } : item
      )
      return {
        title: activePreset.name,
        tone: activePreset.tone,
        summary: activePreset.executive_summary,
        deliverables: activePreset.deliverables,
        timeline: activePreset.timeline,
        items,
        total: calculateProposalTotal(items),
      }
    }

    const synthesized = synthesizeLocalProposal({
      projectTitle: sandboxTitle || 'Custom Business Engagement',
      businessCategory: 'B2B Commercial',
      clientName: 'Jordan Avery',
      clientCompany: 'Meridian Holdings',
      senderCompany: 'Atelier Advisory & Digital',
      brief: sandboxBrief,
      tone: sandboxTone,
      currency: 'USD',
      budgetHint: sandboxBudget,
      timelineWeeks: 6,
    })
    const items = synthesized.pricing_items.map((item) =>
      item.optional ? { ...item, selected: optionalSelected } : item
    )
    return {
      title: sandboxTitle || 'Custom Business Engagement',
      tone: sandboxTone,
      summary: synthesized.executive_summary,
      deliverables: synthesized.deliverables,
      timeline: synthesized.timeline,
      items,
      total: calculateProposalTotal(items),
    }
  }, [customMode, activePreset, optionalSelected, sandboxTitle, sandboxBrief, sandboxTone, sandboxBudget])

  const handleLaunchStudio = (templateId?: string) => {
    enterDemoMode()
    navigate(templateId ? `/app/new?template=${templateId}` : '/app/new')
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 glass-surface border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#sandbox" className="hover:text-slate-900 transition-colors">
              Live Studio
            </a>
            <a href="#features" className="hover:text-slate-900 transition-colors">
              Workflow
            </a>
            <a href="#api" className="hover:text-slate-900 transition-colors">
              Business API
            </a>
            <Link to="/p/northstar-ai-quote" className="hover:text-slate-900 transition-colors">
              Client Portal Demo
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {userId ? (
              <Link
                to="/app"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-colors inline-flex items-center gap-2 shadow-sm"
              >
                Open Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors"
                >
                  Sign In
                </Link>
                <button
                  onClick={() => handleLaunchStudio()}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-all shadow-sm hover:shadow cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
                  Launch AI Studio
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-6 py-4 space-y-3 text-sm">
            <a
              href="#sandbox"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 font-medium text-slate-700"
            >
              Live Studio
            </a>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 font-medium text-slate-700"
            >
              Workflow
            </a>
            <a
              href="#api"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 font-medium text-slate-700"
            >
              Business API
            </a>
            <Link
              to="/p/northstar-ai-quote"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 font-medium text-slate-700"
            >
              Client Portal Demo
            </Link>
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/auth"
                className="w-full py-2.5 text-center rounded-xl border border-slate-200 font-medium text-slate-800"
              >
                Sign In
              </Link>
              <button
                onClick={() => handleLaunchStudio()}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-medium cursor-pointer"
              >
                Launch AI Studio
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-24">
        <div className="absolute inset-0 bg-editorial-grid opacity-45 pointer-events-none" />
        <div className="absolute -top-36 left-1/2 -translate-x-1/2 h-[420px] w-[860px] rounded-full bg-gradient-to-tr from-indigo-500/15 via-violet-500/10 to-emerald-400/10 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-xs text-xs font-medium text-slate-700 mb-7">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              AI Business Proposals · ROI Modeling · E-Sign Portal
            </div>

            <h1 className="font-serif text-5xl sm:text-7xl tracking-tight text-slate-900 leading-[1.02]">
              Turn rough briefs into{' '}
              <span className="italic bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                signed business proposals
              </span>{' '}
              in 30 seconds.
            </h1>

            <p className="mt-6 text-lg sm:text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto">
              ProposalPro AI synthesizes executive summaries, quantified ROI metrics, milestone
              roadmaps, and interactive commercial pricing—complete with live view tracking and
              one-click client e-signatures.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <button
                onClick={() => handleLaunchStudio()}
                className="px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-xl shadow-slate-900/15 transition-all inline-flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-indigo-300" />
                Generate a Business Proposal
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                to="/p/northstar-ai-quote"
                className="px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-sm font-semibold shadow-xs transition-all inline-flex items-center gap-2"
              >
                <Eye className="h-4 w-4 text-indigo-600" />
                Experience Client Portal
              </Link>
            </div>

            {/* Trust / Metrics Strip */}
            <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl mx-auto text-left">
              {[
                { label: 'AI Synthesis', value: '< 30 sec', sub: 'Gemini & OpenAI keys' },
                { label: 'Business ROI', value: 'Board-Ready', sub: 'Quantified KPI cards' },
                { label: 'Developer API', value: 'x-api-key', sub: 'REST & CRM automation' },
                { label: 'Closing Flow', value: 'E-Sign + PDF', sub: 'Interactive scope toggles' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-3.5 rounded-xl bg-white/80 border border-slate-200/80 shadow-xs"
                >
                  <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    {stat.label}
                  </p>
                  <p className="text-base font-semibold text-slate-900 mt-0.5">{stat.value}</p>
                  <p className="text-[11px] text-slate-500">{stat.sub}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Studio Preview Window */}
          <div
            id="sandbox"
            className="mt-14 max-w-6xl mx-auto rounded-2xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/10 overflow-hidden"
          >
            {/* Browser Bar */}
            <div className="px-4 py-3 bg-slate-950 text-slate-300 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-rose-500/80" />
                <span className="h-3 w-3 rounded-full bg-amber-400/80" />
                <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
                <span className="ml-3 text-xs font-mono text-slate-400 hidden sm:inline">
                  proposalpro.ai/studio — Business Proposal Synthesizer
                </span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {STARTER_TEMPLATES.map((tpl, idx) => (
                  <button
                    key={tpl.id}
                    onClick={() => {
                      setCustomMode(false)
                      setActivePresetIndex(idx)
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      !customMode && activePresetIndex === idx
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {tpl.category.split(' ')[0]}
                  </button>
                ))}
                <button
                  onClick={() => setCustomMode(true)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1 ${
                    customMode
                      ? 'bg-emerald-600 text-white'
                      : 'text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20'
                  }`}
                >
                  <Wand2 className="h-3 w-3" />
                  Try Custom Brief
                </button>
              </div>
            </div>

            {/* Split Preview Content */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left: Prompt Input / Preset Inspector */}
              <div className="lg:col-span-5 p-6 sm:p-8 bg-slate-50/90 border-b lg:border-b-0 lg:border-r border-slate-200/80 flex flex-col justify-between">
                {!customMode ? (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[11px] font-mono uppercase tracking-widest text-indigo-600 font-semibold">
                        1. Preset Business Brief
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 capitalize">
                        Tone: {activePreset.tone}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900">{activePreset.name}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {activePreset.description}
                    </p>

                    <div className="mt-5 space-y-2.5">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                        Synthesized Deliverables
                      </p>
                      {activePreset.deliverables.slice(0, 4).map((d) => (
                        <div key={d} className="flex items-center gap-2 text-xs text-slate-700">
                          <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                          <span>{d}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-700 font-semibold">
                        1. Live Custom Synthesizer
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">Real-time preview</span>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Proposal Title
                      </label>
                      <input
                        type="text"
                        value={sandboxTitle}
                        onChange={(e) => setSandboxTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Business Brief
                      </label>
                      <textarea
                        rows={3}
                        value={sandboxBrief}
                        onChange={(e) => setSandboxBrief(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Tone
                        </label>
                        <select
                          value={sandboxTone}
                          onChange={(e) => setSandboxTone(e.target.value as ProposalTone)}
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        >
                          <option value="executive">Executive</option>
                          <option value="consultative">Consultative</option>
                          <option value="bold">Bold</option>
                          <option value="technical">Technical</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Budget (USD)
                        </label>
                        <input
                          type="number"
                          min={2500}
                          step={1000}
                          value={sandboxBudget}
                          onChange={(e) => setSandboxBudget(Number(e.target.value))}
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-8 pt-5 border-t border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                      Live Deal Total
                    </p>
                    <p className="text-xl font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(previewData.total)}
                    </p>
                  </div>
                  <button
                    onClick={() => handleLaunchStudio(customMode ? undefined : activePreset.id)}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    {customMode ? 'Open Full Studio' : 'Use This Template'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Right: Live Proposal Sheet */}
              <div className="lg:col-span-7 p-6 sm:p-8 bg-white">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 gap-3">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-600 font-semibold">
                      2. Client-Ready Document
                    </span>
                    <h4 className="font-serif text-2xl sm:text-3xl text-slate-900 mt-1">
                      {previewData.title}
                    </h4>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium shrink-0">
                    Ready to E-Sign
                  </span>
                </div>

                <p className="mt-4 text-sm text-slate-600 leading-relaxed">{previewData.summary}</p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {previewData.timeline.slice(0, 2).map((step) => (
                    <div
                      key={step.phase}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"
                    >
                      <span className="text-[10px] font-mono font-semibold uppercase text-indigo-600">
                        {step.phase} · {step.duration}
                      </span>
                      <p className="text-xs font-semibold text-slate-900 mt-1">{step.milestone}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                        {step.description}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex justify-between text-[11px] font-mono uppercase text-slate-500">
                    <span>Interactive Pricing (Try toggling optional)</span>
                    <span>Investment</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {previewData.items.map((item) => {
                      const included = !item.optional || item.selected
                      return (
                        <div
                          key={item.id}
                          onClick={() => item.optional && setOptionalSelected((v) => !v)}
                          className={`px-4 py-2.5 flex items-center justify-between text-xs transition-colors ${
                            item.optional ? 'cursor-pointer hover:bg-indigo-50/40' : ''
                          } ${included ? 'bg-white' : 'bg-slate-50/70 opacity-60'}`}
                        >
                          <div className="flex items-center gap-2">
                            {item.optional && (
                              <input
                                type="checkbox"
                                checked={item.selected}
                                onChange={() => setOptionalSelected((v) => !v)}
                                onClick={(e) => e.stopPropagation()}
                                className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                              />
                            )}
                            <span className="font-medium text-slate-800">{item.name}</span>
                            {item.optional && (
                              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                Optional
                              </span>
                            )}
                          </div>
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {formatCurrency(item.unit_price)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow & Features */}
      <section id="features" className="py-20 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-mono uppercase tracking-widest text-indigo-600 font-semibold">
              End-to-End Closing Engine
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl text-slate-900 mt-2">
              Built for consulting firms, agencies, and B2B revenue teams.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-7 rounded-2xl bg-[#FAF9F6] border border-slate-200/80 hover:border-indigo-300 transition-colors flex flex-col justify-between">
              <div>
                <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-5 shadow-sm shadow-indigo-500/20">
                  <Zap className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">AI Business Synthesizer</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Paste discovery notes or pick a CRM client. Generate executive summaries, ROI
                  projections, milestone timelines, and calibrated commercial pricing in seconds.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-200/70 flex items-center gap-2 text-[11px] font-mono text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Gemini &amp; OpenAI Key Ready</span>
              </div>
            </div>

            <div className="p-7 rounded-2xl bg-[#FAF9F6] border border-slate-200/80 hover:border-slate-400 transition-colors flex flex-col justify-between">
              <div>
                <div className="h-10 w-10 rounded-xl bg-slate-900 text-white flex items-center justify-center mb-5">
                  <Layers className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">Interactive Client Scope</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Include optional advisory retainers or expansion sprints. Buyers toggle optional
                  scope right inside their share link while totals recalculate live.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-200/70 flex items-center gap-2 text-[11px] font-mono text-slate-700">
                <Radio className="h-3.5 w-3.5 text-emerald-600" />
                <span>Live Portal View Tracking</span>
              </div>
            </div>

            <div className="p-7 rounded-2xl bg-[#FAF9F6] border border-slate-200/80 hover:border-emerald-300 transition-colors flex flex-col justify-between">
              <div>
                <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-5 shadow-sm shadow-emerald-500/20">
                  <FileSignature className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">Draw or Type E-Sign &amp; PDF</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Clients can draw a handwritten signature on canvas or type their legal sign-off,
                  add PO notes, and download print-ready PDFs immediately.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-200/70 flex items-center gap-2 text-[11px] font-mono text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Audit-Logged Acceptance Receipt</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Business API & Testing Showcase */}
      <section id="api" className="py-20 bg-slate-950 text-slate-100">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-mono">
              <Terminal className="h-3.5 w-3.5" />
              REST API &amp; Interactive API Tester
            </div>
            <h2 className="font-serif text-4xl sm:text-5xl text-white leading-tight">
              Automate business proposals from your CRM via API keys.
            </h2>
            <p className="text-slate-400 text-base leading-relaxed">
              Generate scoped workspace API keys (<code className="font-mono text-indigo-300">pp_live_...</code>)
              and test every backend endpoint directly inside the built-in API Testing Console.
            </p>
            <ul className="space-y-3 pt-2 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-1" />
                <span>
                  <strong className="text-white">API Key Authentication:</strong> Authenticate server
                  and CRM requests with hashed <code className="font-mono text-xs text-indigo-300">x-api-key</code>{' '}
                  headers.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Lock className="h-4 w-4 text-emerald-400 shrink-0 mt-1" />
                <span>
                  <strong className="text-white">Built-in API Testing Console:</strong> Inspect status
                  codes, latency, and JSON responses from your workspace.
                </span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-900/90">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(Object.keys(API_PREVIEW_SNIPPETS) as Array<keyof typeof API_PREVIEW_SNIPPETS>).map(
                    (key) => (
                      <button
                        key={key}
                        onClick={() => setActiveCodeTab(key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                          activeCodeTab === key
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        {API_PREVIEW_SNIPPETS[key].label}
                      </button>
                    )
                  )}
                </div>
                <span className="text-[11px] font-mono text-emerald-400">
                  {API_PREVIEW_SNIPPETS[activeCodeTab].badge}
                </span>
              </div>
              <pre className="p-6 font-mono text-[12px] leading-relaxed text-slate-300 overflow-x-auto">
                {API_PREVIEW_SNIPPETS[activeCodeTab].code}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 bg-[#FAF9F6]">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="font-serif text-4xl sm:text-5xl text-slate-900">
            Ready to send your sharpest business proposal yet?
          </h2>
          <p className="mt-4 text-slate-600 text-base">
            Jump straight into the AI Studio or sign in to your workspace.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => handleLaunchStudio()}
              className="px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-lg shadow-indigo-600/20 transition-all cursor-pointer inline-flex items-center gap-2"
            >
              <Sparkles className="h-4 w-4" />
              Open ProposalPro Studio
            </button>
            <Link
              to="/auth"
              className="px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-sm font-semibold transition-colors"
            >
              Sign In to Workspace
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span>· AI Business Proposal Platform</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/p/northstar-ai-quote" className="hover:text-slate-900">
              Client Portal Demo
            </Link>
            <Link to="/auth" className="hover:text-slate-900">
              Sign In
            </Link>
            <button onClick={() => handleLaunchStudio()} className="hover:text-slate-900 cursor-pointer">
              Interactive Studio
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
