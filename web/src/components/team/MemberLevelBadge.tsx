import { cn } from '@/lib/utils/cn'
import { MARKET_TEAM_ROLE_LABELS } from '@/lib/constants/clients'
import type { TeamRole } from '@/lib/types/clients'

const LEVEL_STYLES: Record<TeamRole, string> = {
  partner:   'bg-violet-100 text-violet-800',
  principal: 'bg-blue-50 text-blue-700',
  director:  'bg-purple-50 text-purple-700',
  em:        'bg-slate-100 text-slate-700',
  sc:        'bg-slate-50 text-slate-600',
  associate: 'bg-slate-50 text-slate-500',
}

interface Props {
  level: TeamRole
  className?: string
}

export function MemberLevelBadge({ level, className }: Props) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium',
        LEVEL_STYLES[level],
        className
      )}
    >
      {MARKET_TEAM_ROLE_LABELS[level] ?? level}
    </span>
  )
}
