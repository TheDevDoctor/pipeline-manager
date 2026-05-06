import Link from 'next/link'
import { Briefcase, Funnel, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { Card, CardHeader } from '@/components/ui/Card'
import { cn } from '@/lib/utils/cn'
import { MARKET_META } from '@/lib/constants/pipeline'
import { FlagIcon } from '@/components/ui/FlagIcon'
import type { TeamMemberDetail } from '@/lib/types/team'

const PROB_STYLES: Record<string, string> = {
  'Confirmed Revenue': 'text-emerald-700 bg-emerald-50',
  'High Probability':  'text-blue-700 bg-blue-50',
  'Moderate Probability': 'text-amber-700 bg-amber-50',
  'Low Probability':   'text-rose-700 bg-rose-50',
}

const RAG_DOT: Record<string, string> = {
  Green: 'bg-emerald-500',
  Amber: 'bg-amber-400',
  Red:   'bg-rose-500',
}


interface Props {
  member: TeamMemberDetail
}

export function TeamMemberWorkloadPanel({ member }: Props) {
  const hasProjects = member.activeProjects.length > 0
  const hasOpps = member.activeOpportunities.length > 0

  return (
    <div className="space-y-4">
      {/* Delivery projects */}
      <Card className="p-0 overflow-hidden">
        <div className="px-5 pt-5 pb-4">
          <CardHeader
            icon={<Briefcase size={15} weight="bold" />}
            title="Active Projects"
            meta={
              hasProjects ? (
                <span className="text-xs font-semibold text-slate-500">{member.activeProjects.length}</span>
              ) : undefined
            }
          />
        </div>
        {hasProjects ? (
          <div className="divide-y divide-slate-100 px-3 pb-3">
            {member.activeProjects.map((p) => (
              <Link
                key={p.projectId}
                href={`/projects/${p.projectId}`}
                className="flex items-center gap-3 px-2 py-2.5 rounded-lg hover:bg-slate-50 transition-colors group"
              >
                <span className={cn('w-2 h-2 rounded-full shrink-0', RAG_DOT[p.ragStatus] ?? 'bg-slate-300')} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate group-hover:text-violet-700">{p.client}</p>
                  <p className="text-xs text-slate-400 truncate">{p.roleOnProject} · {p.allocationPct}% allocated</p>
                </div>
                <ArrowRight size={13} className="text-slate-300 group-hover:text-violet-400 shrink-0 transition-colors" />
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400 px-5 pb-5">Not allocated to any active projects.</p>
        )}
      </Card>

      {/* Pipeline opportunities */}
      <Card className="p-0 overflow-hidden">
        <div className="px-5 pt-5 pb-4">
          <CardHeader
            icon={<Funnel size={15} weight="bold" />}
            title="Pipeline Involvement"
            meta={
              hasOpps ? (
                <span className="text-xs font-semibold text-slate-500">{member.activeOpportunities.length}</span>
              ) : undefined
            }
          />
        </div>
        {hasOpps ? (
          <div className="divide-y divide-slate-100 px-3 pb-3">
            {member.activeOpportunities.map((o) => (
              <Link
                key={o.opportunityId}
                href={`/pipeline/${o.opportunityId}`}
                className="flex items-center gap-3 px-2 py-2.5 rounded-lg hover:bg-slate-50 transition-colors group"
              >
                <FlagIcon iso={MARKET_META[o.location as keyof typeof MARKET_META]?.iso ?? ''} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate group-hover:text-violet-700">{o.client}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={cn('text-[10px] font-medium px-1.5 py-0.5 rounded', PROB_STYLES[o.probabilityCategory] ?? 'text-slate-500 bg-slate-50')}>
                      {o.probabilityCategory.replace(' Probability', '').replace(' Revenue', '')}
                    </span>
                    <span className="text-[10px] text-slate-400">{o.stage}</span>
                    <span className="text-[10px] text-slate-400">· {o.roleOnOpportunity}</span>
                  </div>
                </div>
                <ArrowRight size={13} className="text-slate-300 group-hover:text-violet-400 shrink-0 transition-colors" />
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400 px-5 pb-5">Not tagged to any active pipeline opportunities.</p>
        )}
      </Card>
    </div>
  )
}
