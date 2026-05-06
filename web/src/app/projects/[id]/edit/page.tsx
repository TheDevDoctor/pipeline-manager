import { getProjectWithDelivery } from '@/lib/data/projects'
import { getClients } from '@/lib/data/pipeline'
import { getTeamMembers } from '@/lib/data/accounts'
import { getSubCapabilitiesGrouped, getProjectCapabilities } from '@/lib/data/capabilities'
import { notFound } from 'next/navigation'
import { EditProjectClient } from './EditProjectClient'
import { updateProjectFromProjectView } from '@/app/actions/pipeline'
import { upsertProjectDelivery } from '@/app/actions/projects'
import type { DeliveryFormData } from '@/app/actions/projects'
import type { ProjectFormData } from '@/app/actions/pipeline'

export default async function EditProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ returnTo?: string }>
}) {
  const { id } = await params
  const { returnTo } = await searchParams
  const [project, clients, practiceTeam, subCapabilitiesGrouped, existingCapabilities] = await Promise.all([
    getProjectWithDelivery(id),
    getClients(),
    getTeamMembers(),
    getSubCapabilitiesGrouped(),
    getProjectCapabilities(id),
  ])
  const initialCapabilities = existingCapabilities.map((c) => ({
    subCapabilityId: c.subCapabilityId,
    isPrimary: c.isPrimary,
  }))
  if (!project) notFound()

  async function update(data: ProjectFormData) {
    'use server'
    await updateProjectFromProjectView(id, data)
  }

  async function saveDelivery(data: DeliveryFormData) {
    'use server'
    await upsertProjectDelivery(id, data)
  }

  return (
    <EditProjectClient
      project={project}
      clients={clients}
      practiceTeam={practiceTeam}
      subCapabilitiesGrouped={subCapabilitiesGrouped}
      initialCapabilities={initialCapabilities}
      returnTo={returnTo}
      action={update}
      saveDelivery={saveDelivery}
    />
  )
}
