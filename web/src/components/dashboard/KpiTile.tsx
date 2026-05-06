'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils/cn'
import { formatCurrency, formatNumber } from '@/lib/utils/formatting'

interface KpiTileProps {
  label: string
  value: number
  format?: 'currency' | 'number'
  subLabel?: string
  accentColor?: string
  thisYear?: number
  future?: number
  className?: string
}

export function KpiTile({ label, value, format = 'currency', subLabel, accentColor, thisYear, future, className }: KpiTileProps) {
  const [displayed, setDisplayed] = useState(0)
  const animRef = useRef<number | null>(null)
  const startTime = useRef<number | null>(null)
  const duration = 1200

  useEffect(() => {
    startTime.current = null
    const animate = (timestamp: number) => {
      if (!startTime.current) startTime.current = timestamp
      const elapsed = timestamp - startTime.current
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayed(Math.round(eased * value))
      if (progress < 1) animRef.current = requestAnimationFrame(animate)
    }
    animRef.current = requestAnimationFrame(animate)
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current) }
  }, [value])

  const formatted = format === 'currency' ? formatCurrency(displayed) : formatNumber(displayed)

  const hasYearSplit = thisYear !== undefined && future !== undefined
  const total = hasYearSplit ? (thisYear! + future!) : 0
  const thisYearPct = total > 0 ? (thisYear! / total) * 100 : 0
  const futurePct   = total > 0 ? (future!   / total) * 100 : 0
  // Only show the amount label inside a segment if it's wide enough to fit text
  const showThisYearLabel = thisYearPct >= 28
  const showFutureLabel   = futurePct   >= 28

  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] p-6',
        'flex flex-col gap-2',
        accentColor && 'border-l-4',
        className
      )}
      style={accentColor ? { borderLeftColor: accentColor } : undefined}
    >
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</p>
      <p className="text-3xl font-bold text-slate-900 tracking-tight">{formatted}</p>

      {/* Mini this-year vs future bar */}
      {hasYearSplit && total > 0 && (
        <div className="flex h-6 rounded-lg overflow-hidden mt-1">
          {/* This year segment */}
          {thisYear! > 0 && (
            <div
              className="h-full flex items-center overflow-hidden shrink-0"
              style={{ width: `${thisYearPct}%`, backgroundColor: accentColor }}
            >
              {showThisYearLabel && (
                <span className="text-[10px] font-bold text-white px-1.5 truncate">
                  {formatCurrency(thisYear!)}
                </span>
              )}
            </div>
          )}
          {/* Future segment — lighter tint of the same colour */}
          {future! > 0 && (
            <div
              className="h-full flex items-center overflow-hidden shrink-0"
              style={{ width: `${futurePct}%`, backgroundColor: accentColor + '33' }}
            >
              {showFutureLabel && (
                <span className="text-[10px] font-bold px-1.5 truncate" style={{ color: accentColor }}>
                  {formatCurrency(future!)}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* 2026 / Future legend labels */}
      {hasYearSplit && (
        <div className="flex items-center gap-3 -mt-0.5">
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: accentColor }} />
            <span className="text-[10px] text-slate-400">2026</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: accentColor + '55' }} />
            <span className="text-[10px] text-slate-400">Future</span>
          </div>
        </div>
      )}

      {subLabel && <p className="text-xs text-slate-400">{subLabel}</p>}
    </div>
  )
}
