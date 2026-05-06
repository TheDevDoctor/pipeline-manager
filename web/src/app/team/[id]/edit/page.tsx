import { notFound } from 'next/navigation'
import { getTeamMemberById } from '@/lib/data/team'
import { updateTeamMemberProfile } from '@/app/actions/team'
import { EditTeamMemberClient } from './EditTeamMemberClient'
import type { TeamMemberProfileData } from '@/lib/types/team'

interface Props {
  params: Promise<{ id: string }>
}

export default async function EditTeamMemberPage({ params }: Props) {
  const { id } = await params
  const member = await getTeamMemberById(id)

  if (!member) notFound()

  async function action(data: TeamMemberProfileData) {
    'use server'
    await updateTeamMemberProfile(id, data)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <EditTeamMemberClient member={member} action={action} />
    </div>
  )
}
