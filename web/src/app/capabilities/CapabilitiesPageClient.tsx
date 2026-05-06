'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Compass, Heartbeat, GearSix, Briefcase, CurrencyCircleDollar, Brain, Leaf,
  Flask, Buildings, TrendUp, UsersThree, CaretRight, CaretDown, ArrowRight,
  ArrowUp, ArrowDown,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { CapabilitiesKpiBar } from '@/components/capabilities/CapabilitiesKpiBar'
import { MaturityBadge } from '@/components/capabilities/MaturityBadge'
import { formatCurrency } from '@/lib/utils/formatting'
import type { CapabilityWithMetrics, CapabilityDomain, CapabilityMaturity, CapabilityMaturitySummary } from '@/lib/types/capabilities'

const CAPABILITY_ICONS: Record<string, Icon> = {
  Compass, Heartbeat, GearSix, Briefcase, CurrencyCircleDollar, Brain, Leaf,
  Flask, Buildings, TrendUp, UsersThree,
}

interface Props {
  capabilities: CapabilityWithMetrics[]
  stats: { mappedOppCount: number; mappedProjectCount: number }
}

type MaturityFilter = 'all' | CapabilityMaturity | CapabilityMaturitySummary
type SortKey        = 'default' | 'revenue' | 'team' | 'opps'
type SortDir        = 'desc' | 'asc'

const GRID = 'grid-cols-[1fr_auto_56px_80px_56px_40px]'

export function CapabilitiesPageClient({ capabilities, stats }: Props) {
  const hcCaps = capabilities.filter((c) => c.domainApplicability === 'healthcare')
  const lsCaps = capabilities.filter((c) => c.domainApplicability === 'life_sciences')

  return (
    <div className="space-y-8">
      <CapabilitiesKpiBar capabilities={capabilities} stats={stats} />
      <CapabilitySection domain="healthcare" title="Healthcare" capabilities={hcCaps} />
      <CapabilitySection domain="life_sciences" title="Life Sciences" capabilities={lsCaps} />
    </div>
  )
}

