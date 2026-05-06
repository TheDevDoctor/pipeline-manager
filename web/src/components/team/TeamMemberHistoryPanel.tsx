import Link from 'next/link'
import { CheckCircle, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { Card, CardHeader } from '@/components/ui/Card'
import { MARKET_META } from '@/lib/constants/pipeline'
import { FlagIcon } from '@/components/ui/FlagIcon'
import type { TeamMemberDetail } from '@/lib/types/team'

interface Props {
  member: TeamMemberDetail
}

export function TeamMemberHistoryPanel({ member }: Props) {
  const won = member.wonProjects

  return (
    <Card className="p-0 overflow-hidden">
      <div className="px-5 pt-5 pb-4">
        <CardHeader
          icon={<CheckCircle size={15} weight="bold" />}
          title="Won Projects"
          meta={
            won.length > 0 ? (
              <span className="text-xs font-semibold text-slate-500">{won.length}</span>
            ) : undefined
          }
        />
      </div>
      {won.length > 0 ? (
        <div className="divide-y divide-slate-100 px-3 pb-3">
          {won.map((p) => (
            <Link
              key={p.projectId}
              href={`/projects/${p.projectId}`}
              className="flex items-center gap-3 px-2 py-2.5 rounded-lg hover:bg-slate-50 transition-colors group"
            >
              <FlagIcon iso={MARKET_META[p.location as keyof typeof MARKET_META]?.iso ?? ''} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate group-hover:text-violet-700">{p.client}</p>
                <p className="text-xs text-slate-400 truncate">
                  {p.roleOnOpportunity ?? 'Team member'}
                  {p.wonDate && ` · Won ${new Date(p.wonDate).getFullYear()}`}
                </p>
              </div>
              <ArrowRight size={13} className="text-slate-300 group-hover:text-violet-400 shrink-0 transition-colors" />
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-400 px-5 pb-5">No won projects recorded yet.</p>
      )}
    </Card>
  )
}
