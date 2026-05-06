'use client'

import { cn } from '@/lib/utils/cn'
import { ACTIVE_STAGES, ACTIVE_STAGE_SHORT } from '@/lib/constants/pipeline'

const PIPELINE_STAGES = ACTIVE_STAGES.map((value) => ({ value, label: ACTIVE_STAGE_SHORT[value] }))

const EXIT_STAGES = [
  {
    value: 'Project Won',
    label: 'Won',
    on: 'bg-emerald-500 border-emerald-500 text-white',
    off: 'bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50/60',
  },
  {
    value: 'Project Lost',
    label: 'Lost',
    on: 'bg-rose-500 border-rose-500 text-white',
    off: 'bg-white border-rose-200 text-rose-700 hover:bg-rose-50/60',
  },
  {
    value: 'RfP Delayed/Cancelled',
    label: 'Delayed / Cancelled',
    on: 'bg-amber-500 border-amber-500 text-white',
    off: 'bg-white border-amber-200 text-amber-700 hover:bg-amber-50/60',
  },
]

export function StageSelector({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto min-w-0 pb-0.5">
      {/* Active pipeline stages — connected segmented control */}
      <div className="flex items-stretch shrink-0">
        {PIPELINE_STAGES.map((stage, i) => {
          const isSelected = value === stage.value
          const isFirst = i === 0
          const isLast = i === PIPELINE_STAGES.length - 1
          return (
            <button
              key={stage.value}
              type="button"
              onClick={() => onChange(stage.value)}
              className={cn(
                'px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap relative focus:outline-none',
                !isFirst && '-ml-px',
                isFirst ? 'rounded-l-lg' : '',
                isLast ? 'rounded-r-lg' : '',
                isSelected
                  ? 'bg-slate-800 border-slate-800 text-white z-10'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:z-[5]'
              )}
            >
              {stage.label}
            </button>
          )
        })}
      </div>

      {/* Separator */}
      <div className="h-5 w-px bg-slate-200 flex-shrink-0" />

      {/* Exit outcomes — semantic coloured individual buttons */}
      <div className="flex items-center gap-1.5 shrink-0">
        {EXIT_STAGES.map((stage) => {
          const isSelected = value === stage.value
          return (
            <button
              key={stage.value}
              type="button"
              onClick={() => onChange(stage.value)}
              className={cn(
                'px-3 py-1.5 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap focus:outline-none',
                isSelected ? stage.on : stage.off
              )}
            >
              {stage.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
