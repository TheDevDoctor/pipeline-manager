'use client'

import { ChartBar, SlidersHorizontal, TrendUp } from '@phosphor-icons/react'
import { Card, CardHeader } from '@/components/ui/Card'
import { formatCurrency } from '@/lib/utils/formatting'
import type { ScenarioResult } from '@/lib/utils/projection-calculations'
import type { RegionFilter } from '@/lib/types/pipeline'

interface Props {
  results: ScenarioResult
  target: number
  region: RegionFilter
}

interface ScenarioCardProps {
  label: string
  description: string
  value: number
  target: number
  icon: React.ReactNode
  accent: 'slate' | 'violet' | 'emerald'
  projectCount?: number
}

function ScenarioCard({ label, description, value, target, icon, accent, projectCount }: ScenarioCardProps) {
  const delta = value - target
  const pct = Math.min(value / target, 1.05) * 100

  const accentMap = {
    slate: {
      number: 'text-slate-800',
      bar: 'bg-slate-500',
      border: '',
    },
    violet: {
      number: 'text-violet-700',
      bar: 'bg-violet-600',
      border: 'border-l-4 border-violet-300',
    },
    emerald: {
      number: 'text-emerald-700',
      bar: 'bg-emerald-500',
      border: '',
    },
  }

  const { number: numberColor, bar: barColor, border } = accentMap[accent]

  return (
    <Card className={border}>
      <CardHeader
        icon={icon}
        title={label}
        meta={
          projectCount !== undefined ? (
            <span className="text-xs text-slate-400">{projectCount} deals</span>
          ) : undefined
        }
      />
      <div className="mt-4 space-y-3">
        <div className={`text-3xl font-bold tracking-tighter ${numberColor}`}>
          {formatCurrency(value)}
        </div>

        {/* Progress bar vs target */}
        <div className="space-y-1">
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-500 ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">vs {formatCurrency(target)} target</span>
            <span className={`text-xs font-semibold ${delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {delta >= 0 ? '+' : ''}{formatCurrency(delta)}
            </span>
          </div>
        </div>
      </div>
      <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">{description}</p>
    </Card>
  )
}

export function ForecastSummaryCards({ results, target }: Props) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <ScenarioCard
        label="Floor"
        description="Confirmed deals only — fixed revenue, no adjustments. The absolute minimum you can bank on."
        value={results.conservative}
        target={target}
        icon={<ChartBar size={15} weight="bold" />}
        accent="slate"
      />
      <ScenarioCard
        label="Base Case"
        description="All pipeline weighted by win probability, with your lever adjustments applied."
        value={results.base}
        target={target}
        icon={<SlidersHorizontal size={15} weight="bold" />}
        accent="violet"
      />
      <ScenarioCard
        label="Upside"
        description="Optimistic ceiling — win rates 15% higher than estimated, full variable delivery."
        value={results.upside}
        target={target}
        icon={<TrendUp size={15} weight="bold" />}
        accent="emerald"
      />
    </div>
  )
}
