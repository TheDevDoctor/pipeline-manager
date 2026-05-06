'use client'

import { Card } from '@/components/ui/Card'
import { formatCurrency, formatMillions, formatPercent } from '@/lib/utils/formatting'
import { Target } from '@phosphor-icons/react/dist/ssr'
import type { ProbabilityYearAggregate } from '@/lib/types/pipeline'

interface RevenueTargetCardProps {
  probYear: ProbabilityYearAggregate[]
  ytdConfirmed: number
  target: number
}

export function RevenueTargetCard({ probYear, ytdConfirmed, target }: RevenueTargetCardProps) {
  // Pull 2026-only revenue per probability tier
  const confirmed2026 = probYear.find((p) => p.category === 'Confirmed Revenue')?.thisYear ?? 0
  const high2026      = probYear.find((p) => p.category === 'High Probability')?.thisYear ?? 0
  const moderate2026  = probYear.find((p) => p.category === 'Moderate Probability')?.thisYear ?? 0
  const low2026       = probYear.find((p) => p.category === 'Low Probability')?.thisYear ?? 0
  const pipeline2026  = confirmed2026 + high2026 + moderate2026 + low2026
  const totalPipeline = probYear.reduce((sum, p) => sum + p.total, 0)

  // Scale so the target marker always has breathing room
  const scale = Math.max(pipeline2026, target * 1.1)

  const confirmedPct = (confirmed2026 / scale) * 100
  const highPct      = (high2026      / scale) * 100
  const moderatePct  = (moderate2026  / scale) * 100
  const lowPct       = (low2026       / scale) * 100
  const targetMarkerPct = (target / scale) * 100

  // Only show inline label if the segment is wide enough to avoid overlap
  const MIN_LABEL_PCT = 3
  const showConfirmedLabel = confirmedPct >= MIN_LABEL_PCT
  const showHighLabel      = highPct      >= MIN_LABEL_PCT
  const showModerateLabel  = moderatePct  >= MIN_LABEL_PCT
  const showLowLabel       = lowPct       >= MIN_LABEL_PCT

  const targetMet = ytdConfirmed >= target
  const remaining = Math.max(target - ytdConfirmed, 0)
  const confirmedOfTarget = ytdConfirmed / target

  return (
    <Card className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-start justify-between pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <span className="text-violet-400 shrink-0"><Target size={16} weight="bold" /></span>
          <p className="text-base font-semibold text-slate-800">Progress to 2026 Revenue Target</p>
        </div>
        <div className="flex items-center gap-6 shrink-0 ml-6">
          <div className="text-right">
            <p className="text-[10px] text-slate-400 mb-0.5">Total Pipeline</p>
            <p className="text-sm font-bold text-slate-900">{formatCurrency(totalPipeline)}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-400 mb-0.5">2026 Pipeline</p>
            <p className="text-sm font-bold text-slate-900">{formatCurrency(pipeline2026)}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-400 mb-0.5">Confirmed YTD</p>
            <p className="text-sm font-bold text-emerald-600">{formatCurrency(ytdConfirmed)}</p>
          </div>
        </div>
      </div>

      {/* Lead statement */}
      <div>
        <div className="flex items-baseline gap-2.5">
          <span className="text-4xl font-bold text-emerald-600 tracking-tighter">
            {formatCurrency(ytdConfirmed)}
          </span>
          <span className="text-xl font-semibold text-slate-700">confirmed revenue</span>
        </div>
        <p className="text-sm text-slate-500 mt-1">
          {targetMet ? 'Exceeding' : 'of a'}{' '}
          <span className="font-semibold text-slate-700">{formatCurrency(target)}</span> annual target
          <span className="text-slate-400 mx-1.5">·</span>
          <span className="font-semibold text-emerald-600">{formatPercent(confirmedOfTarget * 100)} of target</span>
        </p>
      </div>

      {/* Stacked bar — 2026 revenue only */}
      <div className="relative space-y-2">
        <div className="relative h-8 rounded-xl bg-slate-100">
          {/* Coloured segments — own overflow-hidden for rounding */}
          <div className="absolute inset-0 flex rounded-xl overflow-hidden">
            {confirmed2026 > 0 && <div className="h-full bg-emerald-500 shrink-0 transition-all duration-700 ease-out" style={{ width: `${confirmedPct}%` }} />}
            {high2026      > 0 && <div className="h-full bg-blue-500   shrink-0 transition-all duration-700 ease-out" style={{ width: `${highPct}%`      }} />}
            {moderate2026  > 0 && <div className="h-full bg-amber-400  shrink-0 transition-all duration-700 ease-out" style={{ width: `${moderatePct}%`  }} />}
            {low2026       > 0 && <div className="h-full bg-rose-400   shrink-0 transition-all duration-700 ease-out" style={{ width: `${lowPct}%`       }} />}
          </div>
          {/* Labels — separate overlay so narrow segments don't clip text */}
          <div className="absolute inset-0 flex items-center pointer-events-none">
            {confirmed2026 > 0 && (
              <div className="h-full flex items-center shrink-0" style={{ width: `${confirmedPct}%` }}>
                {showConfirmedLabel && <span className="text-[10px] font-bold text-white pl-2 whitespace-nowrap">{formatMillions(confirmed2026)}</span>}
              </div>
            )}
            {high2026 > 0 && (
              <div className="h-full flex items-center shrink-0" style={{ width: `${highPct}%` }}>
                {showHighLabel && <span className="text-[10px] font-bold text-white pl-2 whitespace-nowrap">{formatMillions(high2026)}</span>}
              </div>
            )}
            {moderate2026 > 0 && (
              <div className="h-full flex items-center shrink-0" style={{ width: `${moderatePct}%` }}>
                {showModerateLabel && <span className="text-[10px] font-bold text-white pl-2 whitespace-nowrap">{formatMillions(moderate2026)}</span>}
              </div>
            )}
            {low2026 > 0 && (
              <div className="h-full flex items-center shrink-0" style={{ width: `${lowPct}%` }}>
                {showLowLabel && <span className="text-[10px] font-bold text-white pl-2 whitespace-nowrap">{formatMillions(low2026)}</span>}
              </div>
            )}
          </div>
        </div>

        {/* Scale labels — $0 and right edge only */}
        <div className="relative h-7">
          <span className="text-xs text-slate-400 absolute left-0 top-1">$0</span>
          <span className="text-xs text-slate-400 absolute right-0 top-1">{formatMillions(pipeline2026)}</span>
        </div>

        {/* Target marker — arrow overlaps line top; line symmetric above/below bar; pill close to bar */}
        <div
          className="absolute z-10 pointer-events-none"
          style={{ left: `${targetMarkerPct}%`, transform: 'translateX(-50%)', top: 0, height: 0 }}
        >
          {/* Downward arrow — tip 2px inside line top, so no visible gap */}
          <div
            className="absolute"
            style={{
              top: -12,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 0,
              height: 0,
              borderLeft: '6px solid transparent',
              borderRight: '6px solid transparent',
              borderTop: '8px solid #7c3aed',
            }}
          />
          {/* Vertical line — 6px overhang above and below the h-8 (32px) bar */}
          <div
            className="absolute bg-violet-600"
            style={{
              top: -6,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 2,
              height: 44, // 6px above + 32px bar + 6px below
            }}
          />
          {/* Pill — line overlaps 2px into pill top, no gap */}
          <div
            className="absolute"
            style={{ top: 36, left: '50%', transform: 'translateX(-50%)' }}
          >
            <span className="inline-flex items-center text-[11px] font-semibold text-violet-700 bg-violet-50 border border-violet-600 rounded-full px-2.5 py-0.5 whitespace-nowrap">
              {formatCurrency(target)} target
            </span>
          </div>
        </div>
      </div>

      {/* Legend — 2026 amounts */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 border-t border-slate-100">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 shrink-0" />
          <span className="text-xs text-slate-500">Confirmed</span>
          <span className="text-xs font-semibold text-slate-800 ml-1">{formatMillions(confirmed2026)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 shrink-0" />
          <span className="text-xs text-slate-500">High</span>
          <span className="text-xs font-semibold text-slate-800 ml-1">{formatMillions(high2026)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 shrink-0" />
          <span className="text-xs text-slate-500">Moderate</span>
          <span className="text-xs font-semibold text-slate-800 ml-1">{formatMillions(moderate2026)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-rose-400 shrink-0" />
          <span className="text-xs text-slate-500">Low</span>
          <span className="text-xs font-semibold text-slate-800 ml-1">{formatMillions(low2026)}</span>
        </div>
      </div>
    </Card>
  )
}
