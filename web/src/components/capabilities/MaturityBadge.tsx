import { cn } from '@/lib/utils/cn'
import { CAPABILITY_MATURITY } from '@/lib/constants/capabilities'
import type { CapabilityMaturity, CapabilityMaturitySummary } from '@/lib/types/capabilities'

interface Props {
  maturity: CapabilityMaturity | CapabilityMaturitySummary
  className?: string
}

export function MaturityBadge({ maturity, className }: Props) {
  if (maturity === 'mixed') {
    return (
      <span
        className={cn(
          'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide border',
          'text-amber-700 bg-amber-50 border-amber-200',
          className,
        )}
      >
        Mixed
      </span>
    )
  }
  const cfg = CAPABILITY_MATURITY[maturity]
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide border',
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
