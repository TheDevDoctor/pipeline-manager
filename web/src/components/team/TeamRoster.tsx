import { TeamRosterRow } from './TeamRosterRow'
import { Card } from '@/components/ui/Card'
import { Users } from '@phosphor-icons/react/dist/ssr'
import type { TeamMemberWithWorkload } from '@/lib/types/team'

interface Props {
  members: TeamMemberWithWorkload[]
}

const LEVEL_ORDER = ['partner', 'director', 'principal', 'em', 'sc', 'associate'] as const

export function TeamRoster({ members }: Props) {
  if (members.length === 0) {
    return (
      <Card>
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Users size={32} className="text-slate-300" weight="duotone" />
          <p className="text-sm text-slate-400">No team members found</p>
        </div>
      </Card>
    )
  }

  // Group by level for section headers
  const byLevel = LEVEL_ORDER.reduce<Record<string, TeamMemberWithWorkload[]>>((acc, lvl) => {
    const group = members.filter((m) => m.level === lvl)
    if (group.length > 0) acc[lvl] = group
    return acc
  }, {})

  return (
    <Card className="p-0 overflow-hidden">
      {/* Column headers */}
      <div
        className="grid items-center gap-4 px-4 py-2.5 border-b border-slate-100 bg-slate-50/60"
        style={{ gridTemplateColumns: '40px 1fr 140px 130px 160px 100px' }}
      >
        <div />
        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Name</p>
        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Level</p>
        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Status</p>
        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Allocation</p>
        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider text-right">Activity</p>
      </div>

      {/* Rows — grouped by level */}
      <div className="divide-y divide-slate-100/60 px-2 py-2">
        {Object.entries(byLevel).map(([, group]) => (
          <div key={group[0].level} className="py-1">
            {group.map((member) => (
              <TeamRosterRow key={member.id} member={member} />
            ))}
          </div>
        ))}
      </div>
    </Card>
  )
}
