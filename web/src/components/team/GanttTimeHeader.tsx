'use client'

interface Props {
  rangeStart: Date
  rangeEnd: Date
  leftColumnWidth: number
}

export function GanttTimeHeader({ rangeStart, rangeEnd, leftColumnWidth }: Props) {
  const totalDays = Math.max(
    (rangeEnd.getTime() - rangeStart.getTime()) / (1000 * 60 * 60 * 24),
    1
  )

  // Build month segments
  const months: { label: string; startPct: number; widthPct: number }[] = []
  const cursor = new Date(rangeStart)
  cursor.setDate(1) // align to month start

  while (cursor <= rangeEnd) {
    const monthStart = new Date(Math.max(cursor.getTime(), rangeStart.getTime()))
    const nextMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
    const monthEnd = new Date(Math.min(nextMonth.getTime() - 1, rangeEnd.getTime()))

    const startDays = (monthStart.getTime() - rangeStart.getTime()) / (1000 * 60 * 60 * 24)
    const durationDays = (monthEnd.getTime() - monthStart.getTime()) / (1000 * 60 * 60 * 24) + 1

    months.push({
      label: cursor.toLocaleString('default', { month: 'short', year: '2-digit' }),
      startPct: (startDays / totalDays) * 100,
      widthPct: (durationDays / totalDays) * 100,
    })

    cursor.setMonth(cursor.getMonth() + 1)
  }

  return (
    <div className="flex shrink-0" style={{ borderBottom: '1px solid #e2e8f0' }}>
      {/* Left column spacer */}
      <div style={{ width: leftColumnWidth, minWidth: leftColumnWidth }} className="shrink-0 border-r border-slate-200" />

      {/* Month labels */}
      <div className="flex-1 relative h-8 bg-slate-50/80">
        {months.map((m, i) => (
          <div
            key={i}
            className="absolute h-full flex items-center px-2 border-r border-slate-200"
            style={{ left: `${m.startPct}%`, width: `${m.widthPct}%` }}
          >
            <span className="text-[11px] font-medium text-slate-500 truncate">{m.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
