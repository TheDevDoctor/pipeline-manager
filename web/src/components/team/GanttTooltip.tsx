'use client'

import { createPortal } from 'react-dom'
import type { GanttAssignment } from '@/lib/types/team'

interface Props {
  assignment: GanttAssignment
  x: number
  y: number
}

export function GanttTooltip({ assignment, x, y }: Props) {
  const content = (
    <div
      className="fixed z-50 pointer-events-none"
      style={{ left: x + 12, top: y - 8 }}
    >
      <div className="bg-slate-900 text-white rounded-lg px-3 py-2 text-xs shadow-xl max-w-[220px]">
        <p className="font-semibold truncate">{assignment.tooltipDetail}</p>
        <div className="mt-1 space-y-0.5 text-slate-300">
          <p>{assignment.startDate} → {assignment.endDate}</p>
          {assignment.allocationPct !== undefined && (
            <p>{assignment.allocationPct}% time allocation</p>
          )}
        </div>
      </div>
    </div>
  )

  if (typeof document === 'undefined') return null
  return createPortal(content, document.body)
}
