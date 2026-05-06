import { cn } from '@/lib/utils/cn'
import { CAPABILITY_DOMAINS } from '@/lib/constants/capabilities'
import type { CapabilityDomain } from '@/lib/types/capabilities'

const LABELS: Record<CapabilityDomain, string> = {
  healthcare:    'HC',
  life_sciences: 'LS',
}

interface Props {
  domain:    CapabilityDomain
  full?:     boolean      // show full label ("Healthcare") instead of abbreviated ("HC")
  className?: string
}

export function DomainBadge({ domain, full = false, className }: Props) {
  const cfg = CAPABILITY_DOMAINS[domain]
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
      {full ? cfg.label : LABELS[domain]}
    </span>
  )
}
