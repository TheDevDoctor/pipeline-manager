import { GlobeHemisphereWest } from '@phosphor-icons/react/dist/ssr'
import { MARKET_META, GCC_MARKETS, SOUTH_ASIA_MARKETS } from '@/lib/constants/pipeline'
import { FlagIcon } from '@/components/ui/FlagIcon'
import type { SubCapabilityWithStats, TaggedProject } from '@/lib/types/capabilities'
import type { GeographicMarket } from '@/lib/types/pipeline'

interface Props {
  subCapabilities: SubCapabilityWithStats[]
  taggedProjects:  TaggedProject[]
}

const ALL_MARKETS: GeographicMarket[] = [...GCC_MARKETS, ...SOUTH_ASIA_MARKETS]

export function MarketCoverageMatrix({ subCapabilities, taggedProjects }: Props) {
  if (subCapabilities.length === 0) return null

  // Build sub-cap × market count matrix
  const matrix = new Map<string, Map<string, number>>()
  for (const sub of subCapabilities) {
    const row = new Map<string, number>()
    for (const market of ALL_MARKETS) row.set(market, 0)
    matrix.set(sub.id, row)
  }
  for (const p of taggedProjects) {
    const row = matrix.get(p.subCapabilityId)
    if (row) row.set(p.location, (row.get(p.location) ?? 0) + 1)
  }

  // Hide the matrix entirely if all cells are zero
  const hasAnyData = taggedProjects.length > 0
  if (!hasAnyData) return null

  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
      <div className="flex items-center gap-2 px-5 pt-5 pb-4 border-b border-slate-100">
        <span className="text-violet-400"><GlobeHemisphereWest size={15} weight="bold" /></span>
        <p className="text-sm font-semibold text-slate-800">Market Coverage</p>
        <span className="ml-auto text-xs text-slate-400">by sub-capability</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-[10px]">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="text-left px-5 py-2.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider min-w-[140px]">
                Offering
              </th>
              {ALL_MARKETS.map((market) => {
                const meta = MARKET_META[market]
                return (
                  <th
                    key={market}
                    title={market}
                    className="px-2 py-2.5 text-center text-[10px] font-semibold text-slate-400 uppercase tracking-wider"
                  >
                    <FlagIcon iso={meta.iso} size="20px" />
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {subCapabilities.map((sub) => {
              const row = matrix.get(sub.id)!
              return (
                <tr key={sub.id} className="hover:bg-slate-50/40 transition-colors">
                  <td className="px-5 py-2.5 font-medium text-slate-700 truncate max-w-[160px]">{sub.name}</td>
                  {ALL_MARKETS.map((market) => {
                    const count = row.get(market) ?? 0
                    return (
                      <td key={market} className="px-2 py-2.5 text-center">
                        <div className="flex items-center justify-center">
                          <div
                            title={count > 0 ? `${count} project${count !== 1 ? 's' : ''}` : undefined}
                            className={`w-4 h-4 rounded-full transition-colors ${
                              count > 0 ? 'bg-violet-600' : 'bg-slate-100'
                            }`}
                          />
                        </div>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-100">
              <td className="px-5 py-2" />
              {ALL_MARKETS.map((market) => {
                const meta = MARKET_META[market]
                return (
                  <td key={market} className="px-2 py-2 text-center">
                    <span title={market} className="text-[10px] text-slate-400 font-medium">{meta.code}</span>
                  </td>
                )
              })}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
