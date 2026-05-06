import type { FlagComponent } from 'country-flag-icons/react/3x2'
import SA from 'country-flag-icons/react/3x2/SA'
import AE from 'country-flag-icons/react/3x2/AE'
import QA from 'country-flag-icons/react/3x2/QA'
import KW from 'country-flag-icons/react/3x2/KW'
import BH from 'country-flag-icons/react/3x2/BH'
import OM from 'country-flag-icons/react/3x2/OM'
import IN from 'country-flag-icons/react/3x2/IN'

const FLAGS: Record<string, FlagComponent> = {
  SA, AE, QA, KW, BH, OM, IN,
}

interface Props {
  iso: string
  className?: string
  /** Override width; height scales proportionally at 3:2 ratio. Default: '1.2em' */
  size?: string
}

export function FlagIcon({ iso, className, size = '1.2em' }: Props) {
  const Flag = FLAGS[iso?.toUpperCase()]
  if (!Flag) return <span className="text-slate-300 text-xs">—</span>
  return (
    <Flag
      className={className}
      style={{ width: size, height: `calc(${size} * 2 / 3)`, display: 'inline-block', verticalAlign: 'middle' }}
      title={iso}
    />
  )
}
