'use client'

import { useState } from 'react'
import { MapPin, CaretDown } from '@phosphor-icons/react'
import { Card, CardHeader } from '@/components/ui/Card'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { formatCurrencyOrDash } from '@/lib/utils/formatting'
import { ALL_MARKETS } from '@/lib/utils/pipeline-calculations'
import { MARKET_META } from '@/lib/constants/pipeline'
import { cn } from '@/lib/utils/cn'
import type { GeographicMarket } from '@/lib/types/pipeline'
import type { ScenarioTotals, ScenarioSettings } from '@/lib/utils/projection-calculations'

interface Props {
  data: Record<GeographicMarket, ScenarioTotals>
  settings: ScenarioSettings
}

const MARKET_MULTIPLIER_LABELS: Record<number, string> = {
  1.15: 'Growth',
  0.85: 'Slowdown',
  0.7: 'Contraction',
}

export function MarketBreakdown({ data, settings }: Props) {
  const [open, setOpen] = useState(true)

  return (
    <Card>
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full text-left"
      >
        <CardHeader
          icon={<MapPin size={15} weight="bold" />}
          title="By Market"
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
                <th className="text-left font-medium text-slate-500 pb-2 pr-3">Market</th>
                <th className="text-right font-medium text-slate-500 pb-2 pr-3">Floor</th>
                <th className="text-right font-medium text-slate-500 pb-2 pr-3">Base</th>
                <th className="text-right font-medium text-slate-500 pb-2">Upside</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {ALL_MARKETS.map(market => {
                const { iso, code } = MARKET_META[market]
                const totals = data[market]
                const mult = settings.marketConditions[market] ?? 1.0
                const multLabel = MARKET_MULTIPLIER_LABELS[mult]
                return (
                  <tr key={market} className="hover:bg-slate-50/50">
                    <td className="py-2 pr-3">
                      <div className="flex items-center gap-1.5">
                        <FlagIcon iso={iso} size="1em" />
                        <span className="font-medium text-slate-700">{code}</span>
                        {multLabel && (
                          <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-semibold ml-1">
                            {multLabel}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="text-right py-2 pr-3 text-slate-600">{formatCurrencyOrDash(totals.conservative)}</td>
                    <td className="text-right py-2 pr-3 font-semibold text-violet-700">{formatCurrencyOrDash(totals.base)}</td>
                    <td className="text-right py-2 text-emerald-600">{formatCurrencyOrDash(totals.upside)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
