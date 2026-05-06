'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils/cn'
import { formatCurrency } from '@/lib/utils/formatting'
import { CATEGORY_CONFIG } from '@/lib/constants/clients'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { CODE_TO_ISO } from '@/lib/constants/pipeline'
import type { Account, RightToWin, Market } from '@/lib/types/clients'

const RTW_CONFIG: Record<RightToWin, { label: string; className: string }> = {
  high:   { label: 'High',   className: 'bg-emerald-50 text-emerald-700' },
  medium: { label: 'Medium', className: 'bg-amber-50 text-amber-700' },
  low:    { label: 'Low',    className: 'bg-slate-50 text-slate-500' },
}

interface AccountCardProps {
  account: Account
  market: Market
  returnTo?: string
  winRate?: number | null
}

export function AccountCard({ account, market, returnTo, winRate }: AccountCardProps) {
  const categoryConfig = CATEGORY_CONFIG[account.category]
  const rtwConfig = account.rightToWin ? RTW_CONFIG[account.rightToWin] : null
  const base = `/clients/${market.code.toLowerCase()}/${account.id}`
  const href = returnTo ? `${base}?returnTo=${encodeURIComponent(returnTo)}` : base

  return (
    <Link
      href={href}
      className={cn(
        'flex flex-col gap-2.5 p-3.5 bg-white rounded-xl border border-slate-200/60',
        'shadow-[0_2px_8px_-2px_rgba(0,0,0,0.05)]',
        'hover:-translate-y-0.5 hover:shadow-[0_4px_16px_-4px_rgba(0,0,0,0.1)]',
        'transition-all duration-150',
        'min-w-[220px] max-w-[260px] shrink-0',
        'focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300',
      )}
    >
      {/* Name row */}
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900 leading-tight truncate flex-1 min-w-0">
          {account.name}
        </p>
        <span
          className="flex items-center gap-1 shrink-0 text-xs font-medium text-slate-500"
          title={market.name}
        >
          <FlagIcon iso={CODE_TO_ISO[market.code] ?? ''} />
          <span className="text-[11px]">{market.code}</span>
        </span>
      </div>

      {/* Category badge */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span
          className={cn(
            'inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium',
            categoryConfig.className
          )}
        >
          {categoryConfig.label}
        </span>
        {rtwConfig && (
          <span
            className={cn(
              'inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium',
              rtwConfig.className
            )}
          >
            {rtwConfig.label}
          </span>
        )}
      </div>

      {/* Revenue potential + win rate */}
      {(account.revenuePotentialNearUsd != null || winRate != null) && (
        <div className="flex items-baseline justify-between gap-1 pt-0.5 border-t border-slate-50">
          {account.revenuePotentialNearUsd != null ? (
            <div className="flex items-baseline gap-1">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Near-term</span>
              <span className="text-xs font-semibold text-slate-700 tabular-nums">
                {formatCurrency(account.revenuePotentialNearUsd)}
              </span>
            </div>
          ) : <span />}
          {winRate != null && (
            <span
              className={cn(
                'text-[11px] font-bold tabular-nums',
                winRate >= 40 ? 'text-emerald-600' : winRate >= 20 ? 'text-amber-500' : 'text-rose-500'
              )}
              title={`Win rate: ${winRate}%`}
            >
              {winRate}% win
            </span>
          )}
        </div>
      )}
    </Link>
  )
}
