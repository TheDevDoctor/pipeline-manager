import Link from 'next/link'
import { FunnelSimple } from '@phosphor-icons/react/dist/ssr'
import { ACTIVE_STAGES, ACTIVE_STAGE_SHORT, MARKET_META } from '@/lib/constants/pipeline'
import { FlagIcon } from '@/components/ui/FlagIcon'
import type { TaggedProject } from '@/lib/types/capabilities'
import type { GeographicMarket } from '@/lib/types/pipeline'

interface Props {
  taggedProjects: TaggedProject[]
  hideOffering?:  boolean
}

const STAGE_INDEX: Record<string, number> = Object.fromEntries(
  ACTIVE_STAGES.map((s, i) => [s, i])
)

function StageBar({ stage }: { stage: string }) {
  const idx = STAGE_INDEX[stage] ?? -1
  const isOutcome = idx === -1

  if (isOutcome) {
    const isWon = stage === 'Project Won'
    const segClass = isWon ? 'bg-emerald-400' : 'bg-rose-400'
    return (
      <div className="flex gap-0.5 w-20">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-1 flex-1 rounded-full ${segClass}`} />
        ))}
      </div>
    )
  }

  return (
    <div className="flex gap-0.5 w-20">
      {ACTIVE_STAGES.map((_, i) => (
        <div
          key={i}
          className={`h-1 flex-1 rounded-full ${
            i < idx ? 'bg-violet-300' : i === idx ? 'bg-violet-600' : 'bg-slate-100'
          }`}
        />
      ))}
    </div>
  )
}

export function CapabilityPipelineTable({ taggedProjects, hideOffering = false }: Props) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
      <div className="flex items-center gap-2 px-5 pt-5 pb-4 border-b border-slate-100">
        <span className="text-violet-400"><FunnelSimple size={15} weight="bold" /></span>
        <p className="text-sm font-semibold text-slate-800">Tagged Opportunities</p>
        <span className="ml-auto text-xs text-slate-400">{taggedProjects.length} tag{taggedProjects.length !== 1 ? 's' : ''}</span>
      </div>

      {taggedProjects.length === 0 ? (
        <div className="px-5 py-8 flex flex-col items-center text-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center">
            <FunnelSimple size={20} weight="duotone" className="text-violet-400" />
          </div>
          <p className="text-sm font-medium text-slate-600">No opportunities tagged</p>
          <p className="text-xs text-slate-400">Use the pipeline edit form to tag opportunities with this capability</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left px-5 py-2.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Project</th>
                <th className="text-left px-3 py-2.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Client</th>
                <th className="text-left px-3 py-2.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider hidden sm:table-cell">Market</th>
                {!hideOffering && <th className="text-left px-3 py-2.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider hidden md:table-cell">Offering</th>}
                <th className="text-left px-3 py-2.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Stage</th>
                <th className="text-left px-3 py-2.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider hidden lg:table-cell">Tag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {taggedProjects.map((p) => {
                const marketMeta = MARKET_META[p.location as GeographicMarket]
                return (
                  <tr key={`${p.projectId}-${p.subCapabilityId}`} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3">
                      <Link
                        href={`/pipeline/${p.projectId}`}
                        className="font-medium text-slate-800 hover:text-violet-600 transition-colors line-clamp-1"
                      >
                        {p.projectName}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-slate-500 truncate max-w-[120px]">{p.client}</td>
                    <td className="px-3 py-3 hidden sm:table-cell">
                      {marketMeta ? (
                        <span title={p.location} className="whitespace-nowrap">
                          <FlagIcon iso={marketMeta.iso} /> {marketMeta.code}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    {!hideOffering && (
                      <td className="px-3 py-3 hidden md:table-cell">
                        <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">{p.subCapabilityName}</span>
                      </td>
                    )}
                    <td className="px-3 py-3">
                      <div className="flex flex-col gap-1">
                        <StageBar stage={p.stage} />
                        <span className="text-[10px] text-slate-500 whitespace-nowrap">
                          {ACTIVE_STAGE_SHORT[p.stage] ?? p.stage}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 hidden lg:table-cell">
                      {p.isPrimary ? (
                        <span className="text-[10px] bg-violet-100 text-violet-700 px-1.5 py-0.5 rounded-full font-medium">Primary</span>
                      ) : (
                        <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">Secondary</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
