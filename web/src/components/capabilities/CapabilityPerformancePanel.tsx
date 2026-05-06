import { ACTIVE_STAGES, ACTIVE_STAGE_SHORT, MARKET_META } from '@/lib/constants/pipeline'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { formatCurrency } from '@/lib/utils/formatting'
import type { CapabilityDetail } from '@/lib/types/capabilities'
import type { GeographicMarket } from '@/lib/types/pipeline'

interface Props {
  capability: CapabilityDetail
}

export function CapabilityPerformancePanel({ capability }: Props) {
  const { activePipelineCount, trailingRevenueUSD, winRate, marketCoverage, pipelineByStage } = capability

  const winRatePct = winRate && winRate.submitted > 0
    ? Math.round((winRate.won / winRate.submitted) * 100)
    : null

  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] p-5 space-y-5">
      {/* Active pipeline */}
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Active Pipeline</p>
        <p className="text-3xl font-bold text-slate-900 tracking-tight">{activePipelineCount}</p>
        <p className="text-xs text-slate-400 mt-0.5">opportunities</p>
      </div>

      {/* Stage breakdown */}
      {activePipelineCount > 0 && (
        <div className="space-y-1.5">
          {ACTIVE_STAGES.map((stage) => {
            const count = pipelineByStage[stage] ?? 0
            const pct = activePipelineCount > 0 ? (count / activePipelineCount) * 100 : 0
            return (
              <div key={stage} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-violet-400 shrink-0" />
                <span className="text-[10px] text-slate-500 truncate flex-1">{ACTIVE_STAGE_SHORT[stage]}</span>
                <span className="text-[10px] font-semibold text-slate-700">{count}</span>
              </div>
            )
          })}
        </div>
      )}

      <div className="border-t border-slate-100" />

      {/* Win rate */}
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Win Rate</p>
        {winRate ? (
          <div>
            <p className="text-2xl font-bold text-emerald-600 tracking-tight">{winRatePct}%</p>
            <p className="text-xs text-slate-400 mt-0.5">{winRate.won}/{winRate.submitted} proposals</p>
          </div>
        ) : (
          <div>
            <p className="text-2xl font-bold text-slate-300 tracking-tight">—</p>
            <p className="text-xs text-slate-400 mt-0.5">Insufficient data (&lt;5 proposals)</p>
          </div>
        )}
      </div>

      <div className="border-t border-slate-100" />

      {/* Revenue */}
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Won Revenue</p>
        {trailingRevenueUSD > 0 ? (
          <div>
            <p className="text-2xl font-bold text-violet-600 tracking-tight">{formatCurrency(trailingRevenueUSD)}</p>
            <p className="text-xs text-slate-400 mt-0.5">Current year + future (practice share)</p>
          </div>
        ) : (
          <div>
            <p className="text-2xl font-bold text-slate-300 tracking-tight">—</p>
            <p className="text-xs text-slate-400 mt-0.5">No won projects tagged</p>
          </div>
        )}
      </div>

      {/* Market coverage */}
      {marketCoverage.length > 0 && (
        <>
          <div className="border-t border-slate-100" />
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Market Coverage</p>
            <div className="flex flex-wrap gap-1.5">
              {marketCoverage.map(({ market, projectCount }) => {
                const meta = MARKET_META[market as GeographicMarket]
                if (!meta) return null
                return (
                  <span
                    key={market}
                    title={`${projectCount} project${projectCount !== 1 ? 's' : ''}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-violet-50 text-violet-700 border border-violet-200"
                  >
                    <FlagIcon iso={meta.iso} /> {meta.code}
                  </span>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
