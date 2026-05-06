'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils/cn'
import { MemberLevelBadge } from './MemberLevelBadge'
import { MemberStatusBadge } from './MemberStatusBadge'
import { AllocationBar } from './AllocationBar'
import { CODE_TO_ISO } from '@/lib/constants/pipeline'
import { FlagIcon } from '@/components/ui/FlagIcon'
import type { TeamMemberWithWorkload } from '@/lib/types/team'

interface Props {
  member: TeamMemberWithWorkload
}

export function TeamRosterRow({ member }: Props) {
  const initials = member.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <Link
      href={`/team/${member.id}`}
      className={cn(
        'group grid items-center gap-4 px-4 py-3.5 rounded-xl transition-all duration-150',
        'hover:bg-slate-50 hover:shadow-[0_2px_12px_-2px_rgba(0,0,0,0.06)]',
        'hover:-translate-y-px',
        'border border-transparent hover:border-slate-200/80'
      )}
      style={{ gridTemplateColumns: '40px 1fr 140px 130px 160px 100px' }}
    >
      {/* Avatar */}
      <span className="w-8 h-8 rounded-full bg-violet-100 text-violet-700 text-xs font-bold flex items-center justify-center shrink-0 ring-2 ring-white">
        {initials}
      </span>

      {/* Name + title */}
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-violet-700 transition-colors">
          {member.name}
        </p>
        {member.additionalTitle && (
          <p className="text-xs text-slate-400 truncate">{member.additionalTitle}</p>
        )}
      </div>

      {/* Level */}
      <div>
        <MemberLevelBadge level={member.level} />
      </div>

      {/* Status */}
      <div>
        <MemberStatusBadge status={member.utilisationStatus} />
      </div>

      {/* Allocation bar */}
      <AllocationBar allocationPct={member.totalAllocationPct} />

      {/* Pipeline count + markets */}
      <div className="flex items-center gap-2 justify-end">
        {member.activeOpportunities.length > 0 && (
          <span className="text-xs text-slate-400 tabular-nums">
            {member.activeOpportunities.length} bid{member.activeOpportunities.length !== 1 ? 's' : ''}
          </span>
        )}
        <div className="flex items-center gap-0.5">
          {member.activeMarkets.slice(0, 3).map((code) => (
            <span key={code} title={code}>
              <FlagIcon iso={CODE_TO_ISO[code] ?? ''} />
            </span>
          ))}
          {member.activeMarkets.length > 3 && (
            <span className="text-xs text-slate-400">+{member.activeMarkets.length - 3}</span>
          )}
        </div>
      </div>
    </Link>
  )
}
