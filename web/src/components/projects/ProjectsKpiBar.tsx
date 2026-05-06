import { KpiTile } from '@/components/dashboard/KpiTile'
import type { ProjectsKPIs } from '@/lib/types/projects'

export function ProjectsKpiBar({ kpis }: { kpis: ProjectsKPIs }) {
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      <KpiTile
        label="Active Projects"
        value={kpis.activeCount}
        format="number"
        subLabel="In Progress"
      />
      <KpiTile
        label="Confirmed Revenue in Delivery"
        value={kpis.totalConfirmedRevenueUSD}
        format="currency"
        subLabel="practice share across all won"
      />
      <KpiTile
        label="Revenue Invoiced to Date"
        value={kpis.revenueInvoicedToDateUSD}
        format="currency"
      />
      <KpiTile
        label="Team Members Engaged"
        value={kpis.teamMembersEngaged}
        format="number"
        subLabel="Across active projects"
      />
    </div>
  )
}
