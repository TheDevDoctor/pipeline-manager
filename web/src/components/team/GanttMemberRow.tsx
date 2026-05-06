'use client'

import { MemberLevelBadge } from './MemberLevelBadge'
import { GanttBar } from './GanttBar'
import type { GanttRow, GanttAssignment } from '@/lib/types/team'

// ── Layout constants ──────────────────────────────────────────────────────────
const ROW_HEIGHT     = 66  // px (100% utilisation = full row height)
const LEFT_COL_WIDTH = 224 // px

// ── Helpers ───────────────────────────────────────────────────────────────────

function barH(alloc: number | undefined): number {
  if (alloc == null) return ROW_HEIGHT
  return Math.max(2, (alloc / 100) * ROW_HEIGHT)
}

/** Sort order: delivery projects first, then pipeline by probability */
function sortKey(a: GanttAssignment): number {
  if (a.type === 'project') return 0
  const m: Record<string, number> = { Confirmed: 1, High: 2, Moderate: 3, Low: 4 }
  return m[a.probabilityCategory ?? 'Low'] ?? 4
}

// ── Segment types ─────────────────────────────────────────────────────────────

interface BarChunk {
  assignmentIdx: number
  startDate: string  // ISO
  endDate: string    // ISO
  topPx: number
  heightPx: number
}

interface StackBreak {
  dateStr: string       // ISO — x-position of the break
  assignmentIdx: number
  fromTopPx: number     // Y before the break
  toTopPx: number       // Y after the break
  heightPx: number
}

/**
 * Time-segmented stacking.
 *
 * Static per-bar topY values (the old approach) break when a higher-priority bar
 * ends mid-range: the bars below it should float up to fill the gap, but their
 * pre-computed topY keeps them pinned, causing overlap with newly-starting bars.
 *
 * This function instead:
 *   1. Divides the timeline into intervals at every assignment start/end event
 *   2. Re-computes the stacking order within each interval
 *   3. Merges adjacent same-topY intervals into a single bar "chunk"
 *   4. Records a StackBreak wherever a bar's topY changes so a visual connector
 *      can be drawn at that x-coordinate
 */
function computeSegments(assignments: GanttAssignment[]): {
  chunks: BarChunk[]
  breaks: StackBreak[]
} {
  if (assignments.length === 0) return { chunks: [], breaks: [] }

  // 1. Collect all event timestamps (assignment starts + ends)
  const eventSet = new Set<number>()
  for (const a of assignments) {
    eventSet.add(new Date(a.startDate).getTime())
    eventSet.add(new Date(a.endDate).getTime())
  }
  const sorted = Array.from(eventSet).sort((a, b) => a - b)
  if (sorted.length < 2) return { chunks: [], breaks: [] }

  type OpenChunk = { startMs: number; topPx: number; heightPx: number }
  const openChunks = new Map<number, OpenChunk>()
  const finalChunks: BarChunk[] = []
  const finalBreaks: StackBreak[] = []

  for (let i = 0; i < sorted.length - 1; i++) {
    const startMs = sorted[i]
    const midMs   = (sorted[i] + sorted[i + 1]) / 2

    // 2. Determine active assignments via midpoint test
    const active: { idx: number; a: GanttAssignment }[] = []
    for (let j = 0; j < assignments.length; j++) {
      const a = assignments[j]
      const s = new Date(a.startDate).getTime()
      const e = new Date(a.endDate).getTime()
      if (s <= midMs && midMs < e) active.push({ idx: j, a })
    }
    active.sort((x, y) => sortKey(x.a) - sortKey(y.a))

    // 3. Compute stacking positions for this interval
    const slotMap = new Map<number, { topPx: number; heightPx: number }>()
    let top = 0
    for (const { idx, a } of active) {
      const h = barH(a.allocationPct)
      slotMap.set(idx, { topPx: top, heightPx: h })
      top += h
    }

    // 4. Close chunks that are no longer active
    for (const [idx, open] of openChunks.entries()) {
      if (!slotMap.has(idx)) {
        finalChunks.push({
          assignmentIdx: idx,
          startDate: new Date(open.startMs).toISOString(),
          endDate:   new Date(startMs).toISOString(),
          topPx:     open.topPx,
          heightPx:  open.heightPx,
        })
        openChunks.delete(idx)
      }
    }

    // 5. Open new or detect repositioned chunks
    for (const [idx, slot] of slotMap.entries()) {
      const open = openChunks.get(idx)
      if (!open) {
        // Newly active bar
        openChunks.set(idx, { startMs, topPx: slot.topPx, heightPx: slot.heightPx })
      } else if (open.topPx !== slot.topPx) {
        // Bar shifted position — close old chunk, record the break, open new chunk
        finalChunks.push({
          assignmentIdx: idx,
          startDate: new Date(open.startMs).toISOString(),
          endDate:   new Date(startMs).toISOString(),
          topPx:     open.topPx,
          heightPx:  open.heightPx,
        })
        finalBreaks.push({
          dateStr:       new Date(startMs).toISOString(),
          assignmentIdx: idx,
          fromTopPx:     open.topPx,
          toTopPx:       slot.topPx,
          heightPx:      slot.heightPx,
        })
        openChunks.set(idx, { startMs, topPx: slot.topPx, heightPx: slot.heightPx })
      }
      // Same position → continue current chunk (no-op)
    }
  }

  // 6. Close all remaining open chunks using the assignment's original end date
  for (const [idx, open] of openChunks.entries()) {
    finalChunks.push({
      assignmentIdx: idx,
      startDate: new Date(open.startMs).toISOString(),
      endDate:   assignments[idx].endDate,
      topPx:     open.topPx,
      heightPx:  open.heightPx,
    })
  }

  return { chunks: finalChunks, breaks: finalBreaks }
}

