import { Calendar, Check, CheckCircle2, FileText, ShieldCheck } from 'lucide-react'
import type { PricingItem, Proposal } from '../types/proposal'
import { calculateProposalTotal, formatCurrency, formatShortDate } from '../utils/format'
import { StatusBadge } from './StatusBadge'

interface ProposalDocumentViewProps {
  proposal: Proposal
  interactivePricing?: boolean
  onToggleOptionalItem?: (itemId: string) => void
}

export function ProposalDocumentView({
  proposal,
  interactivePricing = false,
  onToggleOptionalItem,
}: ProposalDocumentViewProps) {
  const accent = proposal.brand_accent || '#4F46E5'
  const total = calculateProposalTotal(proposal.pricing_items)

  return (
    <article className="print-sheet bg-white rounded-2xl border border-slate-200/80 shadow-xl shadow-slate-900/5 overflow-hidden">
      {/* Top Accent Bar */}
      <div className="h-2 w-full" style={{ backgroundColor: accent }} />

      {/* Header */}
      <header className="px-8 sm:px-12 pt-10 pb-8 border-b border-slate-100 bg-gradient-to-b from-slate-50/70 to-white">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2.5">
            <div
              className="h-9 w-9 rounded-xl flex items-center justify-center text-white text-xs font-semibold shadow-xs"
              style={{ backgroundColor: accent }}
            >
              {(proposal.sender_company || proposal.sender_name || 'P').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {proposal.sender_company || 'Atelier Digital Studio'}
              </p>
              <p className="text-xs text-slate-500">{proposal.sender_name || 'Proposal Team'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={proposal.status} />
            <span className="text-xs font-mono text-slate-400">
              Valid until {formatShortDate(proposal.valid_until)}
            </span>
          </div>
        </div>

        <p
          className="text-xs font-mono uppercase tracking-widest mb-2"
          style={{ color: accent }}
        >
          {proposal.business_category || 'Business Proposal'}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl text-slate-900 tracking-tight leading-tight">
          {proposal.title || 'Untitled Project Proposal'}
        </h1>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-slate-100 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400 font-medium">Prepared For</p>
            <p className="font-semibold text-slate-900 mt-0.5">{proposal.client_name || 'Client'}</p>
            <p className="text-slate-500 text-xs">{proposal.client_company}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400 font-medium">Tone &amp; Format</p>
            <p className="font-medium text-slate-700 capitalize mt-0.5">{proposal.tone} Brief</p>
            <p className="text-slate-500 text-xs">{proposal.client_email || 'Direct client link'}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs uppercase tracking-wider text-slate-400 font-medium">
              Total Investment
            </p>
            <p className="text-2xl font-semibold text-slate-900 mt-0.5 tabular-nums">
              {formatCurrency(total, proposal.currency)}
            </p>
          </div>
        </div>
      </header>

      {/* Body Sections */}
      <div className="px-8 sm:px-12 py-10 space-y-10">
        {/* Executive Summary */}
        <section>
          <h2 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-3">
            01 / Executive Summary
          </h2>
          <p className="text-slate-700 leading-relaxed text-[15px] whitespace-pre-line">
            {proposal.executive_summary}
          </p>
        </section>

        {/* Projected Business Impact & ROI */}
        {proposal.roi_metrics && proposal.roi_metrics.length > 0 && (
          <section>
            <h2 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-3">
              Projected Business Impact &amp; ROI
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {proposal.roi_metrics.map((metric, idx) => (
                <div
                  key={`${metric.label}-${idx}`}
                  className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/70"
                >
                  <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    {metric.label}
                  </p>
                  <p
                    className="text-2xl font-semibold mt-1 tabular-nums"
                    style={{ color: accent }}
                  >
                    {metric.value}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{metric.detail}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Challenge & Solution */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200/70">
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-2.5">
              02 / The Challenge
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {proposal.problem_statement}
            </p>
          </div>
          <div
            className="p-5 rounded-xl border"
            style={{
              backgroundColor: `${accent}08`,
              borderColor: `${accent}28`,
            }}
          >
            <h3
              className="text-xs font-mono uppercase tracking-widest mb-2.5"
              style={{ color: accent }}
            >
              03 / Proposed Solution
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {proposal.proposed_solution}
            </p>
          </div>
        </section>

        {/* Deliverables */}
        <section>
          <h2 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-4">
            04 / Key Deliverables
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {proposal.deliverables.map((item, idx) => (
              <div
                key={`${item}-${idx}`}
                className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200/70 bg-white"
              >
                <span
                  className="h-5 w-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-white"
                  style={{ backgroundColor: accent }}
                >
                  <Check className="h-3 w-3" />
                </span>
                <span className="text-sm text-slate-800 leading-snug">{item}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Timeline */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="h-4 w-4 text-slate-400" />
            <h2 className="text-xs font-mono uppercase tracking-widest text-slate-400">
              05 / Delivery Roadmap
            </h2>
          </div>
          <div className="space-y-3">
            {proposal.timeline.map((step, idx) => (
              <div
                key={`${step.phase}-${idx}`}
                className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border border-slate-200/70 bg-slate-50/50"
              >
                <div className="sm:w-40 shrink-0">
                  <span
                    className="inline-block text-[11px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded"
                    style={{ backgroundColor: `${accent}15`, color: accent }}
                  >
                    {step.phase}
                  </span>
                  <p className="text-xs text-slate-500 mt-1 font-medium">{step.duration}</p>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-900">{step.milestone}</p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing Table */}
        <section>
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-xs font-mono uppercase tracking-widest text-slate-400">
              06 / Investment Breakdown
            </h2>
            {interactivePricing && (
              <span className="text-xs text-slate-500">
                Toggle optional add-ons to customize scope
              </span>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Scope Item</th>
                  <th className="py-3 px-4 text-right hidden sm:table-cell">Qty</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {proposal.pricing_items.map((item: PricingItem) => {
                  const included = !item.optional || item.selected
                  const lineTotal = Number(item.quantity || 1) * Number(item.unit_price || 0)
                  return (
                    <tr
                      key={item.id}
                      onClick={() => item.optional && interactivePricing && onToggleOptionalItem?.(item.id)}
                      className={`transition-colors ${
                        item.optional && interactivePricing ? 'cursor-pointer hover:bg-indigo-50/40' : ''
                      } ${included ? 'bg-white' : 'bg-slate-50/70 opacity-60'}`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-start gap-3">
                          {item.optional && interactivePricing ? (
                            <input
                              type="checkbox"
                              checked={item.selected}
                              onChange={() => onToggleOptionalItem?.(item.id)}
                              onClick={(e) => e.stopPropagation()}
                              className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          ) : (
                            <CheckCircle2
                              className="h-4 w-4 mt-0.5 shrink-0"
                              style={{ color: included ? accent : '#94A3B8' }}
                            />
                          )}
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-slate-900">{item.name}</span>
                              {item.optional && (
                                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                  Optional
                                </span>
                              )}
                            </div>
                            {item.description && (
                              <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-600 tabular-nums hidden sm:table-cell">
                        {item.quantity}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(lineTotal, proposal.currency)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-900 text-white">
                  <td colSpan={2} className="py-4 px-4 text-sm font-medium">
                    Total Estimated Investment ({proposal.currency})
                  </td>
                  <td className="py-4 px-4 text-right text-lg font-semibold tabular-nums">
                    {formatCurrency(total, proposal.currency)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* Terms & Signature Record */}
        <section className="pt-4 border-t border-slate-100 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <FileText className="h-4 w-4 text-slate-400" />
              <h2 className="text-xs font-mono uppercase tracking-widest text-slate-400">
                07 / Terms &amp; Acceptance
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
              {proposal.terms}
            </p>
          </div>

          {proposal.status === 'accepted' && (proposal.accepted_signature || proposal.signature_image) && (
            <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-emerald-900">
                    Electronically Accepted &amp; Signed
                  </p>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    Signed by{' '}
                    <span className="font-medium">
                      {proposal.accepted_signature || proposal.accepted_by_name}
                    </span>{' '}
                    on {formatShortDate(proposal.accepted_at)}
                  </p>
                  {proposal.client_note && (
                    <p className="text-xs text-emerald-800 mt-2 italic">
                      Note: &ldquo;{proposal.client_note}&rdquo;
                    </p>
                  )}
                </div>
              </div>

              {proposal.signature_image ? (
                <img
                  src={proposal.signature_image}
                  alt="Client handwritten signature"
                  className="h-14 max-w-[200px] object-contain bg-white rounded-lg border border-emerald-200 px-3 py-1"
                />
              ) : (
                <p className="font-signature text-3xl text-emerald-900 pr-2">
                  {proposal.accepted_by_name || proposal.accepted_signature}
                </p>
              )}
            </div>
          )}

          {proposal.status === 'declined' && proposal.client_note && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              <span className="font-semibold">Client Feedback:</span> {proposal.client_note}
            </div>
          )}
        </section>
      </div>
    </article>
  )
}
