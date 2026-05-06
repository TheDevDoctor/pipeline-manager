import { getProjects, getOpportunityTeamMap } from '@/lib/data/pipeline'
import { getSprintItems } from '@/lib/data/bd-sprint'
import { ensureActiveSprint } from '@/app/actions/bd-sprint'
import { PipelinePageClient } from './PipelinePageClient'
import Link from 'next/link'
import { Plus } from '@phosphor-icons/react/dist/ssr'

export default async function PipelinePage() {
  const sprintResult = await ensureActiveSprint()
  if ('error' in sprintResult) throw new Error(sprintResult.error)
  const sprint = sprintResult
  const [projects, teamMap, sprintItems] = await Promise.all([
    getProjects(),
    getOpportunityTeamMap(),
    getSprintItems(sprint.id),
  ])
  const projectsWithTeam = projects.map((p) => ({ ...p, bidTeam: teamMap.get(p.id) ?? [] }))
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Pipeline</h2>
          <p className="text-sm text-slate-500">{projects.length} opportunities</p>
        </div>
        <Link
          href="/pipeline/new"
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors"
        >
          <Plus size={14} weight="bold" />
          New opportunity
        </Link>
      </div>
      <PipelinePageClient projects={projectsWithTeam} currentSprint={sprint} sprintItems={sprintItems} />
    </div>
  )
}
