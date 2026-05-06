import { cn } from '@/lib/utils/cn'
import { formatCurrency } from '@/lib/utils/formatting'
import type { PipelineStage, ProbabilityCategory } from '@/lib/types/pipeline'
import { ACTIVE_STAGES, ACTIVE_STAGE_SHORT, PROB_CONFIG } from '@/lib/constants/pipeline'

// ─── Local config ─────────────────────────────────────────────────────────────

const OUTCOME_CONFIG: Partial<Record<PipelineStage, { label: string; className: string; segColor: string }>> = {
  'Project Won':           { label: 'Won',     className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80', segColor: 'bg-emerald-400' },
  'Project Lost':          { label: 'Lost',    className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80',         segColor: 'bg-rose-300'    },
  'RfP Delayed/Cancelled': { label: 'Delayed', className: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200/80',   segColor: 'bg-orange-300'  },
}


// ─── StageCell ────────────────────────────────────────────────────────────────

export function StageCell({ stage }: { stage: PipelineStage }) {
  const outcome = OUTCOME_CONFIG[stage]

  if (outcome) {
    return (
      <div className="flex flex-col gap-1.5 min-w-[130px]">
        <div className="flex gap-0.5">
          {ACTIVE_STAGES.map((_, i) => (
            <div key={i} className={cn('h-1 flex-1 rounded-full', outcome.segColor)} />
          ))}
        </div>
        <span className={cn('inline-flex w-fit items-center px-1.5 py-0.5 rounded text-[11px] font-semibold', outcome.className)}>
          {outcome.label}
        </span>
      </div>
    )
  }

  const idx = ACTIVE_STAGES.indexOf(stage)
  return (
    <div className="flex flex-col gap-1.5 min-w-[130px]">
      <div className="flex gap-0.5">
        {ACTIVE_STAGES.map((_, i) => (
          <div
            key={i}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors',
              i < idx ? 'bg-violet-300' : i === idx ? 'bg-violet-600' : 'bg-slate-100'
            )}
          />
        ))}
      </div>
      <span className="text-[11px] font-medium text-slate-600 leading-none">{ACTIVE_STAGE_SHORT[stage]}</span>
    </div>
  )
}

// ─── ProbCell ─────────────────────────────────────────────────────────────────

export function ProbCell({ category, pct }: { category: ProbabilityCategory; pct: number }) {
  const c = PROB_CONFIG[category]
  return (
    <div className="flex items-center gap-2">
      <span className={cn('text-sm font-bold tabular-nums w-9 shrink-0', c.textColor)}>{pct}%</span>
      <span className={cn('inline-flex px-1.5 py-0.5 rounded text-[11px] font-semibold', c.bgColor, c.textColor)}>
        {c.label}
      </span>
    </div>
  )
}

// ─── RevenueCell ──────────────────────────────────────────────────────────────

export function RevenueCell({ fixed, variable }: { fixed: number; variable: number }) {
  return (
    <div className="space-y-0.5 min-w-[108px]">
      <div className="flex items-baseline gap-1.5">
        <span className="text-[10px] font-semibold text-slate-400 w-3.5 shrink-0 cursor-default" title="Fixed revenue">F</span>
        <span className="text-sm font-semibold text-slate-800 tabular-nums">{formatCurrency(fixed)}</span>
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-[10px] font-semibold text-slate-400 w-3.5 shrink-0 cursor-default" title="Variable revenue (max)">V</span>
        <span className={cn('text-sm font-semibold tabular-nums', variable > 0 ? 'text-slate-800' : 'text-slate-300')}>
          {variable > 0 ? formatCurrency(variable) : '—'}
        </span>
      </div>
    </div>
  )
}
