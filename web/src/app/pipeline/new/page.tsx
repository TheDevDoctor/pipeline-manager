import { getClients } from '@/lib/data/pipeline'
import { getTeamMembers } from '@/lib/data/accounts'
import { getSubCapabilitiesGrouped } from '@/lib/data/capabilities'
import { createProject } from '@/app/actions/pipeline'
import { NewOpportunityClient } from './NewOpportunityClient'

export default async function NewOpportunityPage() {
  const [clients, practiceTeam, subCapabilitiesGrouped] = await Promise.all([
    getClients(),
    getTeamMembers(),
    getSubCapabilitiesGrouped(),
  ])

  return (
    <NewOpportunityClient
      clients={clients}
      practiceTeam={practiceTeam}
      subCapabilitiesGrouped={subCapabilitiesGrouped}
      action={createProject}
    />
  )
}
