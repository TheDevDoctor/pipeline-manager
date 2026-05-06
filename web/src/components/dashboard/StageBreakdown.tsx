'use client'

import { Card, CardHeader } from '@/components/ui/Card'
import { formatCurrency } from '@/lib/utils/formatting'
import { cn } from '@/lib/utils/cn'
import { FunnelSimple } from '@phosphor-icons/react/dist/ssr'
import type { StageAggregate, PipelineStage } from '@/lib/types/pipeline'

const STAGE_ORDER: PipelineStage[] = [
  'Exploratory Discussions',
  'Proposal Under Development',
  'Proposal Submitted',
  'Invited to Pitch',
  'Project Won',
]

const STAGE_SHORT: Record<string, string> = {
  'Exploratory Discussions':    'Exploratory',
  'Proposal Under Development': 'Proposal Dev',
  'Proposal Submitted':         'Submitted',
  'Invited to Pitch':           'Invited to Pitch',
  'Project Won':                'Won',
}

// Tailwind bg class for the stepper strip and bar fill
const STAGE_BAR_CLASS: Record<string, string> = {
  'Exploratory Discussions':    'bg-slate-200',
  'Proposal Under Development': 'bg-violet-200',
  'Proposal Submitted':         'bg-violet-400',
  'Invited to Pitch':           'bg-violet-600',
  'Project Won':                'bg-emerald-500',
}

// Text colour inside the bar — light bars get dark text, dark bars get white
const STAGE_BAR_TEXT: Record<string, string> = {
  'Exploratory Discussions':    'text-slate-500',
  'Proposal Under Development': 'text-violet-700',
  'Proposal Submitted':         'text-violet-900',
  'Invited to Pitch':           'text-white',
  'Project Won':                'text-white',
}

const STAGE_COUNT_COLOR: Record<string, string> = {
  'Exploratory Discussions':    'bg-slate-100 text-slate-500',
  'Proposal Under Development': 'bg-violet-50 text-violet-600',
  'Proposal Submitted':         'bg-violet-100 text-violet-700',
  'Invited to Pitch':           'bg-violet-600 text-white',
  'Project Won':                'bg-emerald-50 text-emerald-700',
}

interface StageBreakdownProps {
  data: StageAggregate[]
}

export function StageBreakdown({ data }: StageBreakdownProps) {
  const maxRevenue = Math.max(...data.map((d) => d.revenueUSD), 1)
  const dataMap    = new Map(data.map((d) => [d.stage, d]))
  // Always show all 5 stages regardless of whether they have data
  const activeStages = STAGE_ORDER

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader icon={<FunnelSimple size={15} weight="bold" />} title="Pipeline by Stage" />

      {/* Stepper */}
      <div className="flex gap-1.5">
        {STAGE_ORDER.map((stage) => (
          <div key={stage} className="flex-1 flex flex-col gap-1.5">
            <div className={cn('h-1.5 w-full rounded-full', dataMap.has(stage) ? STAGE_BAR_CLASS[stage] : 'bg-slate-100')} />
            <span className="text-[9px] font-medium text-slate-400 leading-tight hidden sm:block">
              {STAGE_SHORT[stage]}
            </span>
          </div>
        ))}
      </div>

      {/* Stage rows — tall bars with amount inside, matching Revenue Timing style */}
      <div className="space-y-3 mt-1">
        {activeStages.map((stage) => {
          const d = dataMap.get(stage) ?? { count: 0, revenueUSD: 0, stage }
          const barWidth = (d.revenueUSD / maxRevenue) * 100
          const showLabel = barWidth >= 10

          return (
            <div key={stage} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={cn('inline-flex items-center justify-center rounded-md text-[10px] font-bold px-1.5 py-0.5 shrink-0', STAGE_COUNT_COLOR[stage])}>
                    {d.count}
                  </span>
                  <span className="text-xs font-semibold text-slate-600 truncate">{STAGE_SHORT[stage]}</span>
                </div>
                <span className="text-xs font-semibold text-slate-800 shrink-0 tabular-nums">
                  {formatCurrency(d.revenueUSD)}
                </span>
              </div>
              <div className="h-7 bg-slate-100 rounded-lg overflow-hidden">
                <div
                  className={cn('h-full flex items-center rounded-lg transition-all duration-700 ease-out', STAGE_BAR_CLASS[stage])}
                  style={{ width: `${barWidth}%` }}
                >
                  {showLabel && (
                    <span className={cn('text-[10px] font-bold px-2 truncate whitespace-nowrap', STAGE_BAR_TEXT[stage])}>
                      {formatCurrency(d.revenueUSD)}
                    </span>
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
