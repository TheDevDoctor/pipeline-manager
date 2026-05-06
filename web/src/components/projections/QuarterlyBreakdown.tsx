'use client'

import { useState } from 'react'
import { CalendarBlank, CaretDown } from '@phosphor-icons/react'
import { Card, CardHeader } from '@/components/ui/Card'
import { formatCurrencyOrDash, formatCurrency } from '@/lib/utils/formatting'
import { cn } from '@/lib/utils/cn'
import type { QuarterlyBucket } from '@/lib/utils/projection-calculations'

interface Props {
  data: QuarterlyBucket[]
  target: number
}

export function QuarterlyBreakdown({ data, target }: Props) {
  const [open, setOpen] = useState(false)

  // Group by year for section headers
  const years = [...new Set(data.map(q => q.year))]

  return (
    <Card>
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full text-left"
      >
        <CardHeader
          icon={<CalendarBlank size={15} weight="bold" />}
          title="By Quarter"
          meta={
            <CaretDown
              size={12}
              className={cn('text-slate-400 transition-transform duration-200', open && 'rotate-180')}
            />
          }
        />
      </button>

      {open && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left font-medium text-slate-500 pb-2 pr-3 w-24">Quarter</th>
                <th className="text-right font-medium text-slate-500 pb-2 pr-3">Floor</th>
                <th className="text-right font-medium text-slate-500 pb-2 pr-3">Base Case</th>
                <th className="text-right font-medium text-slate-500 pb-2 pr-3">Upside</th>
                <th className="text-right font-medium text-slate-500 pb-2">Cumulative</th>
              </tr>
            </thead>
            <tbody>
              {years.map(year => {
                const yearBuckets = data.filter(q => q.year === year)
                return (
                  <>
                    <tr key={`year-${year}`}>
                      <td colSpan={5} className="pt-3 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        {year}
                      </td>
                    </tr>
                    {yearBuckets.map(bucket => {
                      const crossesTarget = bucket.cumulative >= target && (bucket.cumulative - bucket.base) < target
                      return (
                        <tr
                          key={bucket.label}
                          className={cn(
                            'hover:bg-slate-50/50 divide-y divide-slate-50',
                            crossesTarget && 'bg-emerald-50/40'
                          )}
                        >
                          <td className="py-2 pr-3">
                            <span className={cn(
                              'font-medium',
                              crossesTarget ? 'text-emerald-700' : 'text-slate-700'
                            )}>
                              {bucket.label}
                            </span>
                            {crossesTarget && (
                              <span className="ml-1.5 text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full font-semibold">
                                Crosses target
                              </span>
                            )}
                          </td>
                          <td className="text-right py-2 pr-3 text-slate-500">{formatCurrencyOrDash(bucket.conservative)}</td>
                          <td className="text-right py-2 pr-3 font-semibold text-violet-700">{formatCurrencyOrDash(bucket.base)}</td>
                          <td className="text-right py-2 pr-3 text-emerald-600">{formatCurrencyOrDash(bucket.upside)}</td>
                          <td className={cn(
                            'text-right py-2 font-semibold',
                            bucket.cumulative >= target ? 'text-emerald-600' : 'text-slate-700'
                          )}>
                            {formatCurrency(bucket.cumulative)}
                          </td>
                        </tr>
                      )
                    })}
                  </>
                )
              })}
            </tbody>
          </table>

          {data.length === 0 && (
            <p className="text-xs text-slate-400 text-center py-6">
              No projects with resolvable start and end dates for quarterly allocation.
            </p>
          )}
        </div>
      )}
    </Card>
  )
}
