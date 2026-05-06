'use client'

import { Card, CardHeader } from '@/components/ui/Card'
import { formatCurrency } from '@/lib/utils/formatting'
import { cn } from '@/lib/utils/cn'
import { CalendarDots } from '@phosphor-icons/react/dist/ssr'
import type { ProbabilityYearAggregate } from '@/lib/types/pipeline'

const CATEGORY_SHORT: Record<string, string> = {
  'Confirmed Revenue':   'Confirmed',
  'High Probability':    'High',
  'Moderate Probability':'Moderate',
  'Low Probability':     'Low',
}

const ACCENT: Record<string, { solid: string; light: string; text: string; countBg: string }> = {
  'Confirmed Revenue':   { solid: '#10b981', light: '#10b98133', text: 'text-emerald-600', countBg: 'bg-emerald-50 text-emerald-700' },
  'High Probability':    { solid: '#3b82f6', light: '#3b82f633', text: 'text-blue-600',    countBg: 'bg-blue-50 text-blue-700'    },
  'Moderate Probability':{ solid: '#f59e0b', light: '#f59e0b33', text: 'text-amber-600',   countBg: 'bg-amber-50 text-amber-700'  },
  'Low Probability':     { solid: '#f43f5e', light: '#f43f5e33', text: 'text-rose-500',    countBg: 'bg-rose-50 text-rose-600'    },
}

interface RevenueTimingCardProps {
  data: ProbabilityYearAggregate[]
}

export function RevenueTimingCard({ data }: RevenueTimingCardProps) {
  const totalThisYear = data.reduce((s, d) => s + d.thisYear, 0)
  const totalFuture   = data.reduce((s, d) => s + d.future,   0)
  const grandTotal    = totalThisYear + totalFuture
  const maxRowTotal   = Math.max(...data.map((d) => d.thisYear + d.future), 1)

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader
        icon={<CalendarDots size={15} weight="bold" />}
        title="Revenue Timing"
        meta={
          <div className="flex items-center gap-5 text-right">
            <div>
              <p className="text-[10px] text-slate-400">2026</p>
              <p className="text-sm font-bold text-slate-900">{formatCurrency(totalThisYear)}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Future</p>
              <p className="text-sm font-bold text-slate-900">{formatCurrency(totalFuture)}</p>
            </div>
          </div>
        }
      />

      {/* Total summary bar — 2026 vs future, all categories combined */}
      <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider -mb-2">Total pipeline split</p>
      {grandTotal > 0 && (() => {
        const thisYearPct = (totalThisYear / grandTotal) * 100
        const futurePct   = (totalFuture   / grandTotal) * 100
        const showThisLabel   = thisYearPct >= 10
        const showFutureLabel = futurePct   >= 10
        return (
          <div className="flex h-8 rounded-xl overflow-hidden bg-slate-100">
            {totalThisYear > 0 && (
              <div
                className="h-full flex items-center shrink-0 bg-violet-600"
                style={{ width: `${thisYearPct}%` }}
              >
                {showThisLabel && (
                  <span className="text-[10px] font-bold text-white px-2 truncate whitespace-nowrap">
                    {formatCurrency(totalThisYear)}
                  </span>
                )}
              </div>
            )}
            {totalFuture > 0 && (
              <div
                className="h-full flex items-center shrink-0 bg-violet-200"
                style={{ width: `${futurePct}%` }}
                title={!showFutureLabel ? `Future: ${formatCurrency(totalFuture)}` : undefined}
              >
                {showFutureLabel && (
                  <span className="text-[10px] font-bold text-violet-700 px-2 truncate whitespace-nowrap">
                    {formatCurrency(totalFuture)}
                  </span>
                )}
              </div>
            )}
          </div>
        )
      })()}

      {/* Per-category rows */}
      <div className="space-y-3 mt-1">
        {data.map((d) => {
          const rowTotal  = d.thisYear + d.future
          const scaleW    = (rowTotal / maxRowTotal) * 100
          const thisYearW = rowTotal > 0 ? (d.thisYear / rowTotal) * 100 : 0
          const futureW   = rowTotal > 0 ? (d.future   / rowTotal) * 100 : 0
          const a = ACCENT[d.category]
          // Show amount inside segment when it's wide enough (% of the full bar container)
          const showThisYearInside = (d.thisYear / maxRowTotal) * 100 >= 6
          const showFutureInside   = (d.future   / maxRowTotal) * 100 >= 6

          return (
            <div key={d.category} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded-md', a.countBg)}>
                    {d.count}
                  </span>
                  <span className={cn('text-xs font-semibold', a.text)}>
                    {CATEGORY_SHORT[d.category]}
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-700 tabular-nums">
                  {formatCurrency(rowTotal)}
                </span>
              </div>

              {/* Stacked bar — proportional to the category with the most revenue */}
              <div className="h-7 bg-slate-100 rounded-lg overflow-hidden">
                <div className="h-full flex rounded-lg overflow-hidden" style={{ width: `${scaleW}%` }}>
                  {d.thisYear > 0 && (
                    <div
                      className="h-full flex items-center shrink-0 overflow-hidden"
                      style={{ width: `${thisYearW}%`, backgroundColor: a.solid }}
                    >
                      {showThisYearInside && (
                        <span className="text-[10px] font-bold text-white px-2 truncate whitespace-nowrap">
                          {formatCurrency(d.thisYear)}
                        </span>
                      )}
                    </div>
                  )}
                  {d.future > 0 && (
                    <div
                      className="h-full flex items-center shrink-0 overflow-hidden"
                      style={{ width: `${futureW}%`, backgroundColor: a.light }}
                      title={!showFutureInside ? `Future: ${formatCurrency(d.future)}` : undefined}
                    >
                      {showFutureInside && (
                        <span
                          className="text-[10px] font-bold px-2 truncate whitespace-nowrap"
                          style={{ color: a.solid }}
                        >
                          {formatCurrency(d.future)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 pt-1 border-t border-slate-100">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 shrink-0" />
          <span className="text-[10px] text-slate-400">Solid = 2026 revenue</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-slate-200 shrink-0" />
          <span className="text-[10px] text-slate-400">Faded = future revenue</span>
        </div>
      </div>
    </Card>
  )
}
