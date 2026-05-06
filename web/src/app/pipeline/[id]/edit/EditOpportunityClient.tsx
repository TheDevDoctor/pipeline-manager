'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Warning } from '@phosphor-icons/react'
import { ProjectForm } from '@/components/pipeline/ProjectForm'
import { StageSelector } from '@/components/pipeline/StageSelector'
import { WonTransitionModal } from '@/components/pipeline/WonTransitionModal'
import { OpportunityTeamEditor } from '@/components/pipeline/OpportunityTeamEditor'
import type { Project } from '@/lib/types/pipeline'
import type { ProjectFormData } from '@/app/actions/pipeline'
import type { TeamMember } from '@/lib/types/clients'
import type { OpportunityTeamMember } from '@/lib/types/team'
import type { SubCapabilityGrouped, CapabilityTagEntry } from '@/lib/types/capabilities'
import { safeReturnUrl } from '@/lib/utils/cn'

interface Props {
  project: Project
  clients: string[]
  practiceTeam: TeamMember[]
  opportunityTeam: OpportunityTeamMember[]
  subCapabilitiesGrouped: SubCapabilityGrouped[]
  initialCapabilities: CapabilityTagEntry[]
  action: (data: ProjectFormData) => Promise<void>
}

export function EditOpportunityClient({ project, clients, practiceTeam, opportunityTeam, subCapabilitiesGrouped, initialCapabilities, action }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const returnTo = searchParams.get('returnTo')
  const [isDirty, setIsDirty] = useState(false)
  const [showDialog, setShowDialog] = useState(false)
  const [pendingNav, setPendingNav] = useState<(() => void) | null>(null)

  const [stage, setStage] = useState<string>(project.stage)
  const [showWonModal, setShowWonModal] = useState(false)
  const stageMounted = useRef(false)

  // Track stage changes as dirty
  // Reset on cleanup so StrictMode double-invocation is handled correctly
  useEffect(() => {
    return () => { stageMounted.current = false }
  }, [])

  useEffect(() => {
    if (!stageMounted.current) {
      stageMounted.current = true
      return
    }
    setIsDirty(true)
  }, [stage])

  function guardedNavigate(nav: () => void) {
    if (isDirty) {
      setPendingNav(() => nav)
      setShowDialog(true)
    } else {
      nav()
    }
  }

  function handleBack() {
    guardedNavigate(() => router.push(safeReturnUrl(returnTo, `/pipeline/${project.id}`)))
  }

  function handleLeave() {
    setShowDialog(false)
    setIsDirty(false)
    pendingNav?.()
    setPendingNav(null)
  }

  function handleStay() {
    setShowDialog(false)
    setPendingNav(null)
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header — title left, stage selector right */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white border border-slate-200/60 transition-colors"
            >
              <ArrowLeft size={16} />
            </button>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900">Edit Opportunity</h2>
              <p className="text-sm text-slate-500 truncate">{project.name}</p>
            </div>
          </div>
          <StageSelector
            value={stage}
            onChange={(newStage) => {
              if (newStage === 'Project Won') {
                setShowWonModal(true)
              } else {
                setStage(newStage)
              }
            }}
          />
        </div>

        <ProjectForm
          clients={clients}
          practiceTeam={practiceTeam}
          subCapabilitiesGrouped={subCapabilitiesGrouped}
          initialCapabilities={initialCapabilities}
          initialData={project}
          action={action}
          submitLabel="Save changes"
          externalStage={stage}
          onExternalStageChange={setStage}
          onDirtyChange={setIsDirty}
          onCancel={handleBack}
          beforeActions={
            <OpportunityTeamEditor
              opportunityId={project.id}
              team={opportunityTeam}
              allMembers={practiceTeam}
            />
          }
        />
      </div>

      {showWonModal && (
        <WonTransitionModal
          projectId={project.id}
          projectName={project.name}
          practiceTeam={practiceTeam}
          onClose={() => setShowWonModal(false)}
        />
      )}

      {showDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/25 backdrop-blur-[2px]"
            onClick={handleStay}
          />
          <div className="relative bg-white rounded-2xl border border-slate-200/60 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.15)] p-6 max-w-sm w-full mx-4">
            <div className="flex items-start gap-3 mb-5">
              <div className="flex-shrink-0 w-9 h-9 rounded-full bg-amber-50 border border-amber-100 flex items-center justify-center">
                <Warning size={17} weight="fill" className="text-amber-500" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">Unsaved changes</p>
                <p className="text-sm text-slate-500 mt-1">
                  You have unsaved changes that will be lost if you leave this page.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={handleStay}
                className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={handleLeave}
                className="px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-semibold hover:bg-red-600 transition-colors"
              >
                Leave without saving
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
