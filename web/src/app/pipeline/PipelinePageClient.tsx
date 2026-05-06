'use client'

import { useState, useMemo, useRef, useEffect } from 'react'
import Link from 'next/link'
import { ArrowUp, ArrowDown, Funnel, MagnifyingGlass, X, CaretDown, Table, ListBullets } from '@phosphor-icons/react/dist/ssr'
import { EmptyState } from '@/components/ui/EmptyState'
import { cn } from '@/lib/utils/cn'
import type { Project, PipelineStage, ProbabilityCategory, GeographicMarket } from '@/lib/types/pipeline'
import type { ProjectBidTeamMember } from '@/lib/data/pipeline'
import { ALL_MARKETS, filterProjectsByRegion } from '@/lib/utils/pipeline-calculations'
import { useFilter } from '@/lib/context/FilterContext'
import { StageCell, ProbCell, RevenueCell } from '@/components/pipeline/PipelineCells'
import { ALL_STAGES, STAGE_ORDER, MARKET_META, PROB_CONFIG } from '@/lib/constants/pipeline'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { BdSprintView } from '@/components/pipeline/bd-sprint/BdSprintView'
import type { BdSprint, BdSprintItemWithProject } from '@/lib/types/bd-sprint'

const PROB_CATS: ProbabilityCategory[] = [
  'Confirmed Revenue', 'High Probability', 'Moderate Probability', 'Low Probability',
]

type SortKey = 'name' | 'client' | 'stage' | 'location' | 'estimatedProbabilityPct' | 'practiceRevenueUSD'
type SortDir = 'asc' | 'desc'

// ─── MultiSelect ─────────────────────────────────────────────────────────────

