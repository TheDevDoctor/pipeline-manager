'use client'

import { cn } from '@/lib/utils/cn'
import type { GanttAssignment } from '@/lib/types/team'

const PIPELINE_COLOURS: Record<string, string> = {
  Confirmed: 'bg-emerald-500 text-white',
  High:      'bg-blue-500 text-white',
  Moderate:  'bg-amber-500 text-white',
  Low:       'bg-rose-400 text-white',
}

interface Props {
  assignment: GanttAssignment
  leftPct: number
  widthPct: number
  topPx: number        // absolute top within the timeline area
  barHeightPx: number  // proportional to allocation% of row height
  hasBreakRight?: boolean  // break connector immediately to the right — add extra padding
  onHover: (a: GanttAssignment | null, e: React.MouseEvent | null) => void
}

export function GanttBar({ assignment, leftPct, widthPct, topPx, barHeightPx, hasBreakRight, onHover }: Props) {
  const alloc = assignment.allocationPct

  const colorClass = assignment.type === 'project'
    ? 'bg-violet-600 text-white'
    : (PIPELINE_COLOURS[assignment.probabilityCategory ?? 'Low'] ?? PIPELINE_COLOURS.Low)

  const minWidth = Math.max(widthPct, 0.5)
  // Only show labels when there's enough space to read them
  const showLabel = widthPct > 4 && barHeightPx >= 14
  const showPct   = alloc != null && barHeightPx >= 14

  return (
    <a
      href={assignment.href}
      className={cn(
        'absolute flex items-center gap-1.5 overflow-hidden cursor-pointer',
        'transition-opacity duration-150 hover:opacity-90',
        'ring-1 ring-inset ring-white/40',
        // Round corners only when bar is tall enough to see them
        barHeightPx >= 8 ? `rounded-md pl-2 ${hasBreakRight ? 'pr-5' : 'pr-2'}` : 'rounded-sm',
        colorClass,
        assignment.type === 'pipeline' && 'opacity-85'
      )}
      style={{
        left:   `${leftPct}%`,
        width:  `${minWidth}%`,
        top:    `${topPx}px`,
        height: `${barHeightPx}px`,
      }}
      title={`${assignment.tooltipDetail}${alloc != null ? ` · ${alloc}%` : ''}`}
      onMouseEnter={(e) => onHover(assignment, e)}
      onMouseLeave={() => onHover(null, null)}
      onClick={(e) => e.stopPropagation()}
    >
      {showLabel && (
        <span className="text-[10px] font-medium truncate leading-none select-none flex-1 min-w-0">
          {assignment.label}
        </span>
      )}
      {showPct && (
        <span className="text-[10px] font-bold leading-none select-none shrink-0 opacity-90">
          {alloc}%
        </span>
      )}
    </a>
  )
}
