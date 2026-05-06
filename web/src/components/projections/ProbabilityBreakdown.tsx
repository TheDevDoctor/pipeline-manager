'use client'

import { useState } from 'react'
import { ChartDonut, CaretDown } from '@phosphor-icons/react'
import { Card, CardHeader } from '@/components/ui/Card'
import { formatCurrencyOrDash } from '@/lib/utils/formatting'
import { PROB_CONFIG } from '@/lib/constants/pipeline'
import { cn } from '@/lib/utils/cn'
import type { ProbabilityCategory } from '@/lib/types/pipeline'
import type { ScenarioTotals, ScenarioSettings } from '@/lib/utils/projection-calculations'

interface Props {
  data: Record<ProbabilityCategory, ScenarioTotals>
  settings: ScenarioSettings
}

const PROB_CATEGORIES: ProbabilityCategory[] = [
  'Confirmed Revenue',
  'High Probability',
  'Moderate Probability',
  'Low Probability',
]

export function ProbabilityBreakdown({ data, settings }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <Card>
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full text-left"
      >
        <CardHeader
          icon={<ChartDonut size={15} weight="bold" />}
          title="By Probability Tier"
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
                <th className="text-left font-medium text-slate-500 pb-2 pr-3">Category</th>
                <th className="text-right font-medium text-slate-500 pb-2 pr-3">Floor</th>
                <th className="text-right font-medium text-slate-500 pb-2 pr-3">Base</th>
                <th className="text-right font-medium text-slate-500 pb-2">Upside</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {PROB_CATEGORIES.map(cat => {
                const cfg = PROB_CONFIG[cat]
                const totals = data[cat]
                return (
                  <tr key={cat} className="hover:bg-slate-50/50">
                    <td className="py-2 pr-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${cfg.bgColor} ${cfg.textColor}`}>
                        {cfg.label}
                      </span>
                    </td>
                    <td className="text-right py-2 pr-3 text-slate-600">{formatCurrencyOrDash(totals.conservative)}</td>
                    <td className={`text-right py-2 pr-3 font-semibold ${cfg.textColor}`}>{formatCurrencyOrDash(totals.base)}</td>
                    <td className="text-right py-2 text-slate-500">{formatCurrencyOrDash(totals.upside)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {settings.winRateAdjustmentPct !== 0 && (
            <p className="mt-3 text-[10px] text-slate-400 bg-slate-50 rounded-lg px-3 py-2">
              Win rate adjustment of {settings.winRateAdjustmentPct > 0 ? '+' : ''}{settings.winRateAdjustmentPct}% applied to all non-confirmed probabilities.
            </p>
          )}
        </div>
      )}
    </Card>
  )
}
