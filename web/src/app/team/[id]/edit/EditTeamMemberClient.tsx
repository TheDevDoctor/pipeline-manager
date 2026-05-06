'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Warning } from '@phosphor-icons/react'
import { EditTeamMemberForm } from '@/components/team/EditTeamMemberForm'
import type { TeamMemberDetail, TeamMemberProfileData } from '@/lib/types/team'

interface Props {
  member: TeamMemberDetail
  action: (data: TeamMemberProfileData) => Promise<void>
}

export function EditTeamMemberClient({ member, action }: Props) {
  const router = useRouter()
  const [isDirty, setIsDirty] = useState(false)
  const [showDialog, setShowDialog] = useState(false)
  const [pendingNav, setPendingNav] = useState<(() => void) | null>(null)

  function guardedNavigate(nav: () => void) {
    if (isDirty) {
      setPendingNav(() => nav)
      setShowDialog(true)
    } else {
      nav()
    }
  }

  function handleBack() {
    guardedNavigate(() => router.push(`/team/${member.id}`))
  }

  function handleLeave() {
    setShowDialog(false)
    setIsDirty(false)
    pendingNav?.()
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleBack}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-violet-600 transition-colors"
        >
          <ArrowLeft size={15} weight="bold" />
          Back
        </button>
        <span className="text-slate-300">/</span>
        <span className="text-sm text-slate-500">{member.name}</span>
        <span className="text-slate-300">/</span>
        <span className="text-sm font-semibold text-slate-800">Edit</span>
      </div>

      {/* Form */}
      <EditTeamMemberForm
        member={member}
        onDirty={() => setIsDirty(true)}
        action={async (data) => {
          await action(data)
          setIsDirty(false)
          router.push(`/team/${member.id}`)
        }}
      />

      {/* Unsaved changes dialog */}
      {showDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200/60 p-6 max-w-sm w-full mx-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                <Warning size={18} weight="bold" className="text-amber-500" />
              </div>
              <h2 className="text-base font-bold text-slate-900">Unsaved changes</h2>
            </div>
            <p className="text-sm text-slate-500 mb-5">
              You have unsaved changes. Are you sure you want to leave?
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowDialog(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Stay
              </button>
              <button
                onClick={handleLeave}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 transition-colors"
              >
                Leave anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
