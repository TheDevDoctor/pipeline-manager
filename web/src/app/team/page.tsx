import { getTeamRosterWithWorkload, getGanttData } from '@/lib/data/team'
import { TeamPageClient } from './TeamPageClient'

export default async function TeamPage() {
  const [members, ganttRows] = await Promise.all([
    getTeamRosterWithWorkload(),
    getGanttData(),
  ])

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-900">Team</h2>
      <TeamPageClient members={members} ganttRows={ganttRows} />
    </div>
  )
}
