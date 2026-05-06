'use client'

import type { TeamMemberDetail } from '@/lib/types/team'
import type { TeamMemberCapabilityDetail, SubCapabilityGrouped } from '@/lib/types/capabilities'
import { TeamMemberProfile } from '@/components/team/TeamMemberProfile'
import { TeamMemberWorkloadPanel } from '@/components/team/TeamMemberWorkloadPanel'
import { TeamMemberHistoryPanel } from '@/components/team/TeamMemberHistoryPanel'
import { TeamMemberMarketsPanel } from '@/components/team/TeamMemberMarketsPanel'
import { TeamMemberFilesPanel } from '@/components/team/TeamMemberFilesPanel'
import { TeamMemberCapabilitiesPanel } from '@/components/team/TeamMemberCapabilitiesPanel'

interface Props {
  member: TeamMemberDetail
  capabilities: TeamMemberCapabilityDetail[]
  subCapabilitiesGrouped: SubCapabilityGrouped[]
  returnTo?: string
}

export function TeamMemberDetailClient({ member, capabilities, subCapabilitiesGrouped, returnTo }: Props) {
  return (
    <div className="space-y-5">
      {/* Profile header + bio/meta card */}
      <div className="space-y-4">
        <TeamMemberProfile member={member} returnTo={returnTo} />
      </div>

      {/* Two-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
        {/* Left — workload */}
        <TeamMemberWorkloadPanel member={member} />

        {/* Right — history + markets + files */}
        <div className="space-y-4">
          <TeamMemberHistoryPanel member={member} />
          <TeamMemberMarketsPanel member={member} />
          <TeamMemberFilesPanel memberId={member.id} files={member.files} />
        </div>
      </div>

      {/* Full-width — skills & capabilities */}
      <TeamMemberCapabilitiesPanel
        memberId={member.id}
        capabilities={capabilities}
        subCapabilitiesGrouped={subCapabilitiesGrouped}
      />
    </div>
  )
}
