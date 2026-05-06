'use client'

import { useTransition } from 'react'
import { Plus } from '@phosphor-icons/react'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { MARKET_META, ACTIVE_STAGE_SHORT, ACTIVE_STAGES } from '@/lib/constants/pipeline'
import { cn } from '@/lib/utils/cn'
import type { RawProject } from '@/lib/types/pipeline'

interface Props {
  project: RawProject
  sprintId: string
  onAdd: (projectId: string) => void
}

function stageBadgeClass(stage: string): string {
  const idx = ACTIVE_STAGES.indexOf(stage as never)
  if (idx === 0) return 'bg-slate-100 text-slate-600'
  if (idx === 1) return 'bg-violet-50 text-violet-700'
  return 'bg-slate-100 text-slate-600'
}

export function BdSprintPoolCard({ project, sprintId, onAdd }: Props) {
  const [isPending, startTransition] = useTransition()
  const meta = MARKET_META[project.location as keyof typeof MARKET_META]
  const shortStage = ACTIVE_STAGE_SHORT[project.stage] ?? project.stage

  function handleAdd() {
    startTransition(async () => {
      onAdd(project.id)
    })
  }

  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-white rounded-xl border border-slate-200/60 hover:border-slate-300/80 transition-colors group">
      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-800 truncate">{project.name}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-slate-500 truncate">{project.client}</span>
          <span className="text-slate-200">·</span>
          {meta && (
            <span className="flex items-center gap-1">
              <FlagIcon iso={meta.iso} size="0.9em" />
              <span className="text-xs font-medium text-slate-500">{meta.code}</span>
            </span>
          )}
          <span className="text-slate-200">·</span>
          <span className={cn('inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold', stageBadgeClass(project.stage))}>
            {shortStage}
          </span>
        </div>
      </div>

      {/* Add button */}
      <button
        onClick={handleAdd}
        disabled={isPending}
        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-500 bg-white hover:border-violet-300 hover:text-violet-700 hover:bg-violet-50 transition-colors disabled:opacity-40 shrink-0"
      >
        <Plus size={11} weight="bold" />
        Add
      </button>
    </div>
  )
}