function CapabilitySection({
  domain,
  title,
  capabilities,
}: {
  domain: CapabilityDomain
  title: string
  capabilities: CapabilityWithMetrics[]
}) {
  const [maturityFilter, setMaturityFilter] = useState<MaturityFilter>('all')
  const [sortKey,        setSortKey]        = useState<SortKey>('default')
  const [sortDir,        setSortDir]        = useState<SortDir>('desc')
  const [expanded,       setExpanded]       = useState<Set<string>>(new Set())

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) { next.delete(id) } else { next.add(id) }
      return next
    })

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => d === 'desc' ? 'asc' : 'desc')
    } else {
      setSortKey(key)
      setSortDir('desc')
    }
  }

  const filtered = capabilities
    .filter((c) => maturityFilter === 'all' || c.maturitySummary === maturityFilter)
    .sort((a, b) => {
      if (sortKey === 'default') return 0
      const mul = sortDir === 'desc' ? -1 : 1
      if (sortKey === 'revenue') return mul * (a.trailingRevenueUSD - b.trailingRevenueUSD)
      if (sortKey === 'team')    return mul * (a.teamDepth - b.teamDepth)
      if (sortKey === 'opps')    return mul * (a.activePipelineCount - b.activePipelineCount)
      return 0
    })

  const isHC = domain === 'healthcare'
  const accent = isHC
    ? { dot: 'bg-emerald-500', title: 'text-emerald-700', count: 'bg-emerald-100 text-emerald-700', rowOpen: 'border-emerald-400 bg-emerald-50/40 hover:bg-emerald-50/60' }
    : { dot: 'bg-blue-500',    title: 'text-blue-700',    count: 'bg-blue-100 text-blue-700',       rowOpen: 'border-blue-400 bg-blue-50/40 hover:bg-blue-50/60' }

  return (
    <div className="space-y-3">
      {/* Section header */}
      <div className="flex items-center gap-3">
        <span className={`w-2 h-2 rounded-full ${accent.dot}`} />
        <h2 className={`text-xs font-bold uppercase tracking-widest ${accent.title}`}>{title}</h2>
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${accent.count}`}>
          {capabilities.length}
        </span>
        <span className="flex-1 h-px bg-slate-100" />
      </div>

      {/* Maturity filter */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {(['all', 'core', 'incubating', 'mixed'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setMaturityFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              maturityFilter === f
                ? 'bg-slate-800 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-400 hover:text-slate-800'
            }`}
          >
            {f === 'all' ? 'All maturities' : f === 'mixed' ? 'Mixed' : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Accordion table */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] p-10 text-center">
          <p className="text-sm text-slate-500">No capabilities match the selected filter.</p>
          <button
            onClick={() => setMaturityFilter('all')}
            className="mt-3 text-xs text-violet-600 hover:text-violet-700 font-medium"
          >
            Clear filter
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
          {/* Column headers */}
          <div className={`grid ${GRID} items-center gap-4 px-5 py-3 border-b border-slate-100 bg-slate-50/60`}>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Capability</span>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide w-20 text-center">Maturity</span>
            <SortHeader label="Opps"    col="opps"    sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
            <SortHeader label="Revenue" col="revenue" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
            <SortHeader label="Team"    col="team"    sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
            <span />
          </div>

          <div className="divide-y divide-slate-100">
            {filtered.map((cap) => {
              const CapIcon = CAPABILITY_ICONS[cap.iconName] ?? Compass
              const isOpen = expanded.has(cap.id)

              return (
                <div key={cap.id}>
                  {/* Tier-1 capability row */}
                  <div className={`grid ${GRID} items-center gap-4 pl-4 pr-5 py-3.5 border-l-2 transition-colors ${isOpen ? accent.rowOpen : 'border-transparent hover:border-violet-200 hover:bg-slate-50/60'}`}>
                    <button
                      onClick={() => toggle(cap.id)}
                      className="flex items-center gap-2.5 text-left min-w-0"
                    >
                      <span className="text-slate-400 shrink-0 transition-transform duration-150">
                        {isOpen ? <CaretDown size={11} weight="bold" /> : <CaretRight size={11} weight="bold" />}
                      </span>
                      <span className="text-violet-400 shrink-0">
                        <CapIcon size={14} weight="bold" />
                      </span>
                      <span className="text-sm font-semibold text-slate-800 truncate">{cap.name}</span>
                    </button>

                    <div className="w-20 flex justify-center">
                      <MaturityBadge maturity={cap.maturitySummary} />
                    </div>

                    <p className="text-sm font-semibold text-slate-800 text-right tabular-nums">
                      {cap.activePipelineCount}
                    </p>

                    <p className="text-sm font-semibold text-slate-800 text-right tabular-nums">
                      {cap.trailingRevenueUSD > 0 ? formatCurrency(cap.trailingRevenueUSD) : '—'}
                    </p>

                    <p className="text-sm font-semibold text-slate-800 text-right tabular-nums">
                      {cap.teamDepth}
                    </p>

                    <Link
                      href={`/capabilities/${cap.slug}`}
                      className="flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition-colors"
                      onClick={(e) => e.stopPropagation()}
                      title={`View ${cap.name}`}
                    >
                      <ArrowRight size={14} weight="bold" />
                    </Link>
                  </div>

                  {/* Expanded sub-capability rows */}
                  {isOpen && cap.subCapabilities.length > 0 && (
                    <div className="border-t border-violet-100 bg-slate-50 divide-y divide-slate-100">
                      {cap.subCapabilities.map((sub) => (
                        <Link
                          key={sub.id}
                          href={`/capabilities/${cap.slug}/${sub.slug}`}
                          className={`grid ${GRID} items-center gap-4 pl-4 pr-5 py-2.5 hover:bg-violet-50/50 transition-colors group border-l-2 border-transparent hover:border-violet-200`}
                        >
                          <div className="flex items-center gap-2 pl-[30px] min-w-0">
                            <span className="w-3 h-px bg-slate-300 shrink-0" />
                            <span className="text-[13px] text-slate-600 truncate group-hover:text-violet-700 transition-colors">
                              {sub.name}
                            </span>
                          </div>

                          <div className="w-20 flex justify-center">
                            <MaturityBadge maturity={sub.maturity} />
                          </div>

                          <p className="text-xs text-slate-500 text-right tabular-nums">
                            {sub.activePipelineCount > 0 ? sub.activePipelineCount : '—'}
                          </p>

                          <p className="text-xs text-slate-500 text-right tabular-nums">
                            {sub.revenueUSD > 0 ? formatCurrency(sub.revenueUSD) : '—'}
                          </p>

                          <p className="text-xs text-slate-500 text-right tabular-nums">
                            {sub.memberCount > 0 ? sub.memberCount : '—'}
                          </p>

                          <div className="flex items-center justify-center w-8 h-8">
                            <ArrowRight
                              size={12}
                              weight="bold"
                              className="text-slate-300 group-hover:text-violet-500 transition-colors"
                            />
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function SortHeader({
  label, col, sortKey, sortDir, onSort,
}: {
  label:   string
  col:     SortKey
  sortKey: SortKey
  sortDir: SortDir
  onSort:  (col: SortKey) => void
}) {
  const active = sortKey === col
  return (
    <button
      type="button"
      onClick={() => onSort(col)}
      className={`flex items-center justify-end gap-1 text-[11px] font-semibold uppercase tracking-wide transition-colors ${
        active ? 'text-violet-600' : 'text-slate-500 hover:text-slate-700'
      }`}
    >
      {label}
      <span className={active ? 'text-violet-600' : 'text-slate-300'}>
        {active && sortDir === 'asc'
          ? <ArrowUp size={10} weight="bold" />
          : <ArrowDown size={10} weight="bold" />}
      </span>
    </button>
  )
}