function MultiSelect<T extends string,>({
  selected,
  onChange,
  options,
  available,
  label,
  plural,
  renderOption,
}: {
  selected: T[]
  onChange: (v: T[]) => void
  options: readonly T[]
  available: ReadonlySet<T>
  label: string
  plural?: string
  renderOption?: (o: T) => React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handle = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [open])

  const toggle = (o: T) =>
    onChange(selected.includes(o) ? selected.filter((x) => x !== o) : [...selected, o])

  const pluralLabel = plural ?? `${label}s`
  const buttonText =
    selected.length === 0
      ? `All ${pluralLabel}`
      : selected.length === 1
      ? selected[0]
      : `${selected.length} ${pluralLabel}`

  const isActive = selected.length > 0

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex items-center gap-1.5 text-xs border rounded-lg px-3 py-1.5 transition-colors whitespace-nowrap',
          isActive
            ? 'border-violet-300 text-violet-700 bg-violet-50'
            : 'border-slate-200 text-slate-600 bg-white hover:border-slate-300 hover:text-slate-800',
          open && 'ring-2 ring-violet-500/20 border-violet-300 outline-none'
        )}
      >
        {isActive && (
          <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-violet-600 text-[10px] font-bold text-white leading-none">
            {selected.length}
          </span>
        )}
        <span className="max-w-[140px] truncate">{buttonText}</span>
        <CaretDown
          size={10}
          weight="bold"
          className={cn('shrink-0 text-current opacity-50 transition-transform duration-150', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-[calc(100%+6px)] z-50 min-w-[210px] rounded-xl border border-slate-200 bg-white shadow-[0_8px_32px_-4px_rgba(0,0,0,0.14)] overflow-hidden">
          {isActive && (
            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 bg-slate-50/60">
              <span className="text-[11px] text-slate-500">
                {selected.length} selected
              </span>
              <button
                onClick={() => onChange([])}
                className="text-[11px] font-semibold text-violet-600 hover:text-violet-700 transition-colors"
              >
                Clear
              </button>
            </div>
          )}
          <div className="max-h-60 overflow-y-auto py-1">
            {options.map((o) => {
              const checked = selected.includes(o)
              const enabled = checked || available.has(o)
              return (
                <button
                  key={o}
                  onClick={() => enabled && toggle(o)}
                  disabled={!enabled}
                  className={cn(
                    'flex w-full items-center gap-2.5 px-3 py-[7px] text-left transition-colors group',
                    enabled ? 'hover:bg-slate-50 cursor-pointer' : 'opacity-35 cursor-not-allowed'
                  )}
                >
                  <span
                    className={cn(
                      'h-[15px] w-[15px] shrink-0 rounded-[4px] border flex items-center justify-center transition-colors',
                      checked
                        ? 'bg-violet-600 border-violet-600'
                        : enabled
                        ? 'border-slate-300 bg-white group-hover:border-slate-400'
                        : 'border-slate-200 bg-slate-50'
                    )}
                  >
                    {checked && (
                      <svg width="8" height="6" viewBox="0 0 8 6" fill="none">
                        <path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                  <span className={cn('text-xs flex-1', checked ? 'font-medium text-slate-800' : 'text-slate-600')}>
                    {renderOption ? renderOption(o) : o}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Avatar stack ─────────────────────────────────────────────────────────────

function AvatarStack({ members }: { members: ProjectBidTeamMember[] }) {
  const shown = members.slice(0, 3)
  const overflow = members.length - shown.length
  if (members.length === 0) return null
  return (
    <div className="flex items-center -space-x-1.5">
      {shown.map((m, i) => (
        <span
          key={i}
          title={m.memberName}
          className="w-6 h-6 rounded-full bg-violet-100 text-violet-700 text-[9px] font-bold flex items-center justify-center ring-2 ring-white shrink-0"
        >
          {m.memberName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
        </span>
      ))}
      {overflow > 0 && (
        <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 text-[9px] font-bold flex items-center justify-center ring-2 ring-white shrink-0">
          +{overflow}
        </span>
      )}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

type ProjectWithTeam = Project & { bidTeam: ProjectBidTeamMember[] }

const FILTER_STORAGE_KEY = 'pipeline-filter-state'

type SavedFilterState = {
  viewMode: 'table' | 'sprint'
  stages: PipelineStage[]
  probs: ProbabilityCategory[]
  markets: GeographicMarket[]
  clients: string[]
  search: string
  showArchived: boolean
  sort: { key: SortKey; dir: SortDir }
}

function loadSaved(): Partial<SavedFilterState> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = sessionStorage.getItem(FILTER_STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function PipelinePageClient({
  projects,
  currentSprint,
  sprintItems,
}: {
  projects: ProjectWithTeam[]
  currentSprint: BdSprint
  sprintItems: BdSprintItemWithProject[]
}) {
  const [viewMode, setViewMode] = useState<'table' | 'sprint'>(() => loadSaved().viewMode ?? 'table')
  const [stages, setStages]   = useState<PipelineStage[]>(() => loadSaved().stages ?? [])
  const [probs, setProbs]     = useState<ProbabilityCategory[]>(() => loadSaved().probs ?? [])
  const [markets, setMarkets] = useState<GeographicMarket[]>(() => loadSaved().markets ?? [])
  const [clients, setClients] = useState<string[]>(() => loadSaved().clients ?? [])
  const [search, setSearch]   = useState(() => loadSaved().search ?? '')
  const [showArchived, setShowArchived] = useState(() => loadSaved().showArchived ?? false)
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>(() => loadSaved().sort ?? { key: 'practiceRevenueUSD', dir: 'desc' })

  // Persist filter state to sessionStorage so it survives navigation
  useEffect(() => {
    try {
      const state: SavedFilterState = { viewMode, stages, probs, markets, clients, search, showArchived, sort }
      sessionStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(state))
    } catch {
      // sessionStorage unavailable — ignore
    }
  }, [viewMode, stages, probs, markets, clients, search, showArchived, sort])

  const { region } = useFilter()

  // Pre-filter by global region before local filters apply
  const regionProjects = useMemo(
    () => filterProjectsByRegion(projects, region) as ProjectWithTeam[],
    [projects, region]
  )

  // BD Sprint — eligible pool: active early-stage, non-archived, respects region filter
  const sprintEligible = useMemo(
    () => regionProjects.filter(
      p => !p.archived && (p.stage === 'Exploratory Discussions' || p.stage === 'Proposal Under Development')
    ),
    [regionProjects]
  )

  const allClients = useMemo(
    () => [...new Set(regionProjects.map((p) => p.client))].sort(),
    [regionProjects]
  )

  // Base: projects filtered by search + archived toggle only
  const base = useMemo(() => {
    const q = search.trim().toLowerCase()
    return regionProjects
      .filter((p) => showArchived || !p.archived)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.client.toLowerCase().includes(q))
  }, [regionProjects, search, showArchived])

  // Available options for each dimension = unique values from base filtered by all OTHER active dimensions
  const availableStages = useMemo(() =>
    new Set(base
      .filter((p) => probs.length === 0   || probs.includes(p.probabilityCategory))
      .filter((p) => markets.length === 0 || markets.includes(p.location))
      .filter((p) => clients.length === 0 || clients.includes(p.client))
      .map((p) => p.stage)
    ), [base, probs, markets, clients])

  const availableProbs = useMemo(() =>
    new Set(base
      .filter((p) => stages.length === 0  || stages.includes(p.stage))
      .filter((p) => markets.length === 0 || markets.includes(p.location))
      .filter((p) => clients.length === 0 || clients.includes(p.client))
      .map((p) => p.probabilityCategory)
    ), [base, stages, markets, clients])

  const availableMarkets = useMemo(() =>
    new Set(base
      .filter((p) => stages.length === 0  || stages.includes(p.stage))
      .filter((p) => probs.length === 0   || probs.includes(p.probabilityCategory))
      .filter((p) => clients.length === 0 || clients.includes(p.client))
      .map((p) => p.location)
    ), [base, stages, probs, clients])

  const availableClients = useMemo(() =>
    new Set(base
      .filter((p) => stages.length === 0  || stages.includes(p.stage))
      .filter((p) => probs.length === 0   || probs.includes(p.probabilityCategory))
      .filter((p) => markets.length === 0 || markets.includes(p.location))
      .map((p) => p.client)
    ), [base, stages, probs, markets])

  const filtered = useMemo(() =>
    base
      .filter((p) => stages.length === 0  || stages.includes(p.stage))
      .filter((p) => probs.length === 0   || probs.includes(p.probabilityCategory))
      .filter((p) => markets.length === 0 || markets.includes(p.location))
      .filter((p) => clients.length === 0 || clients.includes(p.client))
      .sort((a, b) => {
        let cmp: number
        if (sort.key === 'stage') {
          cmp = STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage]
        } else {
          const av = a[sort.key as keyof Project]
          const bv = b[sort.key as keyof Project]
          cmp = typeof av === 'string' ? av.localeCompare(String(bv)) : Number(av) - Number(bv)
        }
        return sort.dir === 'asc' ? cmp : -cmp
      })
  , [base, stages, probs, markets, clients, sort])

  const toggleSort = (key: SortKey) => {
    setSort((s) => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' })
  }

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sort.key !== col) return <span className="text-slate-300 text-[11px]">↕</span>
    return sort.dir === 'asc'
      ? <ArrowUp size={11} className="text-violet-600" />
      : <ArrowDown size={11} className="text-violet-600" />
  }

  const activeFilterCount = stages.length + probs.length + markets.length + clients.length

  const clearAllFilters = () => {
    setStages([]); setProbs([]); setMarkets([]); setClients([])
  }

  // BD Sprint view
  if (viewMode === 'sprint') {
    return (
      <div className="space-y-4 w-full">
        {/* View switcher */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setViewMode('table')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 bg-white hover:border-slate-300 hover:text-slate-800 transition-colors"
          >
            <Table size={13} weight="bold" />
            Table
          </button>
          <button
            onClick={() => setViewMode('sprint')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-violet-600 text-xs font-semibold text-white bg-violet-600"
          >
            <ListBullets size={13} weight="bold" />
            BD Sprint
          </button>
        </div>

        <BdSprintView
          key={currentSprint.id}
          sprint={currentSprint}
          items={sprintItems}
          eligibleOpportunities={sprintEligible}
        />
      </div>
    )
  }

  return (
    <div className="space-y-3 w-full">
      {/* View switcher */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => setViewMode('table')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-violet-600 text-xs font-semibold text-white bg-violet-600"
        >
          <Table size={13} weight="bold" />
          Table
        </button>
        <button
          onClick={() => setViewMode('sprint')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 bg-white hover:border-slate-300 hover:text-slate-800 transition-colors"
        >
          <ListBullets size={13} weight="bold" />
          BD Sprint
        </button>
      </div>

      {/* Search + Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">

          {/* Search input */}
          <div className="relative min-w-[200px] flex-1 max-w-[300px]">
            <MagnifyingGlass
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects or clients…"
              className="w-full text-xs border border-slate-200 rounded-lg pl-8 pr-7 py-1.5 text-slate-700 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 transition-colors"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Divider */}
          <div className="h-5 w-px bg-slate-200 shrink-0 mx-0.5" />

          {/* Filter icon */}
          <Funnel size={14} className="text-slate-400 shrink-0" />

          {/* Multi-select filters */}
          <MultiSelect
            selected={stages}
            onChange={setStages}
            options={ALL_STAGES}
            available={availableStages}
            label="Stage"
          />
          <MultiSelect
            selected={probs}
            onChange={setProbs}
            options={PROB_CATS}
            available={availableProbs}
            label="Probability"
            plural="Probabilities"
            renderOption={(o) => (
              <span className="flex items-center gap-2">
                <span className={cn('inline-block h-1.5 w-1.5 rounded-full', PROB_CONFIG[o].barColor)} />
                {PROB_CONFIG[o].label}
              </span>
            )}
          />
          <MultiSelect
            selected={markets}
            onChange={setMarkets}
            options={ALL_MARKETS as readonly GeographicMarket[]}
            available={availableMarkets}
            label="Market"
            renderOption={(o) => (
              <span className="flex items-center gap-2">
                <FlagIcon iso={MARKET_META[o]?.iso ?? ''} />
                <span>{o}</span>
              </span>
            )}
          />
          <MultiSelect
            selected={clients}
            onChange={setClients}
            options={allClients}
            available={availableClients}
            label="Client"
          />

          {/* Clear filters */}
          {activeFilterCount > 0 && (
            <button
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-600 transition-colors ml-0.5"
            >
              <X size={11} />
              Clear
            </button>
          )}

          {/* Show archived */}
          <label className="flex items-center gap-2 text-xs text-slate-500 ml-auto cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded"
            />
            Show archived
          </label>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                {(([
                  { key: 'name'                     as SortKey, label: 'Project'     },
                  { key: 'client'                   as SortKey, label: 'Client'      },
                  { key: 'location'                 as SortKey, label: 'Mkt', title: 'Market' },
                  { key: 'stage'                    as SortKey, label: 'Stage'       },
                  { key: 'estimatedProbabilityPct'  as SortKey, label: 'Probability' },
                  { key: 'practiceRevenueUSD'            as SortKey, label: 'Practice Revenue' },
                  { label: 'Team' },
                ]) as { key?: SortKey; label: string; title?: string }[]).map((col) => (
                  <th
                    key={col.label}
                    title={col.title}
                    className={cn(
                      'px-4 py-2.5 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap',
                      col.key && 'cursor-pointer hover:text-slate-800 select-none'
                    )}
                    onClick={() => col.key && toggleSort(col.key)}
                  >
                    <span className="flex items-center gap-1">
                      {col.label}
                      {col.key && <SortIcon col={col.key} />}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.length === 0 ? (
                <tr><td colSpan={7}><EmptyState /></td></tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-4 w-[280px] max-w-[280px]">
                      <Link
                        href={p.stage === 'Project Won' ? `/projects/${p.id}?returnTo=/pipeline` : `/pipeline/${p.id}?returnTo=/pipeline`}
                        className="font-medium text-slate-800 hover:text-violet-700 transition-colors line-clamp-1 block"
                      >
                        {p.name}
                      </Link>
                    </td>
                    <td className="px-4 py-4 w-[160px] max-w-[160px] whitespace-nowrap overflow-hidden">
                      {p.accountId ? (
                        <Link
                          href={`/clients/${MARKET_META[p.location]?.code.toLowerCase()}/${p.accountId}?returnTo=/pipeline`}
                          className="text-slate-600 hover:text-violet-700 transition-colors truncate block"
                        >
                          {p.client}
                        </Link>
                      ) : (
                        <span className="text-slate-600 truncate block">{p.client}</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5" title={p.location}>
                        <FlagIcon iso={MARKET_META[p.location]?.iso ?? ''} />
                        <span className="text-[11px] font-medium text-slate-500">{MARKET_META[p.location]?.code ?? p.location}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <StageCell stage={p.stage} />
                    </td>
                    <td className="px-4 py-4">
                      <ProbCell category={p.probabilityCategory} pct={p.estimatedProbabilityPct} />
                    </td>
                    <td className="px-4 py-4">
                      <RevenueCell fixed={p.practiceFixedUSD} variable={p.practiceVariableUSD} />
                    </td>
                    <td className="px-4 py-4">
                      <AvatarStack members={p.bidTeam} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-slate-100">
          <span className="text-xs text-slate-400">{filtered.length} of {regionProjects.length} opportunities</span>
        </div>
      </div>
    </div>
  )
}
