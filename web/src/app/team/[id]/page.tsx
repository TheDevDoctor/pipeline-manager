import { notFound } from 'next/navigation'
import { getTeamMemberById } from '@/lib/data/team'
import { getTeamMemberCapabilities, getSubCapabilitiesGrouped } from '@/lib/data/capabilities'
import { TeamMemberDetailClient } from './TeamMemberDetailClient'

interface Props {
  params: Promise<{ id: string }>
  searchParams: Promise<{ returnTo?: string }>
}

export default async function TeamMemberPage({ params, searchParams }: Props) {
  const { id } = await params
  const { returnTo } = await searchParams
  const [member, capabilities, subCapabilitiesGrouped] = await Promise.all([
    getTeamMemberById(id),
    getTeamMemberCapabilities(id),
    getSubCapabilitiesGrouped(),
  ])

  if (!member) notFound()

  return (
    <div className="space-y-4">
      <TeamMemberDetailClient
        member={member}
        capabilities={capabilities}
        subCapabilitiesGrouped={subCapabilitiesGrouped}
        returnTo={returnTo}
      />
    </div>
  )
}
