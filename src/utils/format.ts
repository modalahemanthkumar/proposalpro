import type { PricingItem, Proposal } from '../types/proposal'

export function calculateProposalTotal(items: PricingItem[]): number {
  return items.reduce((sum, item) => {
    if (item.optional && !item.selected) return sum
    return sum + Number(item.quantity || 1) * Number(item.unit_price || 0)
  }, 0)
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount || 0)
  } catch {
    return `$${Math.round(amount || 0).toLocaleString()}`
  }
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

export function formatRelativeTime(iso?: string | null): string {
  if (!iso) return 'Just now'
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export function proposalToMarkdown(proposal: Proposal): string {
  const total = calculateProposalTotal(proposal.pricing_items)
  const deliverablesList = proposal.deliverables.map((d) => `- ${d}`).join('\n')
  const timelineList = proposal.timeline
    .map((t) => `### ${t.phase}: ${t.milestone} (${t.duration})\n${t.description}`)
    .join('\n\n')
  const pricingRows = proposal.pricing_items
    .map((item) => {
      const tag = item.optional ? (item.selected ? ' *(Optional — Selected)*' : ' *(Optional)*') : ''
      const lineTotal = item.quantity * item.unit_price
      return `| ${item.name}${tag} | ${item.quantity} | ${formatCurrency(item.unit_price, proposal.currency)} | ${formatCurrency(lineTotal, proposal.currency)} |`
    })
    .join('\n')

  const roiSection =
    proposal.roi_metrics && proposal.roi_metrics.length > 0
      ? `\n## Projected Business Impact & ROI\n${proposal.roi_metrics
          .map((m) => `- **${m.label}:** ${m.value} (${m.detail})`)
          .join('\n')}\n`
      : ''

  return `# ${proposal.title}

**Category:** ${proposal.business_category || 'B2B Business Proposal'}  
**Prepared for:** ${proposal.client_name} (${proposal.client_company || 'Client'})  
**Prepared by:** ${proposal.sender_name || 'ProposalPro Team'} — ${proposal.sender_company || 'Firm'}  
**Valid until:** ${proposal.valid_until || '30 days'}  

---

## Executive Summary
${proposal.executive_summary}
${roiSection}
## Challenge & Opportunity
${proposal.problem_statement}

## Proposed Solution
${proposal.proposed_solution}

## Key Deliverables
${deliverablesList}

## Project Roadmap
${timelineList}

## Investment Breakdown
| Item | Qty | Unit Price | Subtotal |
| --- | ---: | ---: | ---: |
${pricingRows}

**Total Investment:** ${formatCurrency(total, proposal.currency)}

## Terms & Conditions
${proposal.terms}
`
}
