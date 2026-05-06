'use client'

import { usePathname } from 'next/navigation'
import { Bell } from '@phosphor-icons/react'
import { useFilter } from '@/lib/context/FilterContext'
import type { ValuationBasis, RegionFilter } from '@/lib/types/pipeline'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/pipeline': 'Pipeline',
  '/pipeline/kanban': 'Pipeline — Kanban',
  '/projects': 'Projects',
  '/projections': 'Revenue Projections',
  '/clients': 'Clients',
  '/reports': 'Reports',
  '/capabilities': 'Capabilities',
  '/team': 'Team',
  '/settings': 'Settings',
}

export function TopBar() {
  const pathname = usePathname()
  const { basis, setBasis, region, setRegion } = useFilter()

  const title = Object.entries(PAGE_TITLES).find(([key]) => pathname === key || pathname.startsWith(key + '/'))?.[1] ?? 'Pipeline'

  return (
    <header className="h-16 bg-white border-b border-slate-200/60 flex items-center gap-4 px-6 shrink-0">
      <h1 className="text-base font-semibold text-slate-900 mr-auto">{title}</h1>

      {/* Region toggle */}
      <div className="flex items-center bg-slate-100 rounded-lg p-0.5 text-xs font-medium">
        {(['All Markets', 'GCC', 'India'] as RegionFilter[]).map((r) => (
          <button
            key={r}
            onClick={() => setRegion(r)}
            className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
              region === r
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Basis toggle */}
      <div className="flex items-center bg-slate-100 rounded-lg p-0.5 text-xs font-medium">
        {(['Total Value', 'Probability Adjusted'] as ValuationBasis[]).map((b) => (
          <button
            key={b}
            onClick={() => setBasis(b)}
            className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
              basis === b
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {b}
          </button>
        ))}
      </div>

      {/* Notifications */}
      <button className="relative p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors">
        <Bell size={18} />
      </button>
    </header>
  )
}
