import { getProjects } from '@/lib/data/pipeline'
import { db } from '@/lib/db'
import { projectDelivery } from '@/lib/db/schema'
import { ProjectionsClient } from './ProjectionsClient'

export default async function ProjectionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const resolvedParams = await searchParams
  const [projects, deliveryRows] = await Promise.all([
    getProjects(),
    db
      .select({
        projectId: projectDelivery.projectId,
        startDate: projectDelivery.startDate,
        endDate: projectDelivery.endDate,
      })
      .from(projectDelivery),
  ])

  const deliveryDates: Record<string, { startDate: string; endDate: string }> = {}
  for (const row of deliveryRows) {
    if (row.startDate && row.endDate) {
      deliveryDates[row.projectId] = { startDate: row.startDate, endDate: row.endDate }
    }
  }

  return (
    <ProjectionsClient
      projects={projects}
      deliveryDates={deliveryDates}
      searchParams={resolvedParams}
    />
  )
}
