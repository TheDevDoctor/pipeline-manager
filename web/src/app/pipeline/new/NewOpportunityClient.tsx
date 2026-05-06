'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from '@phosphor-icons/react'
import { ProjectForm } from '@/components/pipeline/ProjectForm'
import { StageSelector } from '@/components/pipeline/StageSelector'
import { ACTIVE_STAGES } from '@/lib/constants/pipeline'
import type { ProjectFormData } from '@/app/actions/pipeline'
import type { TeamMember } from '@/lib/types/clients'
import type { SubCapabilityGrouped } from '@/lib/types/capabilities'

interface Props {
  clients: string[]
  practiceTeam: TeamMember[]
  subCapabilitiesGrouped: SubCapabilityGrouped[]
  action: (data: ProjectFormData) => Promise<unknown>
}

export function NewOpportunityClient({ clients, practiceTeam, subCapabilitiesGrouped, action }: Props) {
  const [stage, setStage] = useState<string>(ACTIVE_STAGES[0])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/pipeline"
            className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white border border-slate-200/60 transition-colors"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h2 className="text-lg font-bold text-slate-900">New Opportunity</h2>
            <p className="text-sm text-slate-500">Add a new pipeline opportunity</p>
          </div>
        </div>
        <StageSelector value={stage} onChange={setStage} />
      </div>

      <ProjectForm
        clients={clients}
        practiceTeam={practiceTeam}
        subCapabilitiesGrouped={subCapabilitiesGrouped}
        action={action}
        submitLabel="Create opportunity"
        externalStage={stage}
        onExternalStageChange={setStage}
      />
    </div>
  )
}
