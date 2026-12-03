import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  Check,
  Copy,
  CopyPlus,
  ExternalLink,
  Eye,
  FileText,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { StatusBadge } from '../components/StatusBadge'
import { useAuth } from '../contexts/AuthContext'
import { proposalService } from '../services/proposalService'
import type { Proposal, ProposalActivity, ProposalStatus } from '../types/proposal'
import { formatCurrency, formatRelativeTime, formatShortDate } from '../utils/format'

export function DashboardPage() {
  const { userId, isSupabaseReady, isDemoMode } = useAuth()
  const navigate = useNavigate()
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [activities, setActivities] = useState<ProposalActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ProposalStatus | 'all'>('all')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadWorkspace = useCallback(async () => {
    if (!userId) return
    const [propsList, actsList] = await Promise.all([
      proposalService.listProposals(userId),
      proposalService.listActivities(userId),
    ])
    setProposals(propsList)
    setActivities(actsList)
    setLoading(false)
  }, [userId])

  useEffect(() => {
    if (!userId) return
    loadWorkspace()
    const unsubscribe = proposalService.subscribeToWorkspaceUpdates(userId, () => {
      loadWorkspace()
    })
    return unsubscribe
  }, [userId, loadWorkspace])

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2600)
  }

  const metrics = useMemo(() => {
    const pipeline = proposals
      .filter((p) => p.status !== 'declined')
      .reduce((sum, p) => sum + Number(p.total_amount || 0), 0)
    const won = proposals
      .filter((p) => p.status === 'accepted')
      .reduce((sum, p) => sum + Number(p.total_amount || 0), 0)
    const viewed = proposals
      .filter((p) => p.status === 'viewed')
      .reduce((sum, p) => sum + Number(p.total_amount || 0), 0)
    const sent = proposals
      .filter((p) => p.status === 'sent')
      .reduce((sum, p) => sum + Number(p.total_amount || 0), 0)
    const draft = proposals
      .filter((p) => p.status === 'draft')
      .reduce((sum, p) => sum + Number(p.total_amount || 0), 0)

    const decided = proposals.filter((p) => p.status === 'accepted' || p.status === 'declined')
    const winRate =
      decided.length > 0
        ? Math.round(
            (proposals.filter((p) => p.status === 'accepted').length / decided.length) * 100
          )
        : 100
    const views = proposals.reduce((sum, p) => sum + Number(p.view_count || 0), 0)
    return { pipeline, won, viewed, sent, draft, winRate, views }
  }, [proposals])

  const filtered = useMemo(() => {
    return proposals.filter((p) => {
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter
      const q = search.trim().toLowerCase()
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.client_name.toLowerCase().includes(q) ||
        p.client_company.toLowerCase().includes(q)
      return matchesStatus && matchesQuery
    })
  }, [proposals, statusFilter, search])

  const handleCopyLink = (proposal: Proposal) => {
    const url = `${window.location.origin}/p/${proposal.share_token}`
    navigator.clipboard?.writeText(url)
    setCopiedId(proposal.id)
    showToast('Client portal URL copied!')
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleDuplicate = async (proposal: Proposal) => {
    if (!userId) return
    const copy = await proposalService.duplicateProposal(userId, proposal)
    setProposals((prev) => [copy, ...prev])
    showToast(`Duplicated "${proposal.title}"`)
    navigate(`/app/proposals/${copy.id}`)
  }

  const handleDelete = async (proposalId: string) => {
    if (!userId) return
    await proposalService.deleteProposal(userId, proposalId)
    setProposals((prev) => prev.filter((p) => p.id !== proposalId))
    setConfirmDeleteId(null)
    showToast('Proposal deleted')
  }

  const pipelineSafeTotal = Math.max(metrics.pipeline, 1)

  return (
    <AppShell>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-xl flex items-center gap-2">
          <Check className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-serif text-3xl sm:text-4xl text-slate-900">Proposal Pipeline</h1>
              {isSupabaseReady && !isDemoMode && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-mono text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Track client views, manage drafts, and monitor e-signed deal revenue.
            </p>
          </div>
          <Link
            to="/app/new"
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors inline-flex items-center gap-2 self-start sm:self-auto shadow-sm"
          >
            <Sparkles className="h-4 w-4" />
            Generate with AI
          </Link>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase tracking-wider">Active Pipeline</span>
              <TrendingUp className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2.5 text-2xl font-semibold text-slate-900 tabular-nums">
              {formatCurrency(metrics.pipeline)}
            </p>
            <p className="text-xs text-slate-500 mt-1">{proposals.length} total proposals</p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase tracking-wider">Won Revenue</span>
              <FileText className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2.5 text-2xl font-semibold text-emerald-700 tabular-nums">
              {formatCurrency(metrics.won)}
            </p>
            <p className="text-xs text-slate-500 mt-1">E-signed &amp; accepted deals</p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase tracking-wider">Close Rate</span>
              <Sparkles className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2.5 text-2xl font-semibold text-slate-900 tabular-nums">
              {metrics.winRate}%
            </p>
            <p className="text-xs text-slate-500 mt-1">Across decided proposals</p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium uppercase tracking-wider">Client Views</span>
              <Eye className="h-4 w-4 text-sky-600" />
            </div>
            <p className="mt-2.5 text-2xl font-semibold text-slate-900 tabular-nums">
              {metrics.views}
            </p>
            <p className="text-xs text-slate-500 mt-1">Real-time portal opens</p>
          </div>
        </div>

        {/* Visual Pipeline Stage Bar */}
        {proposals.length > 0 && (
          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">Pipeline Stage Breakdown</span>
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" /> Accepted:{' '}
                  <strong className="tabular-nums">{formatCurrency(metrics.won)}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-500" /> Viewed:{' '}
                  <strong className="tabular-nums">{formatCurrency(metrics.viewed)}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-sky-500" /> Sent:{' '}
                  <strong className="tabular-nums">{formatCurrency(metrics.sent)}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-slate-300" /> Draft:{' '}
                  <strong className="tabular-nums">{formatCurrency(metrics.draft)}</strong>
                </span>
              </div>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
              <div
                className="bg-emerald-500 transition-all"
                style={{ width: `${(metrics.won / pipelineSafeTotal) * 100}%` }}
              />
              <div
                className="bg-amber-400 transition-all"
                style={{ width: `${(metrics.viewed / pipelineSafeTotal) * 100}%` }}
              />
              <div
                className="bg-sky-500 transition-all"
                style={{ width: `${(metrics.sent / pipelineSafeTotal) * 100}%` }}
              />
              <div
                className="bg-slate-300 transition-all"
                style={{ width: `${(metrics.draft / pipelineSafeTotal) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Main Split: Proposals List + Activity Log */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Proposals Table/Cards */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search proposals, clients, or companies..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 overflow-x-auto">
                {(['all', 'draft', 'sent', 'viewed', 'accepted', 'declined'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                      statusFilter === st
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="p-12 rounded-2xl bg-white border border-slate-200 text-center text-sm text-slate-500">
                Loading proposals...
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-12 rounded-2xl bg-white border border-slate-200 text-center space-y-3">
                <p className="text-sm font-medium text-slate-700">No proposals match your filter.</p>
                <Link
                  to="/app/new"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-medium"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Proposal
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((p) => (
                  <div
                    key={p.id}
                    className="p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 transition-all shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <StatusBadge status={p.status} />
                        <span className="text-xs font-mono text-slate-400">
                          {p.view_count} {p.view_count === 1 ? 'view' : 'views'}
                        </span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs text-slate-500">
                          Updated {formatShortDate(p.updated_at)}
                        </span>
                      </div>
                      <Link
                        to={`/app/proposals/${p.id}`}
                        className="block text-base font-semibold text-slate-900 hover:text-indigo-600 transition-colors truncate"
                      >
                        {p.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        For <span className="font-medium text-slate-700">{p.client_name}</span>
                        {p.client_company ? ` · ${p.client_company}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="sm:text-right">
                        <p className="text-base font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(p.total_amount, p.currency)}
                        </p>
                        <p className="text-[11px] font-mono text-slate-400 uppercase">{p.tone}</p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleCopyLink(p)}
                          title="Copy share link"
                          className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          {copiedId === p.id ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          onClick={() => handleDuplicate(p)}
                          title="Duplicate proposal"
                          className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                        >
                          <CopyPlus className="h-4 w-4" />
                        </button>
                        <Link
                          to={`/p/${p.share_token}`}
                          title="Open client portal"
                          className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                        {confirmDeleteId === p.id ? (
                          <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
                            <button
                              onClick={() => handleDelete(p.id)}
                              className="text-[11px] font-semibold text-rose-700 hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-[11px] text-slate-500 hover:text-slate-800 ml-1 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteId(p.id)}
                            title="Delete proposal"
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Activity Feed */}
          <div className="lg:col-span-4">
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs sticky top-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-sm font-semibold text-slate-900">Recent Telemetry</h2>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  {activities.length} events
                </span>
              </div>
              <div className="space-y-4">
                {activities.slice(0, 8).map((act) => (
                  <div key={act.id} className="flex items-start gap-3">
                    <span
                      className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                        act.event_type === 'accepted'
                          ? 'bg-emerald-500'
                          : act.event_type === 'declined'
                          ? 'bg-rose-500'
                          : act.event_type === 'viewed'
                          ? 'bg-amber-500'
                          : act.actor_type === 'ai'
                          ? 'bg-indigo-500'
                          : 'bg-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-slate-700 leading-relaxed">{act.message}</p>
                      <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                        {formatRelativeTime(act.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
                {activities.length === 0 && (
                  <p className="text-xs text-slate-400">No activity recorded yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
