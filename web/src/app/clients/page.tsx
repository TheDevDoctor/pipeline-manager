import { getAccounts } from '@/lib/data/accounts'
import { getMarkets } from '@/lib/data/markets'
import { getWinRatesByAccountIds } from '@/lib/data/pipeline'
import { ClientsPageClient } from './ClientsPageClient'

export default async function ClientsPage() {
  const [accounts, markets] = await Promise.all([getAccounts(), getMarkets()])
  const winRates = await getWinRatesByAccountIds(accounts.map((a) => a.id))
  const winRateMap: Record<string, number | null> = {}
  for (const [id, data] of Object.entries(winRates)) winRateMap[id] = data.winRate

  return (
    <div className="space-y-4">
      {/* Page header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Account Universe</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            All accounts across markets, organised by engagement tier
          </p>
        </div>
        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold shrink-0">
          {accounts.length} accounts
        </span>
      </div>

      <ClientsPageClient accounts={accounts} markets={markets} winRates={winRateMap} />
    </div>
  )
}
