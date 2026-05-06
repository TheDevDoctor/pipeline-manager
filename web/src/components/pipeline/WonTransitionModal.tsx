'use client'

import { useState, useEffect } from 'react'
import { X, Trophy } from '@phosphor-icons/react'
import { markProjectWon } from '@/app/actions/projects'
import type { TeamMember } from '@/lib/types/clients'

interface Props {
  projectId: string
  projectName: string
  practiceTeam: TeamMember[]
  onClose: () => void
}

export function WonTransitionModal({ projectId, projectName, practiceTeam, onClose }: Props) {
  const [wonDate, setWonDate] = useState('')
  const [internalCode, setInternalCode] = useState('')
  const [startDate, setStartDate] = useState('')
  const [projectManagerId, setProjectManagerId] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleSubmit() {
    setSubmitting(true)
    await markProjectWon(projectId, {
      wonDate: wonDate || undefined,
      internalCode: internalCode || undefined,
      startDate: startDate || undefined,
      projectManagerId: projectManagerId || undefined,
    })
    // markProjectWon redirects — no need to close manually
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="relative w-full max-w-md bg-white rounded-2xl border border-slate-200/60 shadow-[0_24px_64px_-8px_rgba(0,0,0,0.18)] p-6">
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <X size={16} />
        </button>

        {/* Header */}
        <div className="flex items-start gap-3 mb-5">
          <span className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
            <Trophy size={18} className="text-emerald-600" weight="fill" />
          </span>
          <div>
            <p className="text-base font-bold text-slate-900">Mark as Won</p>
            <p className="text-sm text-slate-500 mt-0.5 truncate max-w-[300px]">{projectName}</p>
          </div>
        </div>

        <p className="text-xs text-slate-400 mb-5 leading-relaxed">
          These details can be filled in later — nothing here is required.
        </p>

        {/* Fields */}
        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Won Date</label>
            <input
              type="date"
              value={wonDate}
              onChange={(e) => setWonDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Internal Project Code</label>
            <input
              type="text"
              value={internalCode}
              onChange={(e) => setInternalCode(e.target.value)}
              placeholder="e.g. PM-2025-042"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Delivery Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Project Manager</label>
            <select
              value={projectManagerId}
              onChange={(e) => setProjectManagerId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300"
            >
              <option value="">— Select PM (optional) —</option>
              {practiceTeam.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 text-sm font-semibold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex-1 px-4 py-2.5 text-sm font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition-colors"
          >
            {submitting ? 'Saving…' : 'Mark as Won'}
          </button>
        </div>
      </div>
    </div>
  )
}
