import { KpiTile } from '@/components/dashboard/KpiTile'
import type { TeamMemberWithWorkload } from '@/lib/types/team'

interface Props {
  members: TeamMemberWithWorkload[]
}

export function TeamKpiBar({ members }: Props) {
  const headcount = members.length
  const available = members.filter((m) => m.utilisationStatus === 'available').length
  const avgAllocation = headcount > 0
    ? Math.round(members.reduce((s, m) => s + m.totalAllocationPct, 0) / headcount)
    : 0
  const onActiveBids = new Set(
    members.flatMap((m) => m.activeOpportunities.map((o) => o.opportunityId))
  ).size

  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      <KpiTile
        label="Team Members"
        value={headcount}
        format="number"
        subLabel="Total headcount"
      />
      <KpiTile
        label="Available"
        value={available}
        format="number"
        subLabel="No active project allocation"
      />
      <KpiTile
        label="Avg Utilisation"
        value={avgAllocation}
        format="number"
        subLabel="% across practice"
      />
      <KpiTile
        label="Active Bids"
        value={onActiveBids}
        format="number"
        subLabel="Pipeline opportunities"
      />
    </div>
  )
}