function calcTodayAllocation(assignments: GanttAssignment[], today: Date): number {
  return assignments.reduce((sum, a) => {
    const start = new Date(a.startDate)
    const end   = new Date(a.endDate)
    if (today >= start && today <= end && a.allocationPct != null) {
      return sum + a.allocationPct
    }
    return sum
  }, 0)
}

// Colours match the status filter dots: available=emerald, partial=amber, full=blue, over=rose
function allocTextClass(pct: number): string {
  if (pct < 30)    return 'text-emerald-500'
  if (pct < 90)    return 'text-amber-500'
  if (pct <= 100)  return 'text-blue-500'
  return 'text-rose-500'
}

// ── Break connector ────────────────────────────────────────────────────────────

/**
 * A clean white mask strip at the x-position where a bar shifts vertical slot.
 *
 * Renders full row height so it cuts through any bar-chunk overshoot on either
 * side of the break, preventing visual overlap between the before/after stacking
 * arrangements. A hairline separator and a small directional chevron sit inside
 * the strip to communicate that a bar has moved rather than ended.
 */
function BreakConnector({ sb, leftPct }: { sb: StackBreak; leftPct: number }) {
  const movingUp = sb.toTopPx < sb.fromTopPx

  // Position the chevron midway between the bar's old and new centre-Y
  const fromMidY = sb.fromTopPx + sb.heightPx / 2
  const toMidY   = sb.toTopPx   + sb.heightPx / 2
  const chevronY = Math.round((fromMidY + toMidY) / 2) - 3

  return (
    <div
      className="absolute pointer-events-none z-20"
      style={{ left: `calc(${leftPct}% - 5px)`, top: 0, bottom: 0, width: 10 }}
    >
      {/* White mask — cuts cleanly through overshoot from both bar chunks */}
      <div className="absolute inset-0 bg-white" />

      {/* Hairline divider */}
      <div
        style={{
          position: 'absolute',
          left: '4.5px',
          top: 0,
          bottom: 0,
          width: '1px',
          background: 'rgba(203,213,225,0.7)',
        }}
      />

      {/* Directional chevron — indicates the bar moved, not ended */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          transform: 'translateX(-50%)',
          top: `${chevronY}px`,
          width: 0,
          height: 0,
          ...(movingUp
            ? {
                borderLeft:   '3px solid transparent',
                borderRight:  '3px solid transparent',
                borderBottom: '5px solid rgba(148,163,184,0.65)',
              }
            : {
                borderLeft:  '3px solid transparent',
                borderRight: '3px solid transparent',
                borderTop:   '5px solid rgba(148,163,184,0.65)',
              }),
        }}
      />
    </div>
  )
}

// ── Component ─────────────────────────────────────────────────────────────────

interface Props {
  row: GanttRow
  rangeStart: Date
  rangeEnd: Date
  markerDate: Date
  onHover: (a: GanttAssignment | null, e: React.MouseEvent | null) => void
}

