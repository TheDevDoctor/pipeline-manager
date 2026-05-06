'use client'

import { useState } from 'react'
import { SlidersHorizontal, CaretDown } from '@phosphor-icons/react'
import { Card, CardHeader } from '@/components/ui/Card'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { ALL_MARKETS } from '@/lib/utils/pipeline-calculations'
import { MARKET_META } from '@/lib/constants/pipeline'
import { DEFAULT_SCENARIO_SETTINGS, isNonDefault, type ScenarioSettings } from '@/lib/utils/projection-calculations'
import { cn } from '@/lib/utils/cn'
import type { GeographicMarket } from '@/lib/types/pipeline'

interface Props {
  settings: ScenarioSettings
  onChange: (s: ScenarioSettings) => void
}

const MARKET_MULTIPLIER_OPTIONS = [
  { label: 'Normal', value: 1.0 },
  { label: 'Growth', value: 1.15 },
  { label: 'Slowdown', value: 0.85 },
  { label: 'Contraction', value: 0.7 },
]

export function ScenarioControls({ settings, onChange }: Props) {
  const [marketsExpanded, setMarketsExpanded] = useState(false)
  const nonDefault = isNonDefault(settings)
  const anyMarketNonDefault = ALL_MARKETS.some(m => settings.marketConditions[m] !== 1.0)

  const setVar = (v: number) => onChange({ ...settings, variableRealisationPct: v })
  const setWR = (v: number) => onChange({ ...settings, winRateAdjustmentPct: v })
  const setTH = (v: 12 | 24) => onChange({ ...settings, timeHorizonMonths: v })
  const setMarket = (market: GeographicMarket, mult: number) =>
    onChange({ ...settings, marketConditions: { ...settings.marketConditions, [market]: mult } })
  const resetAll = () => onChange(DEFAULT_SCENARIO_SETTINGS)
  const resetMarkets = () =>
    onChange({
      ...settings,
      marketConditions: Object.fromEntries(ALL_MARKETS.map(m => [m, 1.0])) as Record<GeographicMarket, number>,
    })

  const wrSign = settings.winRateAdjustmentPct > 0 ? '+' : ''
  const wrColor = settings.winRateAdjustmentPct > 0
    ? 'text-emerald-600'
    : settings.winRateAdjustmentPct < 0
      ? 'text-rose-600'
      : 'text-slate-500'

  return (
    <Card>
      <CardHeader
        icon={<SlidersHorizontal size={15} weight="bold" />}
        title="Scenario Levers"
        meta={
          nonDefault ? (
            <button
              onClick={resetAll}
              className="text-xs text-violet-600 hover:text-violet-800 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/20"
            >
              Reset
            </button>
          ) : undefined
        }
      />

      <div className="mt-5 space-y-5">
        {/* Variable Revenue Realisation */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-slate-600">Variable Revenue</label>
            <span className="text-xs font-semibold text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full">
              {settings.variableRealisationPct}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={settings.variableRealisationPct}
            onChange={e => setVar(parseInt(e.target.value, 10))}
            title="Percentage of maximum variable/success-fee revenue assumed across all deals"
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-slate-200 accent-violet-600"
          />
          <div className="grid grid-cols-3 text-[10px] text-slate-400 px-[8px]">
            <span>0%</span>
            <span className="text-center">50%</span>
            <span className="text-right">100%</span>
          </div>
        </div>

        {/* Win Rate Adjustment */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-slate-600">Win Rate Adjustment</label>
            <span className={`text-xs font-semibold ${wrColor} bg-slate-50 px-2 py-0.5 rounded-full`}>
              {wrSign}{settings.winRateAdjustmentPct}%
            </span>
          </div>
          <input
            type="range"
            min={-30}
            max={30}
            step={5}
            value={settings.winRateAdjustmentPct}
            onChange={e => setWR(parseInt(e.target.value, 10))}
            title="Shifts all non-confirmed probability percentages up or down"
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-slate-200 accent-violet-600"
          />
          <div className="grid grid-cols-3 text-[10px] text-slate-400 px-[8px]">
            <span>-30%</span>
            <span className="text-center">0%</span>
            <span className="text-right">+30%</span>
          </div>
        </div>

        {/* Time Horizon */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-slate-600">Year View</label>
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 text-xs font-medium">
            {([
              { months: 12 as const, label: `${new Date().getFullYear()} only` },
              { months: 24 as const, label: `${new Date().getFullYear()} + ${new Date().getFullYear() + 1}` },
            ]).map(({ months, label }) => (
              <button
                key={months}
                onClick={() => setTH(months)}
                className={cn(
                  'flex-1 py-1.5 rounded-md transition-colors',
                  settings.timeHorizonMonths === months
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Market Conditions — collapsible */}
        <div className="border border-slate-100 rounded-xl overflow-hidden">
          <button
            onClick={() => setMarketsExpanded(v => !v)}
            className="w-full flex items-center justify-between px-3 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <span>Market Conditions</span>
            <div className="flex items-center gap-2">
              {anyMarketNonDefault && (
                <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-semibold">
                  Adjusted
                </span>
              )}
              <CaretDown
                size={12}
                className={cn('transition-transform duration-200', marketsExpanded && 'rotate-180')}
              />
            </div>
          </button>
          {marketsExpanded && (
            <div className="px-3 pb-3 space-y-2 border-t border-slate-100 pt-2">
              {anyMarketNonDefault && (
                <button
                  onClick={resetMarkets}
                  className="text-[10px] text-violet-600 hover:text-violet-800 font-medium"
                >
                  Reset all markets
                </button>
              )}
              {ALL_MARKETS.map(market => {
                const { iso, code } = MARKET_META[market]
                const currentMult = settings.marketConditions[market] ?? 1.0
                return (
                  <div key={market} className="flex items-center gap-2">
                    <FlagIcon iso={iso} size="1em" />
                    <span className="text-[11px] font-medium text-slate-600 w-8 shrink-0">{code}</span>
                    <select
                      value={currentMult}
                      onChange={e => setMarket(market, parseFloat(e.target.value))}
                      className={cn(
                        'flex-1 text-xs py-1 px-2 rounded-lg border border-slate-200 bg-white',
                        'focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300',
                        currentMult !== 1.0 && 'border-amber-300 text-amber-700'
                      )}
                    >
                      {MARKET_MULTIPLIER_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label} ({opt.value}×)
                        </option>
                      ))}
                    </select>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
