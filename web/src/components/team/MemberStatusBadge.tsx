import { cn } from '@/lib/utils/cn'
import type { UtilisationStatus } from '@/lib/types/team'

const STATUS_CONFIG: Record<UtilisationStatus, { label: string; dot: string; text: string; bg: string }> = {
  available: { label: 'Available',  dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50' },
  partial:   { label: 'Partial',    dot: 'bg-amber-400',   text: 'text-amber-700',   bg: 'bg-amber-50'   },
  full:      { label: 'Full',       dot: 'bg-violet-500',  text: 'text-violet-700',  bg: 'bg-violet-50'  },
  over:      { label: 'Over 100%',  dot: 'bg-rose-500',    text: 'text-rose-700',    bg: 'bg-rose-50'    },
}

interface Props {
  status: UtilisationStatus
  className?: string
}

export function MemberStatusBadge({ status, className }: Props) {
  const cfg = STATUS_CONFIG[status]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium',
        cfg.bg,
        cfg.text,
        className
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', cfg.dot)} />
      {cfg.label}
    </span>
  )
}