export function GanttMemberRow({ row, rangeStart, rangeEnd, markerDate, onHover }: Props) {
  const totalDays = Math.max(
    (rangeEnd.getTime() - rangeStart.getTime()) / (1000 * 60 * 60 * 24),
    1
  )

  const { chunks, breaks } = computeSegments(row.assignments)
  // Dates where a break connector appears — any bar ending here gets extra right padding,
  // not just the bar that shifts (the bar that simply ends is also masked by the connector)
  const breakDates = new Set(breaks.map(sb => sb.dateStr))
  // Allocation shown reflects wherever the marker is dragged to, not always today
  const todayAlloc      = calcTodayAllocation(row.assignments, markerDate)
  const isOverAllocated = todayAlloc > 100

  const maxStackBottom     = chunks.length > 0
    ? Math.max(...chunks.map(c => c.topPx + c.heightPx))
    : 0
  const effectiveRowHeight  = Math.max(ROW_HEIGHT, maxStackBottom + 6)

  function dateToLeftPct(dateStr: string): number {
    const d    = new Date(dateStr)
    const days = (d.getTime() - rangeStart.getTime()) / (1000 * 60 * 60 * 24)
    return Math.max(0, Math.min(100, (days / totalDays) * 100))
  }

  function dateToWidthPct(startStr: string, endStr: string): number {
    const start        = new Date(startStr)
    const end          = new Date(endStr)
    const clampedStart = new Date(Math.max(start.getTime(), rangeStart.getTime()))
    const clampedEnd   = new Date(Math.min(end.getTime(),   rangeEnd.getTime()))
    const days         = (clampedEnd.getTime() - clampedStart.getTime()) / (1000 * 60 * 60 * 24) + 1
    return Math.max(0, (days / totalDays) * 100)
  }

  return (
    <div
      className="flex items-stretch border-b border-slate-100 last:border-b-0"
      style={{ height: effectiveRowHeight }}
    >
      {/* Left column — member info + today's allocation */}
      <div
        className={`shrink-0 flex items-center px-3 gap-2.5 border-r border-slate-200 sticky left-0 z-10 ${isOverAllocated ? 'bg-rose-50/60' : 'bg-white'}`}
        style={{ width: LEFT_COL_WIDTH, minWidth: LEFT_COL_WIDTH }}
      >
        <span className="w-7 h-7 rounded-full bg-violet-100 text-violet-700 text-[10px] font-bold flex items-center justify-center shrink-0 select-none">
          {row.memberName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-slate-800 truncate leading-tight">
            {row.memberName}
          </p>
          <div className="flex items-center justify-between gap-1 mt-0.5">
            <MemberLevelBadge level={row.memberLevel} className="text-[10px] px-1.5 py-px shrink-0" />
            <span className={`text-xs font-bold tabular-nums leading-none shrink-0 ${allocTextClass(todayAlloc)}`}>
              {todayAlloc}%
            </span>
          </div>
        </div>
      </div>

      {/* Timeline area */}
      <div className="flex-1 relative overflow-hidden" style={{ height: effectiveRowHeight }}>
        {/* Bar chunks — one GanttBar per position-stable segment */}
        {chunks.map((chunk, ci) => (
          <GanttBar
            key={`${chunk.assignmentIdx}-${ci}`}
            assignment={row.assignments[chunk.assignmentIdx]}
            leftPct={dateToLeftPct(chunk.startDate)}
            widthPct={dateToWidthPct(chunk.startDate, chunk.endDate)}
            topPx={chunk.topPx}
            barHeightPx={chunk.heightPx}
            hasBreakRight={breakDates.has(chunk.endDate)}
            onHover={onHover}
          />
        ))}

        {/* Break connectors — dotted guide when a bar shifts vertical slot */}
        {breaks.map((sb, bi) => (
          <BreakConnector
            key={`break-${sb.assignmentIdx}-${bi}`}
            sb={sb}
            leftPct={dateToLeftPct(sb.dateStr)}
          />
        ))}

        {/* Empty state */}
        {row.assignments.length === 0 && (
          <div className="absolute inset-0 flex items-center px-3">
            <span className="text-[10px] text-slate-300 italic">No assignments in range</span>
          </div>
        )}
      </div>
    </div>
  )
}

export { LEFT_COL_WIDTH }
