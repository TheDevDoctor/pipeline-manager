import { getActiveProjects } from '@/lib/data/projects'
import { ProjectsPageClient } from './ProjectsPageClient'

export default async function ProjectsPage() {
  const projects = await getActiveProjects()

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-900">Projects</h2>
      <ProjectsPageClient projects={projects} />
    </div>
  )
}
