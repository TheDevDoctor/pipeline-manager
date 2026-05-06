'use client'

import { Card, CardHeader } from '@/components/ui/Card'
import { formatCurrency } from '@/lib/utils/formatting'
import { cn } from '@/lib/utils/cn'
import { ChartBar } from '@phosphor-icons/react/dist/ssr'
import type { ProbabilityYearAggregate } from '@/lib/types/pipeline'

const CATEGORY_SHORT: Record<string, string> = {
  'Confirmed Revenue': 'Confirmed',
  'High Probability': 'High',
  'Moderate Probability': 'Moderate',
  'Low Probability': 'Low',
}

// Lighter "future" shade per category
const FUTURE_COLOR: Record<string, string> = {
  'Confirmed Revenue': 'bg-emerald-200',
  'High Probability': 'bg-blue-200',
  'Moderate Probability': 'bg-amber-200',
  'Low Probability': 'bg-rose-200',
}

const THIS_YEAR_COLOR: Record<string, string> = {
  'Confirmed Revenue': 'bg-emerald-500',
  'High Probability': 'bg-blue-500',
  'Moderate Probability': 'bg-amber-400',
  'Low Probability': 'bg-rose-400',
}

const TEXT_COLOR: Record<string, string> = {
  'Confirmed Revenue': 'text-emerald-600',
  'High Probability': 'text-blue-600',
  'Moderate Probability': 'text-amber-600',
  'Low Probability': 'text-rose-500',
}

const COUNT_BG: Record<string, string> = {
  'Confirmed Revenue': 'bg-emerald-50 text-emerald-700',
  'High Probability': 'bg-blue-50 text-blue-700',
  'Moderate Probability': 'bg-amber-50 text-amber-700',
  'Low Probability': 'bg-rose-50 text-rose-600',
}

interface ProbabilityBreakdownProps {
  data: ProbabilityYearAggregate[]
}

export function ProbabilityBreakdown({ data }: ProbabilityBreakdownProps) {
  const maxTotal = Math.max(...data.map((d) => d.total), 1)

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader
        icon={<ChartBar size={15} weight="bold" />}
        title="Pipeline by Probability"
        meta={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-sm bg-slate-400 shrink-0" />
              <span className="text-[10px] text-slate-400">2026</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-sm bg-slate-200 shrink-0" />
              <span className="text-[10px] text-slate-400">Future</span>
            </div>
          </div>
        }
      />

      <div className="space-y-3">
        {data.map((d) => {
          const scaleWidth = (d.total / maxTotal) * 100
          const thisYearWidth = d.total > 0 ? (d.thisYear / d.total) * 100 : 0
          const futureWidth = d.total > 0 ? (d.future / d.total) * 100 : 0

          return (
            <div key={d.category} className="space-y-1">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'inline-flex items-center justify-center rounded-md text-[10px] font-bold px-1.5 py-0.5 shrink-0',
                      COUNT_BG[d.category]
                    )}
                  >
                    {d.count}
                  </span>
                  <span className={cn('text-xs font-semibold', TEXT_COLOR[d.category])}>
                    {CATEGORY_SHORT[d.category]}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-right">
                  <span className="text-[10px] text-slate-400 tabular-nums">
                    {formatCurrency(d.thisYear)} · {formatCurrency(d.future)}
                  </span>
                  <span className="text-xs font-semibold text-slate-800 tabular-nums">
                    {formatCurrency(d.total)}
                  </span>
                </div>
              </div>
              <div className="h-4 bg-slate-100 rounded-lg overflow-hidden">
                <div
                  className="h-full flex rounded-lg overflow-hidden transition-all duration-700 ease-out"
                  style={{ width: `${scaleWidth}%` }}
                >
                  {d.thisYear > 0 && (
                    <div
                      className={cn('h-full', THIS_YEAR_COLOR[d.category])}
                      style={{ width: `${thisYearWidth}%` }}
                      title={`2026: ${formatCurrency(d.thisYear)}`}
                    />
                  )}
                  {d.future > 0 && (
                    <div
                      className={cn('h-full', FUTURE_COLOR[d.category])}
                      style={{ width: `${futureWidth}%` }}
                      title={`Future: ${formatCurrency(d.future)}`}
                    />
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
