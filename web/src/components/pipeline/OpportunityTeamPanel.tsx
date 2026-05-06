import Link from 'next/link'
import { Users, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { cn } from '@/lib/utils/cn'
import type { OpportunityTeamMember } from '@/lib/types/team'

const LEVEL_LABELS: Record<string, string> = {
  partner:   'Partner',
  principal: 'Principal',
  director:  'Director',
  em:        'Engagement Manager',
  sc:        'Senior Consultant',
  associate: 'Associate',
}

const ROLE_STYLES: Record<string, string> = {
  'Lead Partner':          'text-violet-700 bg-violet-50 ring-violet-200',
  'Subject Matter Expert': 'text-blue-700 bg-blue-50 ring-blue-200',
  'Proposal Lead':         'text-amber-700 bg-amber-50 ring-amber-200',
  'Support':               'text-slate-600 bg-slate-100 ring-slate-200',
}

interface Props {
  team: OpportunityTeamMember[]
}

export function OpportunityTeamPanel({ team }: Props) {
  if (team.length === 0) return null

  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] p-5">
      {/* Header */}
      <div className="flex items-center gap-2 pb-3 mb-4 border-b border-slate-100">
        <span className="text-violet-400 shrink-0"><Users size={15} weight="bold" /></span>
        <p className="text-sm font-semibold text-slate-800">Bid Team</p>
        <span className="ml-auto text-xs font-semibold text-slate-500">{team.length}</span>
      </div>

      <div className="space-y-1">
        {team.map((member) => (
          <Link
            key={member.id}
            href={`/team/${member.teamMemberId}`}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors group"
          >
            {/* Avatar */}
            <span className="w-8 h-8 rounded-full bg-violet-100 text-violet-700 text-xs font-bold flex items-center justify-center shrink-0">
              {member.memberName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
            </span>

            {/* Name + level */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-800 truncate group-hover:text-violet-700 transition-colors">
                {member.memberName}
              </p>
              <p className="text-xs text-slate-400">
                {LEVEL_LABELS[member.memberLevel] ?? member.memberLevel}
              </p>
            </div>

            {/* Role pill */}
            <span className={cn(
              'text-[10px] font-semibold px-2 py-0.5 rounded-full ring-1 whitespace-nowrap shrink-0 hidden sm:inline-flex',
              ROLE_STYLES[member.roleOnOpportunity] ?? 'text-slate-600 bg-slate-100 ring-slate-200'
            )}>
              {member.roleOnOpportunity}
            </span>

            {/* Allocation % */}
            {member.allocationPct != null && (
              <span className="text-sm font-bold text-violet-600 tabular-nums shrink-0 w-10 text-right">
                {member.allocationPct}%
              </span>
            )}

            {/* Date range */}
            {(member.startDate || member.endDate) && (
              <span className="text-xs text-slate-400 whitespace-nowrap shrink-0 hidden lg:block">
                {member.startDate ?? ''}{member.endDate ? ` → ${member.endDate}` : ''}
              </span>
            )}

            <ArrowRight size={13} className="text-slate-300 group-hover:text-violet-400 shrink-0 transition-colors" />
          </Link>
        ))}
      </div>
    </div>
  )
}
