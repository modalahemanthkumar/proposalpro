import type { ProposalStatus } from '../types/proposal'

const STATUS_STYLES: Record<ProposalStatus, { label: string; classes: string; dot: string }> = {
  draft: {
    label: 'Draft',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  },
  sent: {
    label: 'Sent',
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-500',
  },
  viewed: {
    label: 'Viewed',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
  },
  accepted: {
    label: 'Accepted',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  declined: {
    label: 'Declined',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
  },
}

export function StatusBadge({ status }: { status: ProposalStatus }) {
  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.draft
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}
