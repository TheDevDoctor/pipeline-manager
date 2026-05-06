'use client'

import { useState, useRef, useTransition } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { DotsSixVertical, X } from '@phosphor-icons/react'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { MARKET_META, ACTIVE_STAGE_SHORT, ACTIVE_STAGES } from '@/lib/constants/pipeline'
import { cn } from '@/lib/utils/cn'
import { updateBdAsk, removeFromSprint } from '@/app/actions/bd-sprint'
import type { BdSprintItemWithProject } from '@/lib/types/bd-sprint'

interface Props {
  item: BdSprintItemWithProject
  onRemove: (itemId: string) => void
}

function stageBadgeClass(stage: string): string {
  const idx = ACTIVE_STAGES.indexOf(stage as never)
  if (idx === 0) return 'bg-slate-100 text-slate-600'
  if (idx === 1) return 'bg-violet-50 text-violet-700'
  return 'bg-slate-100 text-slate-600'
}

export function BdSprintItemCard({ item, onRemove }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  const [bdAsk, setBdAsk] = useState(item.bdAsk)
  const [isRemovePending, startRemoveTransition] = useTransition()
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const meta = MARKET_META[item.location as keyof typeof MARKET_META]
  const shortStage = ACTIVE_STAGE_SHORT[item.stage] ?? item.stage

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined,
  }

  function handleBdAskChange(value: string) {
    setBdAsk(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      updateBdAsk(item.id, value)
    }, 300)
  }

  function handleRemove() {
    startRemoveTransition(async () => {
      await removeFromSprint(item.id)
      onRemove(item.id)
    })
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-start gap-3 px-4 py-3.5 bg-white rounded-xl border transition-shadow',
        isDragging
          ? 'border-violet-300 shadow-[0_8px_24px_-4px_rgba(124,58,237,0.15)]'
          : 'border-slate-200/60 shadow-[0_2px_8px_-2px_rgba(0,0,0,0.04)] hover:border-slate-300/80'
      )}
    >
      {/* Rank badge */}
      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-violet-600 text-white text-xs font-bold shrink-0 mt-0.5">
        {item.rank}
      </span>

      {/* Content */}
      <div className="flex-1 min-w-0 space-y-2">
        {/* Top row: name + meta */}
        <div>
          <p className="text-sm font-semibold text-slate-900 truncate">{item.projectName}</p>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-xs text-slate-500 truncate">{item.client}</span>
            <span className="text-slate-200">·</span>
            {meta && (
              <span className="flex items-center gap-1">
                <FlagIcon iso={meta.iso} size="0.9em" />
                <span className="text-xs font-medium text-slate-500">{meta.code}</span>
              </span>
            )}
            <span className="text-slate-200">·</span>
            <span className={cn('inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold', stageBadgeClass(item.stage))}>
              {shortStage}
            </span>
          </div>
        </div>

        {/* BD ask input */}
        <input
          type="text"
          value={bdAsk}
          onChange={e => handleBdAskChange(e.target.value)}
          placeholder="BD ask — what support is needed? (one line)"
          className="w-full text-xs text-slate-700 placeholder:text-slate-300 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 transition-colors"
        />
      </div>

      {/* Right side: drag handle + remove */}
      <div className="flex flex-col items-center gap-1.5 shrink-0 mt-0.5">
        {/* Drag handle */}
        <button
          {...attributes}
          {...listeners}
          className="text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing p-0.5 rounded transition-colors touch-none"
          title="Drag to reorder"
        >
          <DotsSixVertical size={16} weight="bold" />
        </button>
        {/* Remove */}
        <button
          onClick={handleRemove}
          disabled={isRemovePending}
          className="text-slate-300 hover:text-rose-400 p-0.5 rounded transition-colors disabled:opacity-40"
          title="Remove from sprint"
        >
          <X size={14} weight="bold" />
        </button>
      </div>
    </div>
  )
}
