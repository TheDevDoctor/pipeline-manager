'use client'

import { Card, CardHeader } from '@/components/ui/Card'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { cn } from '@/lib/utils/cn'
import { formatCurrency } from '@/lib/utils/formatting'
import { Globe } from '@phosphor-icons/react/dist/ssr'
import type { MarketProbabilityAggregate } from '@/lib/types/pipeline'

interface MarketBreakdownProps {
  data: MarketProbabilityAggregate[]
}

export function MarketBreakdown({ data }: MarketBreakdownProps) {
  const maxTotal = Math.max(...data.map((d) => d.total), 1)

  // Show a label if the segment is >= 20% of its own bar AND the bar is >= 8% of the widest bar.
  // This handles small-total markets where segments are visually wide within their bar.
  const canLabel = (amount: number, marketTotal: number) =>
    amount / marketTotal >= 0.15 && (marketTotal / maxTotal) * 100 >= 8

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader
        icon={<Globe size={15} weight="bold" />}
        title="Pipeline by Market"
        meta={
          <div className="flex items-center gap-4">
            {[
              { label: 'Confirmed', color: 'bg-emerald-500' },
              { label: 'High',      color: 'bg-blue-500'    },
              { label: 'Moderate',  color: 'bg-amber-400'   },
              { label: 'Low',       color: 'bg-rose-400'    },
            ].map(({ label, color }) => (
              <div key={label} className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-sm ${color} shrink-0`} />
                <span className="text-[10px] text-slate-400">{label}</span>
              </div>
            ))}
            <span className="text-[10px] text-slate-400 pl-2 border-l border-slate-100">Win Rate</span>
          </div>
        }
      />

      <div className="space-y-3">
        {data.map((market) => {
          const scaleWidth = market.total > 0 ? (market.total / maxTotal) * 100 : 0

          const segments = [
            { key: 'confirmed', amount: market.confirmed, bg: 'bg-emerald-500' },
            { key: 'high',      amount: market.high,      bg: 'bg-blue-500'    },
            { key: 'moderate',  amount: market.moderate,  bg: 'bg-amber-400'   },
            { key: 'low',       amount: market.low,       bg: 'bg-rose-400'    },
          ]

          return (
            <div key={market.market} className="flex items-center gap-3">
              {/* Flag + code */}
              <div className="w-14 shrink-0 flex items-center gap-1.5">
                <FlagIcon iso={market.iso} size="1.1em" />
                <span className="text-xs font-semibold text-slate-600">{market.code}</span>
              </div>

              {/* Count badge */}
              <span className="text-[10px] font-bold text-slate-400 w-5 text-center shrink-0">
                {market.count}
              </span>

              {/* Stacked bar */}
              <div className="flex-1 h-7 bg-slate-100 rounded-lg overflow-hidden">
                {market.total > 0 ? (
                  <div
                    className="h-full flex rounded-lg overflow-hidden transition-all duration-700 ease-out"
                    style={{ width: `${scaleWidth}%` }}
                  >
                    {segments.map(({ key, amount, bg }) =>
                      amount > 0 ? (
                        <div
                          key={key}
                          className={`h-full flex items-center shrink-0 ${bg}`}
                          style={{ width: `${(amount / market.total) * 100}%` }}
                          title={formatCurrency(amount)}
                        >
                          {canLabel(amount, market.total) && (
                            <span className="text-[10px] font-bold text-white px-2 truncate whitespace-nowrap">
                              {formatCurrency(amount)}
                            </span>
                          )}
                        </div>
                      ) : null
                    )}
                  </div>
                ) : (
                  <div className="h-full flex items-center px-2">
                    <span className="text-[10px] text-slate-300 font-medium">—</span>
                  </div>
                )}
              </div>

              {/* Total (right-aligned) */}
              <span className="text-xs font-semibold text-slate-800 tabular-nums w-16 text-right shrink-0">
                {market.total > 0 ? formatCurrency(market.total) : '—'}
              </span>

              {/* Win rate badge */}
              <span
                className={cn(
                  'text-[11px] font-bold tabular-nums w-12 text-right shrink-0',
                  market.winRate == null  ? 'text-slate-300'
                  : market.winRate >= 40  ? 'text-emerald-600'
                  : market.winRate >= 20  ? 'text-amber-500'
                                          : 'text-rose-500'
                )}
                title={
                  market.decidedCount > 0
                    ? `${market.wonCount} won of ${market.decidedCount} decided`
                    : 'No decided deals'
                }
              >
                {market.winRate != null ? `${market.winRate}%` : '—'}
              </span>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
