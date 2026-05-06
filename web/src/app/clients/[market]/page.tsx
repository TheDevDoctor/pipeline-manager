import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr'
import { cn } from '@/lib/utils/cn'
import { getMarketByCode } from '@/lib/data/markets'
import { getAccountsByMarket, getMarketPriorities } from '@/lib/data/accounts'
import { getLinkedProjectCount, getWinRatesByAccountIds } from '@/lib/data/pipeline'
import { AccountCard } from '@/components/clients/AccountCard'
import { StrategyContextEditor } from '@/components/clients/StrategyContextEditor'
import { TIERS } from '@/lib/constants/clients'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { CODE_TO_ISO } from '@/lib/constants/pipeline'
import type { MarketPriority, PriorityType } from '@/lib/types/clients'

// ─── Constants ────────────────────────────────────────────────────────────────

const PRIORITY_CONFIG: Record<PriorityType, { label: string; dotStyle: string; badgeStyle: string }> = {
  active:      { label: 'Strengthen Active Accounts',   dotStyle: 'bg-emerald-500', badgeStyle: 'bg-emerald-50 text-emerald-700' },
  target:      { label: 'Develop Target Accounts',      dotStyle: 'bg-blue-500',    badgeStyle: 'bg-blue-50 text-blue-700' },
  new_segment: { label: 'Engage New Market Segments',   dotStyle: 'bg-violet-500',  badgeStyle: 'bg-violet-50 text-violet-700' },
}

// Group priorities by type
function groupByType(priorities: MarketPriority[]): Record<PriorityType, MarketPriority[]> {
  const groups: Record<PriorityType, MarketPriority[]> = { active: [], target: [], new_segment: [] }
  for (const p of priorities) {
    groups[p.priorityType].push(p)
  }
  return groups
}

// ─── Page ─────────────────────────────────────────────────────────────────────

interface Props {
  params: Promise<{ market: string }>
}

export default async function MarketHubPage({ params }: Props) {
  const { market: marketParam } = await params
  const market = await getMarketByCode(marketParam)
  if (!market) notFound()

  const [accounts, priorities] = await Promise.all([
    getAccountsByMarket(marketParam),
    getMarketPriorities(market.id),
  ])

  const accountIds = accounts.map((a) => a.id)
  const [linkedCount, winRatesData] = await Promise.all([
    getLinkedProjectCount(accountIds),
    getWinRatesByAccountIds(accountIds),
  ])

  // Market-level win rate (aggregate across all accounts)
  const marketWon     = Object.values(winRatesData).reduce((s, r) => s + r.won, 0)
  const marketDecided = Object.values(winRatesData).reduce((s, r) => s + r.decided, 0)
  const marketWinRate = marketDecided > 0 ? Math.round((marketWon / marketDecided) * 100) : null

  const winRateMap: Record<string, number | null> = {}
  for (const [id, data] of Object.entries(winRatesData)) winRateMap[id] = data.winRate

  const activeCount   = accounts.filter((a) => a.tier === 'active').length
  const pursuitCount  = accounts.filter((a) => a.tier === 'in_pursuit').length
  const priorityGroups = groupByType(priorities)
  const hasPriorities = priorities.length > 0

  return (
    <div className="space-y-6">

      {/* ── Market Header ─────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Link
          href="/clients"
          className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white border border-slate-200/60 transition-colors"
        >
          <ArrowLeft size={16} />
        </Link>
        <div className="flex-1 min-w-0 flex items-center gap-4">
          <FlagIcon iso={CODE_TO_ISO[market.code] ?? ''} size="2.5em" />
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 truncate">{market.name}</h2>
            {market.year && (
              <p className="text-sm text-slate-500">{market.year} Strategy</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex flex-col items-center px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-100">
            <span className="text-xl font-bold text-emerald-700 tabular-nums">{activeCount}</span>
            <span className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wide mt-0.5">Active</span>
          </div>
          <div className="flex flex-col items-center px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-100">
            <span className="text-xl font-bold text-blue-700 tabular-nums">{pursuitCount}</span>
            <span className="text-[10px] font-semibold text-blue-600 uppercase tracking-wide mt-0.5">In Pursuit</span>
          </div>
          <div className="flex flex-col items-center px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xl font-bold text-slate-700 tabular-nums">{linkedCount}</span>
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide mt-0.5">Opportunities</span>
          </div>
          {marketWinRate != null && (
            <div className={cn(
              'flex flex-col items-center px-4 py-2.5 rounded-xl border',
              marketWinRate >= 40 ? 'bg-emerald-50 border-emerald-100' : marketWinRate >= 20 ? 'bg-amber-50 border-amber-100' : 'bg-rose-50 border-rose-100'
            )}>
              <span className={cn(
                'text-xl font-bold tabular-nums',
                marketWinRate >= 40 ? 'text-emerald-700' : marketWinRate >= 20 ? 'text-amber-700' : 'text-rose-700'
              )}>
                {marketWinRate}%
              </span>
              <span className={cn(
                'text-[10px] font-semibold uppercase tracking-wide mt-0.5',
                marketWinRate >= 40 ? 'text-emerald-600' : marketWinRate >= 20 ? 'text-amber-600' : 'text-rose-600'
              )}>
                Win Rate
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Strategy Context ──────────────────────────────────────────── */}
      <StrategyContextEditor
        marketId={market.id}
        strategyTrends={market.strategyTrends}
        consultingImplications={market.consultingImplications}
      />

      {/* ── Commercial Priorities ─────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-800">
            {market.year ?? new Date().getFullYear()} Commercial Priorities
          </h3>
        </div>
        {!hasPriorities ? (
          <p className="px-5 py-6 text-sm text-slate-400">No priorities defined yet.</p>
        ) : (
          <div className="divide-y divide-slate-50">
            {((['active', 'target', 'new_segment'] as PriorityType[])).map((type) => {
              const config = PRIORITY_CONFIG[type]
              const items = priorityGroups[type]
              if (items.length === 0) return null
              return (
                <div key={type} className="px-5 py-4">
                  <div className="flex items-center gap-2 mb-3">
                    <span className={cn('h-2 w-2 rounded-full shrink-0', config.dotStyle)} />
                    <span className="text-xs font-semibold text-slate-600">{config.label}</span>
                  </div>
                  <div className="space-y-2 pl-4">
                    {items.map((p) => (
                      <div key={p.id} className="flex items-start gap-2">
                        <span
                          className={cn(
                            'mt-0.5 shrink-0 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold',
                            config.badgeStyle
                          )}
                        >
                          {p.label}
                        </span>
                        {p.description && (
                          <span className="text-sm text-slate-600 leading-relaxed">{p.description}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Account Tier Lanes ────────────────────────────────────────── */}
      <div className="space-y-4">
        {TIERS.map((tier) => {
          const tierAccounts = accounts.filter((a) => a.tier === tier.value)
          return (
            <div
              key={tier.value}
              className={cn(
                'bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden',
                tier.laneStyle
              )}
            >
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
              <div className="px-5 py-4">
                {tierAccounts.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">No accounts in this tier</p>
                ) : (
                  <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-thin">
                    {tierAccounts.map((account) => (
                      <AccountCard key={account.id} account={account} market={market} returnTo={`/clients/${marketParam}`} winRate={winRateMap[account.id]} />
                    ))}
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
