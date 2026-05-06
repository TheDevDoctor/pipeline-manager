import { KpiTile } from '@/components/dashboard/KpiTile'
import type { CapabilityWithMetrics } from '@/lib/types/capabilities'

interface Props {
  capabilities: CapabilityWithMetrics[]
  stats: { mappedOppCount: number; mappedProjectCount: number }
}

export function CapabilitiesKpiBar({ capabilities, stats }: Props) {
  const totalAreas = capabilities.length
  const totalTeamDepth = capabilities.reduce((s, c) => s + c.teamDepth, 0)
  const totalAssets = capabilities.reduce((s, c) => s + c.assetCount, 0)

  return (
    <div className="grid grid-cols-2 xl:grid-cols-5 gap-4">
      <KpiTile
        label="Capability Areas"
        value={totalAreas}
        format="number"
        subLabel="Service line taxonomy"
      />
      <KpiTile
        label="Team Mappings"
        value={totalTeamDepth}
        format="number"
        subLabel="Proficiency entries logged"
      />
      <KpiTile
        label="Knowledge Assets"
        value={totalAssets}
        format="number"
        subLabel="Methodologies, templates & more"
      />
      <KpiTile
        label="Mapped Opportunities"
        value={stats.mappedOppCount}
        format="number"
        subLabel="Active pipeline opps with capability tags"
      />
      <KpiTile
        label="Mapped Projects"
        value={stats.mappedProjectCount}
        format="number"
        subLabel="Won projects with capability tags"
      />
    </div>
  )
}
