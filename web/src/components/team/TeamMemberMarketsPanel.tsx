import { Globe } from '@phosphor-icons/react/dist/ssr'
import { Card, CardHeader } from '@/components/ui/Card'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { CODE_TO_ISO } from '@/lib/constants/pipeline'
import { MARKET_TEAM_ROLE_LABELS } from '@/lib/constants/clients'
import type { TeamMemberDetail } from '@/lib/types/team'

interface Props {
  member: TeamMemberDetail
}

export function TeamMemberMarketsPanel({ member }: Props) {
  const markets = member.markets

  return (
    <Card className="p-0 overflow-hidden">
      <div className="px-5 pt-5 pb-4">
        <CardHeader
          icon={<Globe size={15} weight="bold" />}
          title="Market Assignments"
          meta={
            markets.length > 0 ? (
              <span className="text-xs font-semibold text-slate-500">{markets.length}</span>
            ) : undefined
          }
        />
      </div>
      {markets.length > 0 ? (
        <div className="px-5 pb-5 space-y-2">
          {markets.map((m) => (
            <div key={m.marketId} className="flex items-center gap-3">
              <FlagIcon iso={CODE_TO_ISO[m.marketCode] ?? ''} size="1.4em" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800">{m.marketName}</p>
                <p className="text-xs text-slate-400">
                  {MARKET_TEAM_ROLE_LABELS[m.role] ?? m.role}
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {m.marketCode}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-400 px-5 pb-5">No market assignments.</p>
      )}
    </Card>
  )
}
