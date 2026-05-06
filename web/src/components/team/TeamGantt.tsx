'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { CaretLeft, CaretRight, ArrowCounterClockwise } from '@phosphor-icons/react'
import { GanttTimeHeader } from './GanttTimeHeader'
import { GanttMemberRow, LEFT_COL_WIDTH } from './GanttMemberRow'
import { GanttTooltip } from './GanttTooltip'
import type { GanttRow, GanttAssignment } from '@/lib/types/team'

// ── Date utilities ────────────────────────────────────────────────────────────

function startOfQuarter(d: Date): Date {
  const q = Math.floor(d.getMonth() / 3)
  return new Date(d.getFullYear(), q * 3, 1)
}

function endOfQuarter(d: Date): Date {
  const q = Math.floor(d.getMonth() / 3)
  return new Date(d.getFullYear(), q * 3 + 3, 0)
}

function addMonths(d: Date, n: number): Date {
  const result = new Date(d)
  result.setMonth(result.getMonth() + n)
  return result
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear()
  )
}

// ── Legend ────────────────────────────────────────────────────────────────────

function GanttLegend() {
  return (
    <div className="flex items-center gap-4 px-4 py-2 border-t border-slate-100 bg-slate-50/50 flex-wrap">
      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Legend</span>
      <div className="flex items-center gap-1.5">
        <span className="w-3 h-3 rounded bg-violet-600 shrink-0" />
        <span className="text-[11px] text-slate-500">Delivery project</span>
      </div>
      {[
        { label: 'Confirmed', color: 'bg-emerald-500' },
        { label: 'High',      color: 'bg-blue-500' },
        { label: 'Moderate',  color: 'bg-amber-500' },
        { label: 'Low',       color: 'bg-rose-400' },
      ].map(({ label, color }) => (
        <div key={label} className="flex items-center gap-1.5">
          <span className={`w-3 h-3 rounded opacity-80 shrink-0 ${color}`} />
          <span className="text-[11px] text-slate-500">{label} prob.</span>
        </div>
      ))}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

interface Props {
  rows: GanttRow[]
}

export function TeamGantt({ rows }: Props) {
  const today = new Date()

  const [rangeStart, setRangeStart] = useState(() => startOfQuarter(today))
  const [rangeEnd,   setRangeEnd]   = useState(() => endOfQuarter(addMonths(today, 3)))

  // markerDate drives the "today" line — defaults to real today, draggable
  const [markerDate, setMarkerDate] = useState<Date>(() => new Date())
  const [isDragging, setIsDragging] = useState(false)

  const [tooltip, setTooltip] = useState<{
    assignment: GanttAssignment
    x: number
    y: number
  } | null>(null)

  const scrollContainerRef = useRef<HTMLDivElement>(null)

  // ── Marker position ───────────────────────────────────────────────────────

  const totalMs   = rangeEnd.getTime() - rangeStart.getTime()
  const markerPct = ((markerDate.getTime() - rangeStart.getTime()) / totalMs) * 100
  const markerInRange = markerPct >= 0 && markerPct <= 100
  const isMarkerToday = isSameDay(markerDate, today)

  // ── Drag handlers ─────────────────────────────────────────────────────────

  function handleMarkerMouseDown(e: React.MouseEvent) {
    e.preventDefault()
    setIsDragging(true)
  }

  useEffect(() => {
    if (!isDragging) return

    const el = scrollContainerRef.current

    function onMove(e: MouseEvent) {
      if (!el) return
      const rect   = el.getBoundingClientRect()
      const chartX = e.clientX - rect.left + el.scrollLeft
      const tlX    = chartX - LEFT_COL_WIDTH
      const tlW    = el.scrollWidth - LEFT_COL_WIDTH
      if (tlW <= 0) return
      const pct = Math.max(0, Math.min(100, (tlX / tlW) * 100))
      const ms  = rangeStart.getTime() + (pct / 100) * (rangeEnd.getTime() - rangeStart.getTime())
      setMarkerDate(new Date(ms))
    }

    function onUp() { setIsDragging(false) }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup',   onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup',   onUp)
    }
  }, [isDragging, rangeStart, rangeEnd])

  // ── Tooltip ───────────────────────────────────────────────────────────────

  const handleHover = useCallback(
    (a: GanttAssignment | null, e: React.MouseEvent | null) => {
      if (a && e) setTooltip({ assignment: a, x: e.clientX, y: e.clientY })
      else        setTooltip(null)
    },
    []
  )

  // ── Quarter nav ───────────────────────────────────────────────────────────

  const quarterLabel = (start: Date, end: Date) => {
    const s = start.toLocaleString('default', { month: 'short', year: 'numeric' })
    const e = end.toLocaleString('default',   { month: 'short', year: 'numeric' })
    return `${s} — ${e}`
  }

  function prevQuarter() {
    setRangeStart((d) => addMonths(d, -3))
    setRangeEnd((d)   => addMonths(d, -3))
  }

  function nextQuarter() {
    setRangeStart((d) => addMonths(d, 3))
    setRangeEnd((d)   => addMonths(d, 3))
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const markerLabel = isMarkerToday
    ? 'Today'
    : markerDate.toLocaleDateString('default', { day: 'numeric', month: 'short' })

  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">

      {/* Controls */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        {/* Quarter navigation */}
        <div className="flex items-center gap-2">
          <button
            onClick={prevQuarter}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Previous quarter"
          >
            <CaretLeft size={14} weight="bold" />
          </button>
          <span className="text-sm font-medium text-slate-700 min-w-[200px] text-center">
            {quarterLabel(rangeStart, rangeEnd)}
          </span>
          <button
            onClick={nextQuarter}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Next quarter"
          >
            <CaretRight size={14} weight="bold" />
          </button>
        </div>

        {/* Right: reset + marker indicator */}
        <div className="flex items-center gap-3">
          {!isMarkerToday && (
            <button
              onClick={() => setMarkerDate(new Date())}
              className="flex items-center gap-1.5 text-xs font-medium text-violet-600 hover:text-violet-700 transition-colors"
            >
              <ArrowCounterClockwise size={12} weight="bold" />
              Reset to today
            </button>
          )}
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />
            {isMarkerToday
              ? `Today: ${today.toLocaleDateString('default', { day: 'numeric', month: 'short' })}`
              : markerDate.toLocaleDateString('default', { day: 'numeric', month: 'short', year: '2-digit' })
            }
          </div>
        </div>
      </div>

      {/* Scrollable chart */}
      <div className="overflow-x-auto" ref={scrollContainerRef}>
        <div style={{ minWidth: 700 }} className="relative">

          {/* Sticky time header */}
          <GanttTimeHeader
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            leftColumnWidth={LEFT_COL_WIDTH}
          />

          {/* Member rows */}
          <div>
            {rows.map((row) => (
              <GanttMemberRow
                key={row.memberId}
                row={row}
                rangeStart={rangeStart}
                rangeEnd={rangeEnd}
                markerDate={markerDate}
                onHover={handleHover}
              />
            ))}
          </div>

          {/* ── Draggable marker overlay ────────────────────────────────── */}
          {markerInRange && (
            <div
              className="absolute top-0 bottom-0 z-30 pointer-events-none"
              style={{
                // Position within the full scrollable content:
                // LEFT_COL_WIDTH (fixed left column) + markerPct% of the remaining timeline
                left: `calc(${LEFT_COL_WIDTH}px + ${markerPct / 100} * (100% - ${LEFT_COL_WIDTH}px))`,
              }}
            >
              {/* Wide invisible hit area — spans full height for easy grabbing */}
              <div
                className={`absolute inset-y-0 pointer-events-auto select-none ${isDragging ? 'cursor-grabbing' : 'cursor-ew-resize'}`}
                style={{ width: 20, transform: 'translateX(-50%)' }}
                onMouseDown={handleMarkerMouseDown}
              />

              {/* Visible line — spans full chart height */}
              <div
                className={`absolute inset-y-0 w-[2px] -translate-x-px pointer-events-none transition-colors duration-75 ${
                  isDragging ? 'bg-violet-600' : 'bg-violet-500/75'
                }`}
              />

              {/* Date label pill — anchored in the 32px time header */}
              <div
                className="absolute top-0 flex items-center justify-center pointer-events-auto select-none"
                style={{ height: 32, transform: 'translateX(-50%)', cursor: isDragging ? 'grabbing' : 'ew-resize' }}
                onMouseDown={handleMarkerMouseDown}
              >
                <div
                  className={`flex items-center gap-1 px-2 py-[3px] rounded-full text-[10px] font-semibold text-white shadow-sm whitespace-nowrap transition-colors duration-75 ${
                    isDragging ? 'bg-violet-600 shadow-violet-500/30 shadow-md' : 'bg-violet-500'
                  }`}
                >
                  {/* Drag affordance */}
                  <span className="opacity-60 text-[9px] tracking-tighter">⠿</span>
                  <span>{markerLabel}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <GanttLegend />

      {/* Tooltip */}
      {tooltip && (
        <GanttTooltip
          assignment={tooltip.assignment}
          x={tooltip.x}
          y={tooltip.y}
        />
      )}
    </div>
  )
}
