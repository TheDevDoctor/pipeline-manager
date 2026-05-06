import { getProjectWithDelivery } from '@/lib/data/projects'
import { getTeamMembers } from '@/lib/data/accounts'
import { getProjectCapabilities } from '@/lib/data/capabilities'
import { notFound } from 'next/navigation'
import { ProjectDetailClient } from './ProjectDetailClient'
import { addTeamAllocation, updateTeamAllocation, removeTeamAllocation, updateVariableConfidence } from '@/app/actions/projects'

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ returnTo?: string }>
}) {
  const { id } = await params
  const { returnTo } = await searchParams
  const [project, teamMembers, capabilities] = await Promise.all([
    getProjectWithDelivery(id),
    getTeamMembers(),
    getProjectCapabilities(id),
  ])
  if (!project) notFound()

  async function addMember(data: {
    teamMemberId: string
    allocationPct: number
    roleOnProject: string
    startDate?: string
    endDate?: string
  }) {
    'use server'
    await addTeamAllocation(id, data)
  }

  async function editMember(
    allocationId: string,
    data: { allocationPct?: number; roleOnProject?: string; startDate?: string; endDate?: string }
  ) {
    'use server'
    await updateTeamAllocation(allocationId, id, data)
  }

  async function removeMember(allocationId: string) {
    'use server'
    await removeTeamAllocation(allocationId, id)
  }

  async function updateConfidence(pct: number) {
    'use server'
    await updateVariableConfidence(id, pct)
  }

  return (
    <ProjectDetailClient
      project={project}
      teamMembers={teamMembers}
      capabilities={capabilities}
      returnTo={returnTo}
      addMember={addMember}
      editMember={editMember}
      removeMember={removeMember}
      updateVariableConfidence={updateConfidence}
    />
  )
}
