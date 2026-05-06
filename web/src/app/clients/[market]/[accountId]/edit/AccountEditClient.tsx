'use client'

import { useState, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Pencil, Trash, Plus, Check, Star } from '@phosphor-icons/react/dist/ssr'
import { cn, safeReturnUrl } from '@/lib/utils/cn'
import {
  updateAccount,
  saveStakeholder,
  deleteStakeholder,
  saveAction,
  deleteAction,
  saveFormationMember,
  deleteFormationMember,
} from '@/app/actions/clients'
import type {
  AccountDetail, AccountTier, AccountCategory, RightToWin,
  EngagementStatus, ActionType, ActionStatus, TeamMember,
} from '@/lib/types/clients'
import { MARKET_TEAM_ROLE_LABELS } from '@/lib/constants/clients'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { CODE_TO_ISO } from '@/lib/constants/pipeline'

const inputCls =
  'text-sm border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 w-full transition-colors'

function FormattedAmountInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [focused, setFocused] = useState(false)
  const displayValue = focused ? value : (value ? Number(value).toLocaleString('en-US') : '')
  return (
    <input
      type="text"
      inputMode="numeric"
      value={displayValue}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, ''))}
      className={inputCls}
    />
  )
}

const smallInputCls =
  'text-xs border border-slate-200 rounded-md px-2 py-1.5 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 transition-colors'

const CATEGORIES: AccountCategory[] = ['provider', 'pharma', 'regulator', 'payor', 'investor', 'innovation', 'other']
const TIERS: AccountTier[] = ['active', 'in_pursuit', 'target', 'watch_list']
const TIER_LABELS: Record<AccountTier, string> = {
  active: 'Active', in_pursuit: 'In Pursuit', target: 'Target', watch_list: 'Watch List',
}
const CATEGORY_LABELS: Record<AccountCategory, string> = {
  provider: 'Provider', pharma: 'Pharma', regulator: 'Regulator', payor: 'Payor',
  investor: 'Investor', innovation: 'Innovation', other: 'Other',
}
const RTW_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: '—' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

const ENGAGEMENT_VALUES: EngagementStatus[] = ['not_engaged', 'exploring', 'engaged', 'invested', 'sold']
const ENGAGEMENT_LABELS: Record<EngagementStatus, string> = {
  not_engaged: 'Not Engaged', exploring: 'Exploring', engaged: 'Engaged',
  invested: 'Invested', sold: 'Sold Project',
}

const ACTION_TYPES: ActionType[] = ['commercial', 'investment', 'relationship']
const ACTION_TYPE_LABELS: Record<ActionType, string> = {
  commercial: 'Commercial', investment: 'Investment', relationship: 'Relationship',
}
const ACTION_STATUSES: ActionStatus[] = ['pending', 'in_progress', 'completed']
const ACTION_STATUS_LABELS: Record<ActionStatus, string> = {
  pending: 'Pending', in_progress: 'In Progress', completed: 'Completed',
}

interface Props {
  detail: AccountDetail
  practiceTeam: TeamMember[]
}

