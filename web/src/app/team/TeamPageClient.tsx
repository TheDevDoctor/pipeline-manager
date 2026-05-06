'use client'

import { useState, useMemo, useRef, useEffect } from 'react'
import { List, ChartBar, MagnifyingGlass, X, CaretDown } from '@phosphor-icons/react'
import { cn } from '@/lib/utils/cn'
import { TeamKpiBar } from '@/components/team/TeamKpiBar'
import { TeamRoster } from '@/components/team/TeamRoster'
import { TeamGantt } from '@/components/team/TeamGantt'
import type { TeamMemberWithWorkload, GanttRow, UtilisationStatus } from '@/lib/types/team'
import type { TeamRole } from '@/lib/types/clients'

type ViewMode = 'roster' | 'gantt'

interface Props {
  members: TeamMemberWithWorkload[]
  ganttRows: GanttRow[]
}

// ─── Constants ───────────────────────────────────────────────────────────────

const LEVEL_OPTIONS: TeamRole[] = ['partner', 'principal', 'director', 'em', 'sc', 'associate']
const LEVEL_LABELS: Record<TeamRole, string> = {
  partner: 'Partner',
  principal: 'Principal',
  director: 'Director',
  em: 'Engagement Manager',
  sc: 'Senior Consultant',
  associate: 'Associate',
}

const STATUS_OPTIONS: UtilisationStatus[] = ['available', 'partial', 'full', 'over']
const STATUS_LABELS: Record<UtilisationStatus, string> = {
  available: 'Available',
  partial: 'Partial',
  full: 'Fully allocated',
  over: 'Over capacity',
}
const STATUS_COLORS: Record<UtilisationStatus, string> = {
  available: 'bg-emerald-400',
  partial: 'bg-amber-400',
  full: 'bg-blue-400',
  over: 'bg-rose-400',
}

// ─── MultiSelect ─────────────────────────────────────────────────────────────

function MultiSelect<T extends string>({
  selected,
  onChange,
  options,
  available,
  label,
  plural,
  renderOption,
  getButtonLabel,
}: {
  selected: T[]
  onChange: (v: T[]) => void
  options: readonly T[]
  available: ReadonlySet<T>
  label: string
  plural?: string
  renderOption?: (o: T) => React.ReactNode
  getButtonLabel?: (o: T) => string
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
      ? (getButtonLabel ? getButtonLabel(selected[0]) : selected[0])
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
              <span className="text-[11px] text-slate-500">{selected.length} selected</span>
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

// ─── Main component ───────────────────────────────────────────────────────────

export function TeamPageClient({ members, ganttRows }: Props) {
  const [view, setView] = useState<ViewMode>('roster')
  const [search, setSearch] = useState('')
  const [selectedLevels, setSelectedLevels] = useState<TeamRole[]>([])
  const [selectedStatuses, setSelectedStatuses] = useState<UtilisationStatus[]>([])

  // Available options (non-empty groups in the full member list)
  const availableLevels = useMemo(
    () => new Set(members.map((m) => m.level)),
    [members]
  )
  const availableStatuses = useMemo(
    () => new Set(members.map((m) => m.utilisationStatus)),
    [members]
  )

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return members.filter((m) => {
      if (q && !m.name.toLowerCase().includes(q)) return false
      if (selectedLevels.length > 0 && !selectedLevels.includes(m.level)) return false
      if (selectedStatuses.length > 0 && !selectedStatuses.includes(m.utilisationStatus)) return false
      return true
    })
  }, [members, search, selectedLevels, selectedStatuses])

  const filteredMemberIds = useMemo(
    () => new Set(filteredMembers.map((m) => m.id)),
    [filteredMembers]
  )

  const filteredGanttRows = useMemo(
    () => ganttRows.filter((r) => filteredMemberIds.has(r.memberId)),
    [ganttRows, filteredMemberIds]
  )

  const hasActiveFilters = search.trim() !== '' || selectedLevels.length > 0 || selectedStatuses.length > 0

  function clearAll() {
    setSearch('')
    setSelectedLevels([])
    setSelectedStatuses([])
  }

  return (
    <>
      {/* Header row: count + view toggle */}
      <div className="flex items-center justify-between -mt-1">
        <p className="text-sm text-slate-500">
          {hasActiveFilters ? (
            <>
              <span className="font-medium text-slate-700">{filteredMembers.length}</span>
              <span className="text-slate-400"> of {members.length}</span>{' '}
              {members.length === 1 ? 'person' : 'people'}
            </>
          ) : (
            <>
              {members.length} {members.length === 1 ? 'person' : 'people'} in the practice
            </>
          )}
        </p>

        {/* View toggle */}
        <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1">
          <button
            onClick={() => setView('roster')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all',
              view === 'roster'
                ? 'bg-white text-violet-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            )}
          >
            <List size={13} weight="bold" />
            Roster
          </button>
          <button
            onClick={() => setView('gantt')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all',
              view === 'gantt'
                ? 'bg-white text-violet-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            )}
          >
            <ChartBar size={13} weight="bold" />
            Timeline
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <MagnifyingGlass
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name…"
            className={cn(
              'w-full pl-8 pr-8 py-1.5 text-xs rounded-lg border bg-white transition-colors',
              'placeholder:text-slate-400 text-slate-800',
              search
                ? 'border-violet-300 ring-2 ring-violet-500/20'
                : 'border-slate-200 hover:border-slate-300 focus:border-violet-300 focus:ring-2 focus:ring-violet-500/20 outline-none'
            )}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X size={12} weight="bold" />
            </button>
          )}
        </div>

        {/* Level filter */}
        <MultiSelect
          selected={selectedLevels}
          onChange={setSelectedLevels}
          options={LEVEL_OPTIONS}
          available={availableLevels}
          label="Level"
          renderOption={(o) => LEVEL_LABELS[o]}
          getButtonLabel={(o) => LEVEL_LABELS[o]}
        />

        {/* Availability filter */}
        <MultiSelect
          selected={selectedStatuses}
          onChange={setSelectedStatuses}
          options={STATUS_OPTIONS}
          available={availableStatuses}
          label="Status"
          plural="Statuses"
          renderOption={(o) => (
            <span className="flex items-center gap-2">
              <span className={cn('h-2 w-2 rounded-full shrink-0', STATUS_COLORS[o])} />
              {STATUS_LABELS[o]}
            </span>
          )}
          getButtonLabel={(o) => STATUS_LABELS[o]}
        />

        {/* Clear all */}
        {hasActiveFilters && (
          <button
            onClick={clearAll}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 transition-colors px-1"
          >
            <X size={11} weight="bold" />
            Clear
          </button>
        )}
      </div>

      <TeamKpiBar members={members} />

      {view === 'roster' ? (
        <TeamRoster members={filteredMembers} />
      ) : (
        <TeamGantt rows={filteredGanttRows} />
      )}
    </>
  )
}
