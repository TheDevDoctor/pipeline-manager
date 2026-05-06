'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { CaretUp, CaretDown } from '@phosphor-icons/react'
import { RevenueCell } from '@/components/pipeline/PipelineCells'
import { cn } from '@/lib/utils/cn'
import { MARKET_META } from '@/lib/constants/pipeline'
import { FlagIcon } from '@/components/ui/FlagIcon'
import type { ActiveProject, DeliveryStatus, RAGStatus } from '@/lib/types/projects'
import type { GeographicMarket } from '@/lib/types/pipeline'

// ── Config ────────────────────────────────────────────────────────────────────

const RAG_CONFIG: Record<RAGStatus, { dot: string; label: string }> = {
  Green: { dot: 'bg-emerald-500', label: 'On track' },
  Amber: { dot: 'bg-amber-400',  label: 'At risk' },
  Red:   { dot: 'bg-rose-500',   label: 'Off track' },
}

const STATUS_CONFIG: Record<DeliveryStatus, { bg: string; text: string }> = {
  'Not Started': { bg: 'bg-slate-100',   text: 'text-slate-600' },
  'In Progress': { bg: 'bg-violet-100',  text: 'text-violet-700' },
  'On Hold':     { bg: 'bg-amber-100',   text: 'text-amber-700' },
  'Completed':   { bg: 'bg-emerald-100', text: 'text-emerald-700' },
}

type SortKey = 'name' | 'location' | 'deliveryStatus' | 'ragStatus'
type SortDir = 'asc' | 'desc'

const SORT_RAG: Record<RAGStatus, number> = { Red: 0, Amber: 1, Green: 2 }
const SORT_STATUS: Record<DeliveryStatus, number> = {
  'In Progress': 0, 'On Hold': 1, 'Not Started': 2, 'Completed': 3,
}

// ── Avatar stack ──────────────────────────────────────────────────────────────

