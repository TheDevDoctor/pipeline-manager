'use client'

import { useState, useTransition } from 'react'
import { Users, Plus, Trash, X, PencilSimple } from '@phosphor-icons/react'
import { cn } from '@/lib/utils/cn'
import {
  addOpportunityTeamMember,
  removeOpportunityTeamMember,
  updateOpportunityTeamMember,
} from '@/app/actions/team'
import { OPPORTUNITY_TEAM_ROLES } from '@/lib/types/team'
import type { OpportunityTeamMember, PendingTeamEntry } from '@/lib/types/team'
import type { TeamMember } from '@/lib/types/clients'

const ROLE_STYLES: Record<string, string> = {
  'Lead Partner':          'text-violet-700 bg-violet-50 ring-violet-200',
  'Subject Matter Expert': 'text-blue-700 bg-blue-50 ring-blue-200',
  'Proposal Lead':         'text-amber-700 bg-amber-50 ring-amber-200',
  'Support':               'text-slate-600 bg-slate-100 ring-slate-200',
}

const LEVEL_LABELS: Record<string, string> = {
  partner:   'Partner',
  principal: 'Principal',
  director:  'Director',
  em:        'Eng. Manager',
  sc:        'Sr. Consultant',
  associate: 'Associate',
}

const inputCls = 'px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300'
const selectCls = 'text-xs border border-slate-200 rounded-lg px-2 py-1.5 text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 transition-colors'

/** Normalised shape used for row rendering — covers both live and pending entries */
interface NormEntry {
  key: string
  teamMemberId: string
  memberName: string
  memberLevel: string
  roleOnOpportunity: string
  allocationPct: number | null
  startDate: string | null
  endDate: string | null
}

type Props =
  | {
      /** Live mode — opportunity already exists; mutations go straight to the DB */
      opportunityId: string
      team: OpportunityTeamMember[]
      allMembers: TeamMember[]
      pendingEntries?: never
      onPendingChange?: never
    }
  | {
      /** Pending mode — opportunity not yet created; mutations are in-memory only */
      opportunityId?: never
      team?: never
      allMembers: TeamMember[]
      pendingEntries: PendingTeamEntry[]
      onPendingChange: (entries: PendingTeamEntry[]) => void
    }

