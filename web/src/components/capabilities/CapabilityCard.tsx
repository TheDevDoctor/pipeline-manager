import Link from 'next/link'
import {
  Compass, Heartbeat, GearSix, Briefcase, CurrencyCircleDollar, Brain, Leaf,
  Flask, Buildings, TrendUp, UsersThree,
} from '@phosphor-icons/react/dist/ssr'
import type { Icon } from '@phosphor-icons/react'
import { MaturityBadge } from './MaturityBadge'
import { DomainBadge } from './DomainBadge'
import { formatCurrency } from '@/lib/utils/formatting'
import type { CapabilityWithMetrics } from '@/lib/types/capabilities'

const CAPABILITY_ICONS: Record<string, Icon> = {
  Compass,
  Heartbeat,
  GearSix,
  Briefcase,
  CurrencyCircleDollar,
  Brain,
  Leaf,
  Flask,
  Buildings,
  TrendUp,
  UsersThree,
}

interface Props {
  capability: CapabilityWithMetrics
}

export function CapabilityCard({ capability }: Props) {
  const Icon = CAPABILITY_ICONS[capability.iconName] ?? Compass
  const visibleSubs = capability.subCapabilities.slice(0, 3)
  const overflowCount = capability.subCapabilities.length - visibleSubs.length

  return (
    <Link
      href={`/capabilities/${capability.slug}`}
      className="group block bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_32px_-4px_rgba(0,0,0,0.10)] hover:border-slate-300"
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-slate-100">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-violet-400 shrink-0">
              <Icon size={15} weight="bold" />
            </span>
            <p className="text-sm font-semibold text-slate-800 leading-snug">{capability.name}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 pt-px">
            <DomainBadge domain={capability.domainApplicability} />
            <MaturityBadge maturity={capability.maturity} />
          </div>
        </div>
      </div>

      <div className="px-5 py-4 space-y-4">
        {/* Sub-capability pills */}
        <div className="flex flex-wrap gap-1.5 min-h-[22px]">
          {visibleSubs.map((s) => (
            <span
              key={s.id}
              className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600"
            >
              {s.name}
            </span>
          ))}
          {overflowCount > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-400">
              +{overflowCount} more
            </span>
          )}
        </div>

        {/* Metrics row */}
        <div className="grid grid-cols-3 divide-x divide-slate-100">
          <div className="text-center pr-2">
            <p className="text-lg font-bold text-slate-900 leading-none tabular-nums">
              {capability.activePipelineCount}
            </p>
            <p className="text-[10px] text-slate-400 mt-1">Active opps</p>
          </div>
          <div className="text-center px-2">
            <p className="text-lg font-bold text-slate-900 leading-none tabular-nums">
              {capability.trailingRevenueUSD > 0 ? formatCurrency(capability.trailingRevenueUSD) : '—'}
            </p>
            <p className="text-[10px] text-slate-400 mt-1">Pipeline rev.</p>
          </div>
          <div className="text-center pl-2">
            <p className="text-lg font-bold text-slate-900 leading-none tabular-nums">
              {capability.teamDepth}
            </p>
            <p className="text-[10px] text-slate-400 mt-1">Team depth</p>
          </div>
        </div>
      </div>
    </Link>
  )
}
