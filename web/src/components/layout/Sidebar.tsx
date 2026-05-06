'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ChartBar,
  Funnel,
  Briefcase,
  Buildings,
  ChartLine,
  Star,
  Users,
  Gear,
  CaretLeft,
  CaretRight,
  TrendUp,
} from '@phosphor-icons/react'
import { cn } from '@/lib/utils/cn'

const MAIN_NAV = [
  { href: '/dashboard', icon: ChartBar, label: 'Dashboard', active: true },
  { href: '/pipeline', icon: Funnel, label: 'Pipeline', active: true },
  { href: '/projects', icon: Briefcase, label: 'Projects', active: true },
  { href: '/projections', icon: TrendUp, label: 'Projections', active: true },
  { href: '/clients', icon: Buildings, label: 'Clients', active: true },
  { href: '/reports', icon: ChartLine, label: 'Reports', active: true },
]

const PRACTICE_NAV = [
  { href: '/capabilities', icon: Star, label: 'Capabilities', active: true },
  { href: '/team', icon: Users, label: 'Team', active: true },
  { href: '/settings', icon: Gear, label: 'Settings', active: true },
]

export function Sidebar({ inProgressCount = 0 }: { inProgressCount?: number }) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('sidebar-collapsed')
    if (stored !== null) setCollapsed(stored === 'true')
  }, [])

  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem('sidebar-collapsed', String(!c))
      return !c
    })
  }

  return (
    <aside
      className={cn(
        'flex flex-col bg-white border-r border-slate-200/60 transition-all duration-300 shrink-0',
        collapsed ? 'w-16' : 'w-56'
      )}
    >
      {/* Logo */}
      <div className={cn('flex items-center h-16 px-4 border-b border-slate-200/60', collapsed && 'justify-center')}>
        {!collapsed && (
          <span className="font-semibold text-slate-900 text-sm tracking-tight">Pipeline</span>
        )}
        {collapsed && <span className="w-6 h-6 bg-violet-600 rounded-md" />}
      </div>

      <nav className="flex-1 p-3 space-y-6 overflow-hidden">
        <NavSection label="MAIN" collapsed={collapsed} items={MAIN_NAV} pathname={pathname} badges={{ '/projects': inProgressCount }} />
        <NavSection label="PRACTICE" collapsed={collapsed} items={PRACTICE_NAV} pathname={pathname} badges={{}} />
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={toggle}
        className="flex items-center justify-center h-12 border-t border-slate-200/60 text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <CaretRight size={14} /> : <CaretLeft size={14} />}
      </button>
    </aside>
  )
}

function NavSection({
  label,
  collapsed,
  items,
  pathname,
  badges = {},
}: {
  label: string
  collapsed: boolean
  items: typeof MAIN_NAV
  pathname: string
  badges?: Record<string, number>
}) {
  return (
    <div>
      {!collapsed && (
        <p className="text-[10px] font-semibold text-slate-400 tracking-wider px-2 mb-2">{label}</p>
      )}
      <ul className="space-y-0.5">
        {items.map(({ href, icon: Icon, label: navLabel, active }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/')
          const badge = badges[href] ?? 0
          return (
            <li key={href}>
              {active ? (
                <Link
                  href={href}
                  className={cn(
                    'flex items-center gap-3 px-2 py-2 rounded-lg text-sm transition-colors',
                    isActive
                      ? 'bg-violet-50 text-violet-700 font-medium'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  )}
                  title={collapsed ? navLabel : undefined}
                >
                  <Icon size={18} weight={isActive ? 'fill' : 'regular'} className="shrink-0" />
                  {!collapsed && <span className="truncate flex-1">{navLabel}</span>}
                  {!collapsed && badge > 0 && (
                    <span className="ml-auto text-[10px] font-bold bg-violet-100 text-violet-700 px-1.5 py-0.5 rounded-full shrink-0">
                      {badge}
                    </span>
                  )}
                </Link>
              ) : (
                <div
                  className="flex items-center gap-3 px-2 py-2 rounded-lg text-sm opacity-35 cursor-not-allowed"
                  title={collapsed ? navLabel : undefined}
                >
                  <Icon size={18} className="shrink-0" />
                  {!collapsed && <span className="truncate">{navLabel}</span>}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