export function OpportunityTeamEditor(props: Props) {
  const isLive = !!props.opportunityId

  // Normalise whichever list we have into a unified shape for rendering
  const entries: NormEntry[] = isLive
    ? (props.team ?? []).map((m) => ({
        key: m.id,
        teamMemberId: m.teamMemberId,
        memberName: m.memberName,
        memberLevel: m.memberLevel,
        roleOnOpportunity: m.roleOnOpportunity,
        allocationPct: m.allocationPct,
        startDate: m.startDate,
        endDate: m.endDate,
      }))
    : (props.pendingEntries ?? []).map((e) => ({
        key: e.tempId,
        teamMemberId: e.teamMemberId,
        memberName: e.memberName,
        memberLevel: e.memberLevel,
        roleOnOpportunity: e.roleOnOpportunity,
        allocationPct: e.allocationPct,
        startDate: e.startDate,
        endDate: e.endDate,
      }))

  const [showAdd, setShowAdd] = useState(false)
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [addForm, setAddForm] = useState({
    teamMemberId: '',
    roleOnOpportunity: 'Support',
    allocationPct: '',
    startDate: '',
    endDate: '',
  })
  const [editForm, setEditForm] = useState({
    roleOnOpportunity: '',
    allocationPct: '',
    startDate: '',
    endDate: '',
  })
  const [isPending, startTransition] = useTransition()

  const existingIds = new Set(entries.map((e) => e.teamMemberId))
  const available = props.allMembers.filter((m) => !existingIds.has(m.id))

  // ── Add ────────────────────────────────────────────────────────────────────

  function handleAdd() {
    if (!addForm.teamMemberId) return

    if (isLive) {
      startTransition(async () => {
        await addOpportunityTeamMember({
          opportunityId: props.opportunityId!,
          teamMemberId: addForm.teamMemberId,
          roleOnOpportunity: addForm.roleOnOpportunity,
          allocationPct: addForm.allocationPct ? Number(addForm.allocationPct) : null,
          startDate: addForm.startDate || null,
          endDate: addForm.endDate || null,
        })
        resetAddForm()
      })
    } else {
      const member = props.allMembers.find((m) => m.id === addForm.teamMemberId)
      if (!member) return
      const newEntry: PendingTeamEntry = {
        tempId: crypto.randomUUID(),
        teamMemberId: addForm.teamMemberId,
        memberName: member.name,
        memberLevel: member.level,
        roleOnOpportunity: addForm.roleOnOpportunity,
        allocationPct: addForm.allocationPct ? Number(addForm.allocationPct) : null,
        startDate: addForm.startDate || null,
        endDate: addForm.endDate || null,
      }
      props.onPendingChange!([...(props.pendingEntries ?? []), newEntry])
      resetAddForm()
    }
  }

  function resetAddForm() {
    setAddForm({ teamMemberId: '', roleOnOpportunity: 'Support', allocationPct: '', startDate: '', endDate: '' })
    setShowAdd(false)
  }

  // ── Remove ─────────────────────────────────────────────────────────────────

  function handleRemove(key: string) {
    if (isLive) {
      startTransition(async () => {
        await removeOpportunityTeamMember(key, props.opportunityId!)
      })
    } else {
      props.onPendingChange!((props.pendingEntries ?? []).filter((e) => e.tempId !== key))
    }
  }

  // ── Edit ───────────────────────────────────────────────────────────────────

  function startEdit(entry: NormEntry) {
    setEditingKey(entry.key)
    setEditForm({
      roleOnOpportunity: entry.roleOnOpportunity,
      allocationPct: entry.allocationPct != null ? String(entry.allocationPct) : '',
      startDate: entry.startDate ?? '',
      endDate: entry.endDate ?? '',
    })
  }

  function handleEdit() {
    if (!editingKey) return

    if (isLive) {
      startTransition(async () => {
        await updateOpportunityTeamMember(editingKey, {
          opportunityId: props.opportunityId!,
          roleOnOpportunity: editForm.roleOnOpportunity,
          allocationPct: editForm.allocationPct ? Number(editForm.allocationPct) : null,
          startDate: editForm.startDate || null,
          endDate: editForm.endDate || null,
        })
        setEditingKey(null)
      })
    } else {
      props.onPendingChange!(
        (props.pendingEntries ?? []).map((e) =>
          e.tempId === editingKey
            ? {
                ...e,
                roleOnOpportunity: editForm.roleOnOpportunity,
                allocationPct: editForm.allocationPct ? Number(editForm.allocationPct) : null,
                startDate: editForm.startDate || null,
                endDate: editForm.endDate || null,
              }
            : e
        )
      )
      setEditingKey(null)
    }
  }

  function initials(name: string) {
    return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] p-5">
      {/* Header */}
      <div className="flex items-center gap-2 pb-3 mb-4 border-b border-slate-100">
        <span className="text-violet-400 shrink-0"><Users size={15} weight="bold" /></span>
        <p className="text-sm font-semibold text-slate-800">Bid Team</p>
        {entries.length > 0 && (
          <span className="ml-auto text-xs font-semibold text-slate-500">{entries.length}</span>
        )}
        {!showAdd && (
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className={cn(
              'flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors',
              entries.length > 0 && 'ml-0'
            )}
          >
            <Plus size={12} weight="bold" /> Add Member
          </button>
        )}
      </div>

      {/* Current members */}
      {entries.length > 0 && (
        <div className="space-y-2 mb-4">
          {entries.map((entry) => (
            <div key={entry.key}>
              {editingKey === entry.key ? (
                /* ── Edit inline form ── */
                <div className="p-3 rounded-xl border border-violet-100 bg-violet-50/40 space-y-3">
                  <p className="text-xs font-semibold text-slate-700">Edit {entry.memberName}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Role</label>
                      <select
                        className={cn(selectCls, 'w-full')}
                        value={editForm.roleOnOpportunity}
                        onChange={(e) => setEditForm((f) => ({ ...f, roleOnOpportunity: e.target.value }))}
                      >
                        {OPPORTUNITY_TEAM_ROLES.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Allocation %</label>
                      <input
                        type="number" min={0} max={100}
                        className={cn(inputCls, 'w-full')}
                        value={editForm.allocationPct}
                        onChange={(e) => setEditForm((f) => ({ ...f, allocationPct: e.target.value }))}
                        placeholder="e.g. 50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Start date</label>
                      <input
                        type="date"
                        className={cn(inputCls, 'w-full')}
                        value={editForm.startDate}
                        onChange={(e) => setEditForm((f) => ({ ...f, startDate: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">End date</label>
                      <input
                        type="date"
                        className={cn(inputCls, 'w-full')}
                        value={editForm.endDate}
                        onChange={(e) => setEditForm((f) => ({ ...f, endDate: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setEditingKey(null)}
                      className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleEdit}
                      disabled={isPending}
                      className="px-3 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 disabled:opacity-50 transition-colors"
                    >
                      {isPending ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                </div>
              ) : (
                /* ── Member row ── */
                <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-50/80 border border-slate-100 group">
                  <div className="w-8 h-8 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
                    <span className="text-[10px] font-bold">{initials(entry.memberName)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{entry.memberName}</p>
                    <p className="text-[11px] text-slate-400">{LEVEL_LABELS[entry.memberLevel] ?? entry.memberLevel}</p>
                  </div>
                  <span className={cn(
                    'text-[10px] font-semibold px-2 py-0.5 rounded-full ring-1 shrink-0 hidden sm:inline-flex',
                    ROLE_STYLES[entry.roleOnOpportunity] ?? 'text-slate-600 bg-slate-100 ring-slate-200'
                  )}>
                    {entry.roleOnOpportunity}
                  </span>
                  {entry.allocationPct != null && (
                    <span className="text-sm font-bold text-violet-600 shrink-0 w-10 text-right">
                      {entry.allocationPct}%
                    </span>
                  )}
                  {(entry.startDate || entry.endDate) && (
                    <span className="text-[11px] text-slate-400 shrink-0 hidden lg:block">
                      {entry.startDate ?? '—'} → {entry.endDate ?? '—'}
                    </span>
                  )}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(entry)}
                      disabled={isPending}
                      className="p-1 rounded text-slate-300 hover:text-violet-600 hover:bg-violet-50 transition-colors"
                      aria-label="Edit"
                    >
                      <PencilSimple size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(entry.key)}
                      disabled={isPending}
                      className="p-1 rounded text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                      aria-label="Remove"
                    >
                      <Trash size={13} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add form */}
      {showAdd && (
        <div className="space-y-3 p-4 rounded-xl border border-violet-100 bg-violet-50/40">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-700">Add team member</p>
            <button type="button" onClick={() => setShowAdd(false)} className="p-0.5 text-slate-400 hover:text-slate-700">
              <X size={13} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-400 mb-1">Member</label>
              <select
                className={cn(selectCls, 'w-full')}
                value={addForm.teamMemberId}
                onChange={(e) => setAddForm((f) => ({ ...f, teamMemberId: e.target.value }))}
              >
                <option value="">Select a team member…</option>
                {available.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Role</label>
              <select
                className={cn(selectCls, 'w-full')}
                value={addForm.roleOnOpportunity}
                onChange={(e) => setAddForm((f) => ({ ...f, roleOnOpportunity: e.target.value }))}
              >
                {OPPORTUNITY_TEAM_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Allocation % <span className="text-slate-300">(optional)</span></label>
              <input
                type="number" min={0} max={100}
                className={cn(inputCls, 'w-full')}
                value={addForm.allocationPct}
                onChange={(e) => setAddForm((f) => ({ ...f, allocationPct: e.target.value }))}
                placeholder="e.g. 50"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Start date <span className="text-slate-300">(optional)</span></label>
              <input
                type="date"
                className={cn(inputCls, 'w-full')}
                value={addForm.startDate}
                onChange={(e) => setAddForm((f) => ({ ...f, startDate: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">End date <span className="text-slate-300">(optional)</span></label>
              <input
                type="date"
                className={cn(inputCls, 'w-full')}
                value={addForm.endDate}
                onChange={(e) => setAddForm((f) => ({ ...f, endDate: e.target.value }))}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={isPending || !addForm.teamMemberId}
            className="w-full py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 disabled:opacity-50 transition-colors"
          >
            {isPending ? 'Adding…' : 'Add to bid team'}
          </button>
        </div>
      )}

      {!showAdd && entries.length === 0 && (
        <p className="text-xs text-slate-400 text-center py-2">No team members assigned yet.</p>
      )}
    </div>
  )
}