function AvatarStack({ members }: { members: { memberName: string }[] }) {
  const shown = members.slice(0, 3)
  const overflow = members.length - shown.length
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

// ── Sort header ───────────────────────────────────────────────────────────────

function SortHeader({
  label, sortKey, current, dir, onSort,
}: {
  label: string
  sortKey: SortKey
  current: SortKey
  dir: SortDir
  onSort: (k: SortKey) => void
}) {
  const active = current === sortKey
  return (
    <button
      onClick={() => onSort(sortKey)}
      className="flex items-center gap-1 text-left group"
    >
      <span className={cn('text-xs font-semibold uppercase tracking-wider', active ? 'text-violet-600' : 'text-slate-400 group-hover:text-slate-600')}>
        {label}
      </span>
      <span className={cn('transition-colors', active ? 'text-violet-600' : 'text-slate-300 group-hover:text-slate-400')}>
        {active && dir === 'asc' ? <CaretUp size={10} weight="bold" /> : <CaretDown size={10} weight="bold" />}
      </span>
    </button>
  )
}

// ── Table ─────────────────────────────────────────────────────────────────────

export function ProjectsTable({ projects }: { projects: ActiveProject[] }) {
  const [sortKey, setSortKey] = useState<SortKey>('deliveryStatus')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [filterStatus, setFilterStatus] = useState<string>('All')
  const [filterRAG, setFilterRAG] = useState<string>('All')

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(key); setSortDir('asc') }
  }

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (filterStatus !== 'All' && p.delivery.deliveryStatus !== filterStatus) return false
      if (filterRAG !== 'All' && p.delivery.ragStatus !== filterRAG) return false
      return true
    })
  }, [projects, filterStatus, filterRAG])

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let cmp = 0
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name)
      else if (sortKey === 'location') cmp = a.location.localeCompare(b.location)
      else if (sortKey === 'deliveryStatus') cmp = SORT_STATUS[a.delivery.deliveryStatus] - SORT_STATUS[b.delivery.deliveryStatus]
      else if (sortKey === 'ragStatus') cmp = SORT_RAG[a.delivery.ragStatus] - SORT_RAG[b.delivery.ragStatus]
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [filtered, sortKey, sortDir])

  if (projects.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] p-16 text-center">
        <p className="text-sm font-medium text-slate-500">No projects yet</p>
        <p className="text-xs text-slate-400 mt-1">Mark a pipeline opportunity as Won to start tracking delivery.</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
      {/* Filter bar */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-slate-100">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Filter</span>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300"
        >
          <option value="All">All statuses</option>
          <option>Not Started</option>
          <option>In Progress</option>
          <option>On Hold</option>
          <option>Completed</option>
        </select>
        <select
          value={filterRAG}
          onChange={(e) => setFilterRAG(e.target.value)}
          className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300"
        >
          <option value="All">All RAG</option>
          <option value="Green">🟢 Green</option>
          <option value="Amber">🟡 Amber</option>
          <option value="Red">🔴 Red</option>
        </select>
        {(filterStatus !== 'All' || filterRAG !== 'All') && (
          <button
            onClick={() => { setFilterStatus('All'); setFilterRAG('All') }}
            className="text-xs text-violet-600 hover:text-violet-700 font-medium"
          >
            Clear
          </button>
        )}
        <span className="ml-auto text-xs text-slate-400">{sorted.length} of {projects.length}</span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="text-left px-5 py-3">
                <SortHeader label="Project" sortKey="name" current={sortKey} dir={sortDir} onSort={handleSort} />
              </th>
              <th className="text-left px-4 py-3">
                <SortHeader label="Market" sortKey="location" current={sortKey} dir={sortDir} onSort={handleSort} />
              </th>
              <th className="text-left px-4 py-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Revenue (Practice)</span>
              </th>
              <th className="text-left px-4 py-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Dates</span>
              </th>
              <th className="text-left px-4 py-3">
                <SortHeader label="RAG" sortKey="ragStatus" current={sortKey} dir={sortDir} onSort={handleSort} />
              </th>
              <th className="text-left px-4 py-3">
                <SortHeader label="Status" sortKey="deliveryStatus" current={sortKey} dir={sortDir} onSort={handleSort} />
              </th>
              <th className="text-left px-4 py-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">PM</span>
              </th>
              <th className="text-left px-4 py-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Team</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {sorted.map((project) => {
              const market = MARKET_META[project.location as GeographicMarket]
              const rag = RAG_CONFIG[project.delivery.ragStatus]
              const status = STATUS_CONFIG[project.delivery.deliveryStatus]
              const { startDate, endDate } = project.delivery
              const dateRange = startDate
                ? `${startDate}${endDate ? ` → ${endDate}` : ''}`
                : '—'

              return (
                <tr key={project.id} className="hover:bg-slate-50/60 transition-colors">
                  {/* Project / Client */}
                  <td className="px-5 py-3.5">
                    <Link href={`/projects/${project.id}`} className="group">
                      <p className="font-semibold text-slate-900 group-hover:text-violet-700 transition-colors truncate max-w-[200px]">
                        {project.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate max-w-[200px]">{project.client}</p>
                    </Link>
                  </td>

                  {/* Market */}
                  <td className="px-4 py-3.5">
                    {market ? (
                      <span className="flex items-center gap-1.5 text-sm" title={project.location}>
                        <FlagIcon iso={market.iso} /> {market.code}
                      </span>
                    ) : (
                      <span className="text-sm text-slate-400">{project.location}</span>
                    )}
                  </td>

                  {/* Revenue */}
                  <td className="px-4 py-3.5">
                    <RevenueCell fixed={project.practiceFixedUSD} variable={project.practiceVariableUSD} />
                  </td>

                  {/* Dates */}
                  <td className="px-4 py-3.5">
                    <span className="text-xs text-slate-500 whitespace-nowrap">{dateRange}</span>
                  </td>

                  {/* RAG */}
                  <td className="px-4 py-3.5">
                    <span
                      className={cn('inline-block w-2.5 h-2.5 rounded-full', rag.dot)}
                      title={rag.label}
                    />
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3.5">
                    <span className={cn('inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold', status.bg, status.text)}>
                      {project.delivery.deliveryStatus}
                    </span>
                  </td>

                  {/* PM */}
                  <td className="px-4 py-3.5">
                    <span className="text-sm text-slate-700">
                      {project.projectManager?.name ?? <span className="text-slate-300">—</span>}
                    </span>
                  </td>

                  {/* Team avatars */}
                  <td className="px-4 py-3.5">
                    {project.team.length > 0
                      ? <AvatarStack members={project.team} />
                      : <span className="text-slate-300 text-xs">—</span>
                    }
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
