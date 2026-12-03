import React, { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  Eraser,
  FileSignature,
  PenTool,
  Printer,
  Type,
  XCircle,
} from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { ProposalDocumentView } from '../components/ProposalDocumentView'
import { proposalService } from '../services/proposalService'
import type { Proposal } from '../types/proposal'
import { calculateProposalTotal, formatCurrency } from '../utils/format'

export function ClientPortalPage() {
  const { shareToken } = useParams<{ shareToken: string }>()
  const [proposal, setProposal] = useState<Proposal | null>(null)
  const [loading, setLoading] = useState(true)
  const [showSignModal, setShowSignModal] = useState(false)
  const [signMode, setSignMode] = useState<'type' | 'draw'>('type')
  const [signerName, setSignerName] = useState('')
  const [signature, setSignature] = useState('')
  const [clientNote, setClientNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fetchedTokenRef = useRef<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const isDrawingRef = useRef(false)
  const [hasDrawnSignature, setHasDrawnSignature] = useState(false)

  useEffect(() => {
    if (!shareToken || fetchedTokenRef.current === shareToken) return
    fetchedTokenRef.current = shareToken
    proposalService.getSharedProposal(shareToken).then((found) => {
      setProposal(found)
      if (found) {
        setSignerName(found.client_name)
        setSignature(`${found.client_name}${found.client_company ? ` — ${found.client_company}` : ''}`)
      }
      setLoading(false)
    })
  }, [shareToken])

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#0F172A'
    ctx.beginPath()
    ctx.moveTo((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY)
    isDrawingRef.current = true
  }

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    ctx.lineTo((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY)
    ctx.stroke()
    setHasDrawnSignature(true)
  }

  const endDraw = () => {
    isDrawingRef.current = false
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    setHasDrawnSignature(false)
  }

  const handleToggleOptional = (itemId: string) => {
    if (!proposal || proposal.status === 'accepted' || proposal.status === 'declined') return
    const nextItems = proposal.pricing_items.map((item) =>
      item.id === itemId ? { ...item, selected: !item.selected } : item
    )
    setProposal({
      ...proposal,
      pricing_items: nextItems,
      total_amount: calculateProposalTotal(nextItems),
    })
  }

  const handleRespond = async (e: React.FormEvent, status: 'accepted' | 'declined') => {
    e.preventDefault()
    if (!shareToken || !proposal) return
    setSubmitting(true)
    try {
      let sigImage: string | null = null
      if (status === 'accepted' && signMode === 'draw' && hasDrawnSignature && canvasRef.current) {
        sigImage = canvasRef.current.toDataURL('image/png')
      }

      const updated = await proposalService.respondToSharedProposal(
        shareToken,
        status,
        signerName || proposal.client_name,
        signature || signerName || proposal.client_name,
        proposal.pricing_items,
        clientNote.trim(),
        sigImage
      )
      setProposal(updated)
      setShowSignModal(false)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-sm text-slate-500">
        Loading shared proposal...
      </div>
    )
  }

  if (!proposal) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center px-6 text-center space-y-4">
        <BrandLogo />
        <h1 className="font-serif text-3xl text-slate-900">Proposal link not found</h1>
        <p className="text-sm text-slate-500 max-w-md">
          This share token may have expired or been removed by the sender.
        </p>
        <Link
          to="/"
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-medium"
        >
          Return to ProposalPro AI
        </Link>
      </div>
    )
  }

  const total = calculateProposalTotal(proposal.pricing_items)

  return (
    <div className="min-h-screen bg-[#FAF9F6] pb-28">
      {/* Top Client Bar */}
      <header className="no-print sticky top-0 z-30 glass-surface border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="text-xs font-medium text-slate-500 hover:text-slate-900 inline-flex items-center gap-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              ProposalPro AI
            </Link>
            <span className="text-slate-300">|</span>
            <span className="text-xs text-slate-500 hidden sm:inline">
              Client Portal · {proposal.view_count} views recorded
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Save PDF
            </button>
            {proposal.status !== 'accepted' && proposal.status !== 'declined' && (
              <button
                onClick={() => setShowSignModal(true)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <FileSignature className="h-3.5 w-3.5" />
                Accept &amp; Sign
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Proposal Document */}
      <main className="max-w-4xl mx-auto px-6 pt-8">
        <ProposalDocumentView
          proposal={proposal}
          interactivePricing={proposal.status !== 'accepted' && proposal.status !== 'declined'}
          onToggleOptionalItem={handleToggleOptional}
        />
      </main>

      {/* Bottom Sticky Action Bar */}
      <div className="no-print fixed bottom-0 inset-x-0 z-30 glass-surface border-t border-slate-200">
        <div className="max-w-4xl mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">
              Selected Investment
            </p>
            <p className="text-lg font-semibold text-slate-900 tabular-nums">
              {formatCurrency(total, proposal.currency)}
            </p>
          </div>

          {proposal.status === 'accepted' ? (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Accepted &amp; Signed by {proposal.accepted_by_name}
            </div>
          ) : proposal.status === 'declined' ? (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              <XCircle className="h-4 w-4 text-rose-600" />
              Proposal Declined
            </div>
          ) : (
            <button
              onClick={() => setShowSignModal(true)}
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-lg cursor-pointer"
            >
              <FileSignature className="h-4 w-4 text-indigo-300" />
              Approve &amp; E-Sign Proposal
            </button>
          )}
        </div>
      </div>

      {/* E-Signature Modal */}
      {showSignModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div>
              <h2 className="font-serif text-2xl text-slate-900">Accept &amp; E-Sign Proposal</h2>
              <p className="text-xs text-slate-500 mt-1">
                Confirming total investment of{' '}
                <strong className="text-slate-900">{formatCurrency(total, proposal.currency)}</strong>{' '}
                for {proposal.title}.
              </p>
            </div>

            <form onSubmit={(e) => handleRespond(e, 'accepted')} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Your Full Name
                </label>
                <input
                  type="text"
                  required
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-700">Signature Method</label>
                  <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[11px] font-medium">
                    <button
                      type="button"
                      onClick={() => setSignMode('type')}
                      className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
                        signMode === 'type' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      <Type className="h-3 w-3" /> Type
                    </button>
                    <button
                      type="button"
                      onClick={() => setSignMode('draw')}
                      className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
                        signMode === 'draw' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      <PenTool className="h-3 w-3" /> Draw
                    </button>
                  </div>
                </div>

                {signMode === 'type' ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      required
                      value={signature}
                      onChange={(e) => setSignature(e.target.value)}
                      placeholder="Full Name — Title"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                    <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                      <p className="text-[10px] font-mono uppercase text-slate-400 mb-1">
                        Signature Preview
                      </p>
                      <p className="font-signature text-3xl text-slate-900">
                        {signature || signerName || 'Your Signature'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="relative rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                      <canvas
                        ref={canvasRef}
                        width={460}
                        height={130}
                        onPointerDown={startDraw}
                        onPointerMove={moveDraw}
                        onPointerUp={endDraw}
                        onPointerLeave={endDraw}
                        className="w-full h-32 touch-none cursor-crosshair"
                      />
                      {!hasDrawnSignature && (
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                          Sign here with mouse or touch
                        </span>
                      )}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={clearCanvas}
                        className="text-[11px] text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eraser className="h-3 w-3" /> Clear pad
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Note or PO Reference (Optional)
                </label>
                <input
                  type="text"
                  value={clientNote}
                  onChange={(e) => setClientNote(e.target.value)}
                  placeholder="e.g. PO-2026-412 — Excited to kick off Monday!"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={(e) => handleRespond(e, 'declined')}
                  disabled={submitting}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  Decline
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSignModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    {submitting ? 'Signing...' : 'Confirm & Sign'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
