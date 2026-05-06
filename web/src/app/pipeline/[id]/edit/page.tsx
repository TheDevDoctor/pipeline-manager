import { getProjectById, getClients } from '@/lib/data/pipeline'
import { getTeamMembers } from '@/lib/data/accounts'
import { getOpportunityTeam } from '@/lib/data/team'
import { getSubCapabilitiesGrouped, getProjectCapabilities } from '@/lib/data/capabilities'
import { notFound } from 'next/navigation'
import { EditOpportunityClient } from './EditOpportunityClient'
import { updateProject } from '@/app/actions/pipeline'

export default async function EditOpportunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [project, clients, practiceTeam, opportunityTeam, subCapabilitiesGrouped, existingCapabilities] = await Promise.all([
    getProjectById(id),
    getClients(),
    getTeamMembers(),
    getOpportunityTeam(id),
    getSubCapabilitiesGrouped(),
    getProjectCapabilities(id),
  ])
  if (!project) notFound()

  const initialCapabilities = existingCapabilities.map((c) => ({
    subCapabilityId: c.subCapabilityId,
    isPrimary: c.isPrimary,
  }))

  async function update(data: Parameters<typeof updateProject>[1]) {
    'use server'
    await updateProject(id, data)
  }

  return (
    <EditOpportunityClient
      project={project}
      clients={clients}
      practiceTeam={practiceTeam}
      opportunityTeam={opportunityTeam}
      subCapabilitiesGrouped={subCapabilitiesGrouped}
      initialCapabilities={initialCapabilities}
      action={update}
    />
  )
}
