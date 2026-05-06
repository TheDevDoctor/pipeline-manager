import { getCapabilities, getCapabilityAggregateStats } from '@/lib/data/capabilities'
import { CapabilitiesPageClient } from './CapabilitiesPageClient'

export const dynamic = 'force-dynamic'

export default async function CapabilitiesPage() {
  const capabilities = await getCapabilities()
  const stats = await getCapabilityAggregateStats()

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-900">Capabilities</h2>
      <CapabilitiesPageClient capabilities={capabilities} stats={stats} />
    </div>
  )
}
