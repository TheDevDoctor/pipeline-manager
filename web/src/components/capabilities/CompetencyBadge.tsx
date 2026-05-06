import { cn } from '@/lib/utils/cn'
import { COMPETENCY_LEVELS } from '@/lib/constants/capabilities'
import type { CompetencyLevel } from '@/lib/types/capabilities'

interface Props {
  level: CompetencyLevel | null
  showTooltip?: boolean
  className?: string
}

export function CompetencyBadge({ level, showTooltip, className }: Props) {
  if (!level) return null
  const cfg = COMPETENCY_LEVELS[level]
  return (
    <span
      title={showTooltip ? cfg.description : undefined}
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
