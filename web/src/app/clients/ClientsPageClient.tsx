'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { MagnifyingGlass, X } from '@phosphor-icons/react/dist/ssr'
import { cn } from '@/lib/utils/cn'
import { AccountCard } from '@/components/clients/AccountCard'
import { TIERS } from '@/lib/constants/clients'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { CODE_TO_ISO } from '@/lib/constants/pipeline'
import type { Account, AccountCategory, Market } from '@/lib/types/clients'

const CATEGORIES: { value: AccountCategory | 'all'; label: string }[] = [
  { value: 'all',        label: 'All' },
  { value: 'provider',   label: 'Provider' },
  { value: 'pharma',     label: 'Pharma' },
  { value: 'regulator',  label: 'Regulator' },
  { value: 'payor',      label: 'Payor' },
  { value: 'investor',   label: 'Investor' },
  { value: 'innovation', label: 'Innovation' },
  { value: 'other',      label: 'Other' },
]

// ─── Props ────────────────────────────────────────────────────────────────────

interface ClientsPageClientProps {
  accounts: Account[]
  markets: Market[]
  winRates: Record<string, number | null>
}

// ─── Component ────────────────────────────────────────────────────────────────

export function ClientsPageClient({ accounts, markets, winRates }: ClientsPageClientProps) {
  // Build market map once
  const marketMap = useMemo(() => {
    const map = new Map<string, Market>()
    for (const m of markets) map.set(m.id, m)
    return map
  }, [markets])

  // Filter state
  const [selectedCategory, setSelectedCategory] = useState<AccountCategory | 'all'>('all')
  const [search, setSearch] = useState('')

  // Filtered accounts
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return accounts.filter((a) => {
      if (selectedCategory !== 'all' && a.category !== selectedCategory) return false
      if (q && !a.name.toLowerCase().includes(q)) return false
      return true
    })
  }, [accounts, selectedCategory, search])

  const clearFilters = () => {
    setSelectedCategory('all')
    setSearch('')
  }

  const hasActiveFilters = selectedCategory !== 'all' || search.trim() !== ''

  return (
    <div className="space-y-6">
      {/* Filter row */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-4">

          {/* Search */}
          <div className="relative min-w-[200px] flex-1 max-w-[280px]">
            <MagnifyingGlass
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search accounts…"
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
          <div className="h-5 w-px bg-slate-200 shrink-0" />

          {/* Market links */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mr-0.5">Market</span>
            {markets.map((m) => (
              <Link
                key={m.code}
                href={`/clients/${m.code.toLowerCase()}`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-medium transition-colors bg-white text-slate-600 border-slate-200 hover:border-violet-300 hover:text-violet-700 hover:bg-violet-50"
              >
                <FlagIcon iso={CODE_TO_ISO[m.code] ?? ''} />
                <span>{m.code}</span>
              </Link>
            ))}
          </div>

          {/* Divider */}
          <div className="h-5 w-px bg-slate-200 shrink-0" />

          {/* Category chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mr-0.5">Type</span>
            {CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat.value
              return (
                <button
                  key={cat.value}
                  onClick={() => setSelectedCategory(cat.value)}
                  className={cn(
                    'inline-flex items-center px-2 py-1 rounded-lg border text-xs font-medium transition-colors',
                    isActive
                      ? 'bg-violet-100 text-violet-700 border-violet-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-800'
                  )}
                >
                  {cat.label}
                </button>
              )
            })}
          </div>

          {/* Clear filters */}
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="ml-auto text-[11px] text-slate-400 hover:text-slate-600 transition-colors"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Tier lanes */}
      <div className="space-y-4">
        {TIERS.map((tier) => {
          const tierAccounts = filtered.filter((a) => a.tier === tier.value)
          return (
            <div
              key={tier.value}
              className={cn(
                'bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden',
                tier.laneStyle
              )}
            >
              {/* Lane header */}
              <div className="flex items-center gap-2.5 px-5 py-3 border-b border-slate-100">
                <span className={tier.labelStyle}>{tier.label}</span>
                <span
                  className={cn(
                    'inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[11px] font-semibold',
                    tier.chipStyle
                  )}
                >
                  {tierAccounts.length}
                </span>
              </div>

              {/* Cards row */}
              <div className="px-5 py-4">
                {tierAccounts.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">No accounts in this tier</p>
                ) : (
                  <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-thin">
                    {tierAccounts.map((account) => {
                      const market = marketMap.get(account.marketId)
                      if (!market) return null
                      return (
                        <AccountCard key={account.id} account={account} market={market} returnTo="/clients" winRate={winRates[account.id]} />
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
