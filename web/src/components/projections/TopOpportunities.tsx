'use client'

import { useState } from 'react'
import { Warning, CaretDown, CaretUpDown } from '@phosphor-icons/react'
import { Card, CardHeader } from '@/components/ui/Card'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { formatCurrencyOrDash } from '@/lib/utils/formatting'
import { MARKET_META, PROB_CONFIG } from '@/lib/constants/pipeline'
import { cn } from '@/lib/utils/cn'
import type { TopOpportunity } from '@/lib/utils/projection-calculations'

interface Props {
  opportunities: TopOpportunity[]
}

type SortKey = 'baseRevenue' | 'atRiskRevenue'

export function TopOpportunities({ opportunities }: Props) {
  const [open, setOpen] = useState(false)
  const [sortBy, setSortBy] = useState<SortKey>('baseRevenue')

  const sorted = [...opportunities].sort((a, b) => b[sortBy] - a[sortBy])

  return (
    <Card>
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full text-left"
      >
        <CardHeader
          icon={<Warning size={15} weight="bold" />}
          title="Top Opportunities"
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
                <th className="text-left font-medium text-slate-500 pb-2 pr-3">Opportunity</th>
                <th className="text-left font-medium text-slate-500 pb-2 pr-3">Market</th>
                <th className="text-left font-medium text-slate-500 pb-2 pr-3">Probability</th>
                <th
                  className="text-right font-medium text-slate-500 pb-2 pr-3 cursor-pointer hover:text-violet-600 select-none"
                  onClick={() => setSortBy('baseRevenue')}
                >
                  <span className={cn('flex items-center justify-end gap-1', sortBy === 'baseRevenue' && 'text-violet-600')}>
                    Base Revenue
                    <CaretUpDown size={10} />
                  </span>
                </th>
                <th
                  className="text-right font-medium text-slate-500 pb-2 cursor-pointer hover:text-amber-600 select-none"
                  onClick={() => setSortBy('atRiskRevenue')}
                >
                  <span className={cn('flex items-center justify-end gap-1', sortBy === 'atRiskRevenue' && 'text-amber-600')}>
                    Upside Gap
                    <CaretUpDown size={10} />
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {sorted.map(opp => {
                const { iso, code } = MARKET_META[opp.location]
                const probCfg = PROB_CONFIG[opp.probabilityCategory]
                return (
                  <tr key={opp.id} className="hover:bg-slate-50/50">
                    <td className="py-2 pr-3">
                      <div className="font-medium text-slate-800 truncate max-w-[180px]">{opp.name}</div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[180px]">{opp.client}</div>
                    </td>
                    <td className="py-2 pr-3">
                      <div className="flex items-center gap-1">
                        <FlagIcon iso={iso} size="1em" />
                        <span className="font-medium text-slate-600">{code}</span>
                      </div>
                    </td>
                    <td className="py-2 pr-3">
                      <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${probCfg.bgColor} ${probCfg.textColor}`}>
                        {opp.estimatedProbabilityPct}%
                      </span>
                    </td>
                    <td className="text-right py-2 pr-3 font-semibold text-violet-700">
                      {formatCurrencyOrDash(opp.baseRevenue)}
                    </td>
                    <td className="text-right py-2">
                      <span className={cn(
                        'text-amber-700 font-medium',
                        opp.atRiskRevenue === 0 && 'text-slate-300'
                      )}>
                        {opp.atRiskRevenue > 0 ? '+' : ''}{formatCurrencyOrDash(opp.atRiskRevenue)}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {opportunities.length === 0 && (
            <p className="text-xs text-slate-400 text-center py-6">No active opportunities.</p>
          )}
        </div>
      )}
    </Card>
  )
}
