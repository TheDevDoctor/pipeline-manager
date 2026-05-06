import { cn } from '@/lib/utils/cn'
import { CAPABILITY_ROLES } from '@/lib/constants/capabilities'
import type { CapabilityRole } from '@/lib/types/capabilities'

interface Props {
  role: CapabilityRole
  className?: string
}

export function RoleBadge({ role, className }: Props) {
  const cfg = CAPABILITY_ROLES[role]
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border',
        cfg.textColor,
        cfg.bgColor,
        cfg.borderColor,
        className,
      )}
    >
      {cfg.label}
    </span>
  )
}
