import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Eye, Layers, Trash2, X } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { useAuth } from '../contexts/AuthContext'
import { proposalService } from '../services/proposalService'
import type { ProposalTemplate } from '../types/proposal'
import { formatCurrency } from '../utils/format'

export function TemplatesPage() {
  const { userId } = useAuth()
  const navigate = useNavigate()
  const [templates, setTemplates] = useState<ProposalTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState<string>('All')
  const [previewTemplate, setPreviewTemplate] = useState<ProposalTemplate | null>(null)

  useEffect(() => {
    if (!userId) return
    proposalService.listTemplates(userId).then((data) => {
      setTemplates(data)
      setLoading(false)
    })
  }, [userId])

  const categories = useMemo(() => {
    const set = new Set<string>(['All'])
    templates.forEach((t) => set.add(t.category))
    return Array.from(set)
  }, [templates])

  const filtered = useMemo(() => {
    if (categoryFilter === 'All') return templates
    return templates.filter((t) => t.category === categoryFilter)
  }, [templates, categoryFilter])

  const handleDeleteTemplate = async (templateId: string) => {
    if (!userId) return
    await proposalService.deleteTemplate(userId, templateId)
    setTemplates((prev) => prev.filter((t) => t.id !== templateId))
  }

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl text-slate-900">Proposal Templates</h1>
            <p className="text-sm text-slate-500 mt-1">
              Launch faster with battle-tested scopes, milestone roadmaps, or save your own from the
              studio editor.
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">Loading templates...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filtered.map((tpl) => (
              <div
                key={tpl.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between hover:border-indigo-300 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-medium">
                      <Layers className="h-3 w-3" />
                      {tpl.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-slate-400 capitalize">{tpl.tone}</span>
                      {!tpl.is_public && (
                        <button
                          onClick={() => handleDeleteTemplate(tpl.id)}
                          title="Delete custom template"
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h2 className="text-lg font-semibold text-slate-900">{tpl.name}</h2>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{tpl.description}</p>

                  <div className="mt-5 space-y-2">
                    {tpl.deliverables.slice(0, 4).map((d) => (
                      <div key={d} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-400">
                      Typical Value
                    </p>
                    <p className="text-lg font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(tpl.estimated_value)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPreviewTemplate(tpl)}
                      className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                      title="Preview template details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => navigate(`/app/new?template=${tpl.id}`)}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      Use Template
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Template Preview Modal */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 font-semibold">
                  {previewTemplate.category} · {previewTemplate.tone} tone
                </span>
                <h2 className="font-serif text-3xl text-slate-900 mt-1">{previewTemplate.name}</h2>
              </div>
              <button
                onClick={() => setPreviewTemplate(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {previewTemplate.executive_summary}
            </p>

            <div className="space-y-2">
              <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Included Timeline
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {previewTemplate.timeline.map((t) => (
                  <div key={t.phase} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <p className="text-[11px] font-mono text-indigo-600 font-semibold">
                      {t.phase} · {t.duration}
                    </p>
                    <p className="text-xs font-semibold text-slate-900 mt-0.5">{t.milestone}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">Baseline Deal Value</p>
                <p className="text-xl font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(previewTemplate.estimated_value)}
                </p>
              </div>
              <button
                onClick={() => navigate(`/app/new?template=${previewTemplate.id}`)}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                Open in Studio
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}
