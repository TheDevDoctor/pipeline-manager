import { getProjects } from '@/lib/data/pipeline'
import { DashboardClient } from './DashboardClient'

export default async function DashboardPage() {
  const projects = await getProjects()
  return <DashboardClient projects={projects} />
}