export function AccountEditClient({ detail, practiceTeam }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const returnTo = searchParams.get('returnTo')
  const [isPending, startTransition] = useTransition()
  const [isRowPending, startRowTransition] = useTransition()

  // ── Account fields ─────────────────────────────────────────────────────────
  const [category, setCategory]            = useState<AccountCategory>(detail.category)
  const [tier, setTier]                    = useState<AccountTier>(detail.tier)
  const [rightToWin, setRightToWin]        = useState(detail.rightToWin ?? '')
  const [nearUsd, setNearUsd]              = useState(detail.revenuePotentialNearUsd?.toString() ?? '')
  const [yrUsd, setYrUsd]                  = useState(detail.revenuePotential3yrUsd?.toString() ?? '')
  const [overview, setOverview]            = useState(detail.overview)
  const [differentiation, setDiff]         = useState(detail.differentiation)
  const [competitiveNotes, setCompetitive] = useState(detail.competitiveNotes)

  // ── Stakeholder editing ────────────────────────────────────────────────────
  const [editingStakeholderId, setEditingStakeholderId] = useState<string | null>(null)
  const [editStakeholderVals, setEditStakeholderVals] = useState<{
    name: string; title: string; engagementStatus: EngagementStatus; areasOfCollaboration: string; isPriorityFocus: boolean
  }>({ name: '', title: '', engagementStatus: 'not_engaged', areasOfCollaboration: '', isPriorityFocus: false })

  const [showAddStakeholder, setShowAddStakeholder] = useState(false)
  const [sName, setSName]       = useState('')
  const [sTitle, setSTitle]     = useState('')
  const [sStatus, setSStatus]   = useState<EngagementStatus>('not_engaged')
  const [sAreas, setSAreas]     = useState('')
  const [sPriority, setSPriority] = useState(false)

  // ── Formation editing ──────────────────────────────────────────────────────
  const [editingFormationId, setEditingFormationId] = useState<string | null>(null)
  const [editFormationVals, setEditFormationVals] = useState<{ personId: string; role: string }>(
    { personId: '', role: 'support' }
  )
  const [showAddFormation, setShowAddFormation] = useState(false)
  const [fPersonId, setFPersonId] = useState('')
  const [fRole, setFRole] = useState('support')

  function startEditFormation(m: typeof detail.team[number]) {
    setEditingFormationId(m.id)
    setEditFormationVals({ personId: m.personId ?? '', role: m.role })
  }

  function handleSaveFormation(id: string, sortOrder: number) {
    const person = practiceTeam.find((p) => p.id === editFormationVals.personId)
    mutate(async () => {
      await saveFormationMember(id, {
        accountId: detail.id,
        personId: person?.id ?? null,
        personName: person?.name ?? '',
        role: editFormationVals.role,
        title: person ? (MARKET_TEAM_ROLE_LABELS[person.level] ?? '') : '',
        sortOrder,
      })
      setEditingFormationId(null)
    })
  }

  function handleAddFormation() {
    if (!fPersonId) return
    const person = practiceTeam.find((p) => p.id === fPersonId)!
    mutate(async () => {
      await saveFormationMember(null, {
        accountId: detail.id,
        personId: person.id,
        personName: person.name,
        role: fRole,
        title: MARKET_TEAM_ROLE_LABELS[person.level] ?? '',
        sortOrder: detail.team.length,
      })
      setFPersonId(''); setFRole('support')
      setShowAddFormation(false)
    })
  }

  // ── Action editing ─────────────────────────────────────────────────────────
  const [editingActionId, setEditingActionId] = useState<string | null>(null)
  const [editActionVals, setEditActionVals] = useState<{
    description: string; actionType: ActionType; owner: string; targetDate: string; status: ActionStatus
  }>({ description: '', actionType: 'commercial', owner: '', targetDate: '', status: 'pending' })

  const [showAddAction, setShowAddAction] = useState(false)
  const [aDesc, setADesc]   = useState('')
  const [aType, setAType]   = useState<ActionType>('commercial')
  const [aOwner, setAOwner] = useState('')
  const [aDate, setADate]   = useState('')

  const backHref = safeReturnUrl(returnTo, `/clients/${detail.market.code.toLowerCase()}/${detail.id}`)

  function mutate(fn: () => Promise<unknown>) {
    startRowTransition(async () => { await fn(); router.refresh() })
  }

  function handleSave() {
    startTransition(async () => {
      await updateAccount(detail.id, {
        category, tier,
        rightToWin: rightToWin || null,
        overview, differentiation, competitiveNotes,
        revenuePotentialNearUsd: nearUsd ? parseFloat(nearUsd) : null,
        revenuePotential3yrUsd:  yrUsd  ? parseFloat(yrUsd)  : null,
      })
      router.push(backHref)
      router.refresh()
    })
  }

  // ── Stakeholder handlers ───────────────────────────────────────────────────
  function startEditStakeholder(s: typeof detail.stakeholders[number]) {
    setEditingStakeholderId(s.id)
    setEditStakeholderVals({
      name: s.name,
      title: s.title,
      engagementStatus: s.engagementStatus,
      areasOfCollaboration: s.areasOfCollaboration.join(', '),
      isPriorityFocus: s.isPriorityFocus,
    })
  }

  function handleSaveStakeholder(id: string) {
    const v = editStakeholderVals
    mutate(async () => {
      await saveStakeholder(id, {
        accountId: detail.id,
        name: v.name.trim(),
        title: v.title.trim(),
        engagementStatus: v.engagementStatus,
        areasOfCollaboration: v.areasOfCollaboration.split(',').map((a) => a.trim()).filter(Boolean),
        isPriorityFocus: v.isPriorityFocus,
      })
      setEditingStakeholderId(null)
    })
  }

  function handleAddStakeholder() {
    if (!sName.trim()) return
    mutate(async () => {
      await saveStakeholder(null, {
        accountId: detail.id,
        name: sName.trim(),
        title: sTitle.trim(),
        engagementStatus: sStatus,
        areasOfCollaboration: sAreas.split(',').map((a) => a.trim()).filter(Boolean),
        isPriorityFocus: sPriority,
      })
      setSName(''); setSTitle(''); setSStatus('not_engaged'); setSAreas(''); setSPriority(false)
      setShowAddStakeholder(false)
    })
  }

  // ── Action handlers ────────────────────────────────────────────────────────
  function startEditAction(a: typeof detail.actions[number]) {
    setEditingActionId(a.id)
    setEditActionVals({
      description: a.description,
      actionType: a.actionType,
      owner: a.owner,
      targetDate: a.targetDate ?? '',
      status: a.status,
    })
  }

  function handleSaveAction(id: string) {
    const v = editActionVals
    mutate(async () => {
      await saveAction(id, {
        accountId: detail.id,
        description: v.description.trim(),
        actionType: v.actionType,
        owner: v.owner.trim(),
        targetDate: v.targetDate || null,
        status: v.status,
      })
      setEditingActionId(null)
    })
  }

  function handleAddAction() {
    if (!aDesc.trim()) return
    mutate(async () => {
      await saveAction(null, { accountId: detail.id, description: aDesc.trim(), actionType: aType, owner: aOwner.trim(), targetDate: aDate || null })
      setADesc(''); setAType('commercial'); setAOwner(''); setADate('')
      setShowAddAction(false)
    })
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
            <Link href="/clients" className="hover:text-slate-600 transition-colors">Clients</Link>
            <span>/</span>
            <Link href={`/clients/${detail.market.code.toLowerCase()}`} className="hover:text-slate-600 transition-colors">
              <FlagIcon iso={CODE_TO_ISO[detail.market.code] ?? ''} /> {detail.market.code}
            </Link>
            <span>/</span>
            <Link href={backHref} className="hover:text-slate-600 transition-colors">{detail.name}</Link>
            <span>/</span>
            <span className="text-slate-600">Edit</span>
          </div>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">{detail.name}</h2>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={backHref}
            className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </Link>
          <button
            onClick={handleSave}
            disabled={isPending}
            className="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors disabled:opacity-60"
          >
            {isPending ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>

      {/* Two-column grid: left = account info, right = people & actions */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">

      {/* LEFT COLUMN */}
      <div className="space-y-5">

      {/* Classification */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-800">Classification</h3>
        </div>
        <div className="px-5 py-4 grid grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as AccountCategory)} className={inputCls}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Tier</label>
            <select value={tier} onChange={(e) => setTier(e.target.value as AccountTier)} className={inputCls}>
              {TIERS.map((t) => <option key={t} value={t}>{TIER_LABELS[t]}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Right to Win</label>
            <select value={rightToWin} onChange={(e) => setRightToWin(e.target.value)} className={inputCls}>
              {RTW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>
        <div className="px-5 pb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Near-term Revenue (USD)</label>
            <FormattedAmountInput value={nearUsd} onChange={setNearUsd} />
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">3-year Revenue (USD)</label>
            <FormattedAmountInput value={yrUsd} onChange={setYrUsd} />
          </div>
        </div>
      </div>

      {/* Intelligence */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-800">Account Intelligence</h3>
        </div>
        <div className="px-5 py-4 space-y-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Account Context</label>
            <textarea
              value={overview}
              onChange={(e) => setOverview(e.target.value)}
              rows={4}
              placeholder="Overview of the account, its priorities, and current status…"
              className={cn(inputCls, 'resize-none')}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Our Position & Differentiation</label>
            <textarea
              value={differentiation}
              onChange={(e) => setDiff(e.target.value)}
              rows={4}
              placeholder="Our team's unique value proposition and competitive strengths for this account…"
              className={cn(inputCls, 'resize-none')}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Competitive Landscape</label>
            <textarea
              value={competitiveNotes}
              onChange={(e) => setCompetitive(e.target.value)}
              rows={3}
              placeholder="Competitors active on this account and Our positioning vs each…"
              className={cn(inputCls, 'resize-none')}
            />
          </div>
        </div>
      </div>

      </div>{/* end left column */}

      {/* RIGHT COLUMN */}
      <div className="space-y-5">

      {/* Flying Formation */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">Flying Formation</h3>
          <button
            onClick={() => { setShowAddFormation((v) => !v); setEditingFormationId(null) }}
            className="flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-700 transition-colors"
          >
            <Plus size={12} />Add member
          </button>
        </div>
        <div className="px-5 py-4 space-y-3">
          {detail.team.length === 0 && !showAddFormation && (
            <p className="text-sm text-slate-400">No formation members yet.</p>
          )}
          {detail.team.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Name</th>
                    <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Role</th>
                    <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Title</th>
                    <th className="py-2 w-16" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {detail.team.map((m) => (
                    editingFormationId === m.id ? (
                      <tr key={m.id} className="bg-violet-50/30">
                        <td className="py-2 pr-3">
                          <select
                            value={editFormationVals.personId}
                            onChange={(e) => setEditFormationVals((p) => ({ ...p, personId: e.target.value }))}
                            className={smallInputCls}
                          >
                            <option value="">Select person…</option>
                            {practiceTeam.map((p) => (
                              <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 pr-3">
                          <select
                            value={editFormationVals.role}
                            onChange={(e) => setEditFormationVals((p) => ({ ...p, role: e.target.value }))}
                            className={smallInputCls}
                          >
                            <option value="lead">Lead Partner</option>
                            <option value="qb">Quarterback</option>
                            <option value="support">Support</option>
                          </select>
                        </td>
                        <td className="py-2 pr-3 text-xs text-slate-500">
                          {editFormationVals.personId
                            ? (MARKET_TEAM_ROLE_LABELS[practiceTeam.find((p) => p.id === editFormationVals.personId)?.level ?? ''] ?? '—')
                            : '—'}
                        </td>
                        <td className="py-2">
                          <div className="flex items-center gap-2">
                            <button onClick={() => setEditingFormationId(null)} className="text-xs text-slate-400 hover:text-slate-600 transition-colors">Cancel</button>
                            <button
                              onClick={() => handleSaveFormation(m.id, m.sortOrder)}
                              disabled={!editFormationVals.personId || isRowPending}
                              className="flex items-center gap-1 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60"
                            >
                              <Check size={11} />Save
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      <tr key={m.id} className="hover:bg-slate-50/50 group">
                        <td className="py-2 pr-3 font-medium text-slate-800">{m.personName}</td>
                        <td className="py-2 pr-3 text-xs text-slate-500 capitalize">{m.role === 'qb' ? 'Quarterback' : m.role === 'lead' ? 'Lead Partner' : 'Support'}</td>
                        <td className="py-2 pr-3 text-xs text-slate-500">{m.title || '—'}</td>
                        <td className="py-2">
                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => startEditFormation(m)} className="p-1 text-slate-400 hover:text-violet-600 transition-colors" title="Edit">
                              <Pencil size={15} />
                            </button>
                            <button onClick={() => mutate(() => deleteFormationMember(m.id))} className="p-1 text-rose-400 hover:text-rose-600 transition-colors" title="Delete">
                              <Trash size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Add formation member form */}
          {showAddFormation && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">New Member</p>
              <div className="flex items-center gap-2">
                <select value={fPersonId} onChange={(e) => setFPersonId(e.target.value)} className={cn(smallInputCls, 'flex-1')}>
                  <option value="">Select person…</option>
                  {practiceTeam.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <select value={fRole} onChange={(e) => setFRole(e.target.value)} className={smallInputCls}>
                  <option value="lead">Lead Partner</option>
                  <option value="qb">Quarterback</option>
                  <option value="support">Support</option>
                </select>
                {fPersonId && (
                  <span className="text-xs text-slate-500 shrink-0">
                    {MARKET_TEAM_ROLE_LABELS[practiceTeam.find((p) => p.id === fPersonId)?.level ?? ''] ?? ''}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-end gap-2">
                <button onClick={() => setShowAddFormation(false)} className="text-xs text-slate-400 hover:text-slate-600 transition-colors">Cancel</button>
                <button
                  onClick={handleAddFormation}
                  disabled={!fPersonId || isRowPending}
                  className="flex items-center gap-1 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60"
                >
                  <Plus size={11} />Add
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action Plan */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">Action Plan</h3>
          <button
            onClick={() => { setShowAddAction((v) => !v); setEditingActionId(null) }}
            className="flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-700 transition-colors"
          >
            <Plus size={12} />Add action
          </button>
        </div>
        <div className="px-5 py-4 space-y-3">
          {detail.actions.length === 0 && !showAddAction && (
            <p className="text-sm text-slate-400">No actions yet.</p>
          )}
          {detail.actions.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Action</th>
                    <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Type</th>
                    <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Owner</th>
                    <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Target</th>
                    <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Status</th>
                    <th className="py-2 w-16" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {detail.actions.map((action) => (
                    editingActionId === action.id ? (
                      <tr key={action.id} className="bg-violet-50/30">
                        <td colSpan={6} className="py-3 pr-3">
                          <div className="space-y-2">
                            <textarea
                              value={editActionVals.description}
                              onChange={(e) => setEditActionVals((p) => ({ ...p, description: e.target.value }))}
                              placeholder="Action description *"
                              rows={2}
                              className={cn(smallInputCls, 'w-full resize-none')}
                            />
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                              <select
                                value={editActionVals.actionType}
                                onChange={(e) => setEditActionVals((p) => ({ ...p, actionType: e.target.value as ActionType }))}
                                className={smallInputCls}
                              >
                                {ACTION_TYPES.map((t) => <option key={t} value={t}>{ACTION_TYPE_LABELS[t]}</option>)}
                              </select>
                              <input
                                value={editActionVals.owner}
                                onChange={(e) => setEditActionVals((p) => ({ ...p, owner: e.target.value }))}
                                placeholder="Owner"
                                className={smallInputCls}
                              />
                              <input
                                type="date"
                                value={editActionVals.targetDate}
                                onChange={(e) => setEditActionVals((p) => ({ ...p, targetDate: e.target.value }))}
                                className={smallInputCls}
                              />
                              <select
                                value={editActionVals.status}
                                onChange={(e) => setEditActionVals((p) => ({ ...p, status: e.target.value as ActionStatus }))}
                                className={smallInputCls}
                              >
                                {ACTION_STATUSES.map((s) => <option key={s} value={s}>{ACTION_STATUS_LABELS[s]}</option>)}
                              </select>
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => setEditingActionId(null)}
                                className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => handleSaveAction(action.id)}
                                disabled={!editActionVals.description.trim() || isRowPending}
                                className="flex items-center gap-1 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60"
                              >
                                <Check size={11} />Save
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      <tr key={action.id} className="hover:bg-slate-50/50 group">
                        <td className="py-2 pr-3 max-w-[220px] text-slate-700 text-xs">{action.description}</td>
                        <td className="py-2 pr-3 text-xs text-slate-500">{ACTION_TYPE_LABELS[action.actionType]}</td>
                        <td className="py-2 pr-3 text-xs text-slate-500">{action.owner || '—'}</td>
                        <td className="py-2 pr-3 text-xs tabular-nums text-slate-500">{action.targetDate ?? '—'}</td>
                        <td className="py-2 pr-3 text-xs text-slate-500">{ACTION_STATUS_LABELS[action.status]}</td>
                        <td className="py-2">
                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => startEditAction(action)}
                              className="p-1 text-slate-400 hover:text-violet-600 transition-colors"
                              title="Edit"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => mutate(() => deleteAction(action.id))}
                              className="p-1 text-rose-400 hover:text-rose-600 transition-colors"
                              title="Delete"
                            >
                              <Trash size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Add action form */}
          {showAddAction && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">New Action</p>
              <textarea value={aDesc} onChange={(e) => setADesc(e.target.value)} placeholder="Action description *" rows={2} className={cn(smallInputCls, 'w-full resize-none')} />
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                <select value={aType} onChange={(e) => setAType(e.target.value as ActionType)} className={smallInputCls}>
                  {ACTION_TYPES.map((t) => <option key={t} value={t}>{ACTION_TYPE_LABELS[t]}</option>)}
                </select>
                <input value={aOwner} onChange={(e) => setAOwner(e.target.value)} placeholder="Owner" className={smallInputCls} />
                <input type="date" value={aDate} onChange={(e) => setADate(e.target.value)} className={smallInputCls} />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button onClick={() => setShowAddAction(false)} className="text-xs text-slate-400 hover:text-slate-600 transition-colors">Cancel</button>
                <button
                  onClick={handleAddAction}
                  disabled={!aDesc.trim() || isRowPending}
                  className="flex items-center gap-1 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60"
                >
                  <Plus size={11} />Add
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      </div>{/* end right column */}
      </div>{/* end two-column grid */}

      {/* Stakeholders — full width */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">Stakeholders</h3>
          <button
            onClick={() => { setShowAddStakeholder((v) => !v); setEditingStakeholderId(null) }}
            className="flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-700 transition-colors"
          >
            <Plus size={12} />Add stakeholder
          </button>
        </div>
        <div className="px-5 py-4 space-y-3">
          {detail.stakeholders.length === 0 && !showAddStakeholder && (
            <p className="text-sm text-slate-400">No stakeholders yet.</p>
          )}
          {detail.stakeholders.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm table-fixed">
                <colgroup>
                  <col className="w-[20%]" />
                  <col className="w-[26%]" />
                  <col className="w-[10%]" />
                  <col className="w-[40%]" />
                  <col className="w-16" />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Name</th>
                    <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Title</th>
                    <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Engagement</th>
                    <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Areas of Collaboration</th>
                    <th className="py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {detail.stakeholders.map((s) => (
                    editingStakeholderId === s.id ? (
                      <tr key={s.id} className="bg-violet-50/30">
                        <td colSpan={5} className="py-3 pr-3">
                          <div className="space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <div className="grid grid-cols-3 gap-2">
                                <input
                                  value={editStakeholderVals.name}
                                  onChange={(e) => setEditStakeholderVals((p) => ({ ...p, name: e.target.value }))}
                                  placeholder="Name *"
                                  className={smallInputCls}
                                />
                                <input
                                  value={editStakeholderVals.title}
                                  onChange={(e) => setEditStakeholderVals((p) => ({ ...p, title: e.target.value }))}
                                  placeholder="Title"
                                  className={smallInputCls}
                                />
                                <select
                                  value={editStakeholderVals.engagementStatus}
                                  onChange={(e) => setEditStakeholderVals((p) => ({ ...p, engagementStatus: e.target.value as EngagementStatus }))}
                                  className={smallInputCls}
                                >
                                  {ENGAGEMENT_VALUES.map((v) => <option key={v} value={v}>{ENGAGEMENT_LABELS[v]}</option>)}
                                </select>
                              </div>
                              <input
                                value={editStakeholderVals.areasOfCollaboration}
                                onChange={(e) => setEditStakeholderVals((p) => ({ ...p, areasOfCollaboration: e.target.value }))}
                                placeholder="Areas (comma-separated)"
                                className={smallInputCls}
                              />
                            </div>
                            <div className="flex items-center justify-between">
                              <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={editStakeholderVals.isPriorityFocus}
                                  onChange={(e) => setEditStakeholderVals((p) => ({ ...p, isPriorityFocus: e.target.checked }))}
                                  className="rounded"
                                />
                                <Star size={10} weight="fill" className="text-amber-400" />
                                Priority Focus
                              </label>
                              <div className="flex items-center gap-2">
                                <button onClick={() => setEditingStakeholderId(null)} className="text-xs text-slate-400 hover:text-slate-600 transition-colors">Cancel</button>
                                <button
                                  onClick={() => handleSaveStakeholder(s.id)}
                                  disabled={!editStakeholderVals.name.trim() || isRowPending}
                                  className="flex items-center gap-1 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60"
                                >
                                  <Check size={11} />Save
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      <tr key={s.id} className="hover:bg-slate-50/50 group">
                        <td className="py-2 pr-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-slate-800">{s.name}</span>
                            {s.isPriorityFocus && <Star size={10} weight="fill" className="text-amber-400 shrink-0" />}
                          </div>
                        </td>
                        <td className="py-2 pr-3 text-xs text-slate-500">{s.title || '—'}</td>
                        <td className="py-2 pr-3 text-xs text-slate-600">{ENGAGEMENT_LABELS[s.engagementStatus]}</td>
                        <td className="py-2 pr-3 text-xs text-slate-500 leading-relaxed">{s.areasOfCollaboration.join(' · ') || '—'}</td>
                        <td className="py-2">
                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => startEditStakeholder(s)} className="p-1 text-slate-400 hover:text-violet-600 transition-colors" title="Edit"><Pencil size={15} /></button>
                            <button onClick={() => mutate(() => deleteStakeholder(s.id))} className="p-1 text-rose-400 hover:text-rose-600 transition-colors" title="Delete"><Trash size={15} /></button>
                          </div>
                        </td>
                      </tr>
                    )
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Add stakeholder form */}
          {showAddStakeholder && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">New Stakeholder</p>
              <div className="grid grid-cols-2 gap-2">
                <div className="grid grid-cols-3 gap-2">
                  <input value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Name *" className={smallInputCls} />
                  <input value={sTitle} onChange={(e) => setSTitle(e.target.value)} placeholder="Title" className={smallInputCls} />
                  <select value={sStatus} onChange={(e) => setSStatus(e.target.value as EngagementStatus)} className={smallInputCls}>
                    {ENGAGEMENT_VALUES.map((v) => <option key={v} value={v}>{ENGAGEMENT_LABELS[v]}</option>)}
                  </select>
                </div>
                <input value={sAreas} onChange={(e) => setSAreas(e.target.value)} placeholder="Areas (comma-separated)" className={smallInputCls} />
              </div>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                  <input type="checkbox" checked={sPriority} onChange={(e) => setSPriority(e.target.checked)} className="rounded" />
                  <Star size={10} weight="fill" className="text-amber-400" />
                  Priority Focus
                </label>
                <div className="flex items-center gap-2">
                  <button onClick={() => setShowAddStakeholder(false)} className="text-xs text-slate-400 hover:text-slate-600 transition-colors">Cancel</button>
                  <button
                    onClick={handleAddStakeholder}
                    disabled={!sName.trim() || isRowPending}
                    className="flex items-center gap-1 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60"
                  >
                    <Plus size={11} />Add
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  )
}
