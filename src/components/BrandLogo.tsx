import { Sparkles } from 'lucide-react'

interface BrandLogoProps {
  dark?: boolean
  size?: 'sm' | 'md'
}

export function BrandLogo({ dark = false, size = 'md' }: BrandLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${
          size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl'
        } bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-sm shadow-indigo-500/25`}
      >
        <Sparkles className={size === 'sm' ? 'h-4 w-4' : 'h-4.5 w-4.5'} />
      </div>
      <div className="flex items-baseline gap-1">
        <span
          className={`font-semibold tracking-tight ${
            size === 'sm' ? 'text-base' : 'text-lg'
          } ${dark ? 'text-white' : 'text-slate-900'}`}
        >
          ProposalPro
        </span>
        <span className="text-[11px] font-mono font-medium uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600">
          AI
        </span>
      </div>
    </div>
  )
}
