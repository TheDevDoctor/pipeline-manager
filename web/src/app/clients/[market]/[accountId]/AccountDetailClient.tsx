'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Star, Pencil, Trash, Plus, Check, X } from '@phosphor-icons/react/dist/ssr'
import { cn } from '@/lib/utils/cn'
import { formatCurrency } from '@/lib/utils/formatting'
import { CATEGORY_CONFIG, TIER_BADGE_CONFIG, FORMATION_ROLE_LABELS } from '@/lib/constants/clients'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { CODE_TO_ISO, ACTIVE_STAGES } from '@/lib/constants/pipeline'
import {
  saveStakeholder, updateStakeholderEngagement, deleteStakeholder,
  saveAction, updateActionStatus, deleteAction,
} from '@/app/actions/clients'
import type { AccountDetail, EngagementStatus, ActionType, ActionStatus, Stakeholder, AccountTeamMember } from '@/lib/types/clients'
import type { Project } from '@/lib/types/pipeline'
import { StageCell, ProbCell, RevenueCell } from '@/components/pipeline/PipelineCells'

// ─── Shared styles ────────────────────────────────────────────────────────────

const inputCls =
  'text-xs border border-slate-200 rounded-md px-2 py-1.5 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 transition-colors'

// ─── Config Maps ──────────────────────────────────────────────────────────────

const ENGAGEMENT_CONFIG: Record<EngagementStatus, { label: string; badgeClass: string; ringClass: string }> = {
  not_engaged: { label: 'Not Engaged',  badgeClass: 'bg-slate-100 text-slate-500',    ringClass: 'ring-slate-300' },
  exploring:   { label: 'Exploring',    badgeClass: 'bg-amber-50 text-amber-700',     ringClass: 'ring-amber-400' },
  engaged:     { label: 'Engaged',      badgeClass: 'bg-blue-50 text-blue-700',       ringClass: 'ring-blue-400'  },
  invested:    { label: 'Invested',     badgeClass: 'bg-violet-50 text-violet-700',   ringClass: 'ring-violet-500'},
  sold:        { label: 'Sold Project', badgeClass: 'bg-emerald-50 text-emerald-700', ringClass: 'ring-emerald-500'},
}

const ENGAGEMENT_VALUES = Object.keys(ENGAGEMENT_CONFIG) as EngagementStatus[]

const ACTION_TYPE_CONFIG: Record<ActionType, { label: string; className: string }> = {
  commercial:   { label: 'Commercial',   className: 'bg-violet-50 text-violet-700'  },
  investment:   { label: 'Investment',   className: 'bg-emerald-50 text-emerald-700'},
  relationship: { label: 'Relationship', className: 'bg-blue-50 text-blue-700'      },
}

const ACTION_STATUS_CONFIG: Record<ActionStatus, { label: string; className: string }> = {
  pending:     { label: 'Pending',     className: 'bg-slate-100 text-slate-500'    },
  in_progress: { label: 'In Progress', className: 'bg-blue-50 text-blue-700'       },
  completed:   { label: 'Completed',   className: 'bg-emerald-50 text-emerald-700' },
}


// ─── Org Chart (read-only) ────────────────────────────────────────────────────

function OrgNode({ s }: { s: Stakeholder }) {
  const cfg = ENGAGEMENT_CONFIG[s.engagementStatus]
  return (
    <div className={cn('flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl bg-white border ring-2 border-transparent min-w-[140px] max-w-[180px] relative group', cfg.ringClass)}>
      {s.isPriorityFocus && <Star size={12} weight="fill" className="absolute top-1.5 right-1.5 text-amber-400" />}
      <span className="text-xs font-semibold text-slate-800 text-center leading-tight">{s.name}</span>
      <span className="text-[10px] text-slate-400 text-center leading-snug">{s.title}</span>
      <span className={cn('mt-0.5 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium', cfg.badgeClass)}>{cfg.label}</span>
      {s.areasOfCollaboration.length > 0 && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:flex flex-col gap-0.5 bg-slate-900 text-white text-[10px] px-2 py-1.5 rounded-lg shadow-lg z-10 w-max max-w-[180px] whitespace-normal pointer-events-none">
          {s.areasOfCollaboration.map((a, i) => <span key={i}>{a}</span>)}
        </div>
      )}
    </div>
  )
}

function StakeholderOrgChart({ stakeholders }: { stakeholders: Stakeholder[] }) {
  const root = stakeholders.find((s) => s.parentId === null)
  const children = stakeholders.filter((s) => s.parentId !== null)
  if (!root) return null
  return (
    <div className="flex flex-col items-center gap-6 py-2 overflow-x-auto">
      <OrgNode s={root} />
      <div className="w-px h-5 bg-slate-200" />
      <div className="flex flex-wrap justify-center gap-3 max-w-5xl">{children.map((s) => <OrgNode key={s.id} s={s} />)}</div>
      <div className="flex items-center gap-4 pt-2 border-t border-slate-100 w-full justify-center flex-wrap">
        {(Object.entries(ENGAGEMENT_CONFIG) as [EngagementStatus, typeof ENGAGEMENT_CONFIG[EngagementStatus]][]).map(([status, cfg]) => (
          <div key={status} className="flex items-center gap-1.5">
            <div className={cn('h-3 w-3 rounded-full ring-2 bg-white', cfg.ringClass)} />
            <span className="text-[11px] text-slate-500">{cfg.label}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <Star size={10} weight="fill" className="text-amber-400" />
          <span className="text-[11px] text-slate-500">Priority Focus</span>
        </div>
      </div>
    </div>
  )
}

// ─── Flying Formation Card (read-only) ───────────────────────────────────────

function FlyingFormationCard({ team }: { team: AccountTeamMember[] }) {
  const lead    = team.filter((m) => m.role === 'lead')
  const qb      = team.filter((m) => m.role === 'qb')
  const support = team.filter((m) => m.role === 'support')

  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] px-5 py-4">
      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-3">Flying Formation</p>
      {team.length === 0 ? (
        <p className="text-sm text-slate-400">No formation set.</p>
      ) : (
        <div className="flex items-center gap-3 flex-wrap">
          {lead.map((m) => (
            <div key={m.id} className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl bg-violet-50 border border-violet-200">
              <span className="text-[9px] font-bold text-violet-400 uppercase tracking-wider">Lead Partner</span>
              <span className="text-xs font-semibold text-violet-800">{m.personName}</span>
              {m.title && <span className="text-[10px] text-violet-400/80">{m.title}</span>}
            </div>
          ))}
          {qb.length > 0 && <>
            <ArrowRight size={14} className="text-slate-300 shrink-0" />
            {qb.map((m) => (
              <div key={m.id} className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl bg-blue-50 border border-blue-200">
                <span className="text-[9px] font-bold text-blue-400 uppercase tracking-wider">Quarterback</span>
                <span className="text-xs font-semibold text-blue-800">{m.personName}</span>
                {m.title && <span className="text-[10px] text-blue-400/80">{m.title}</span>}
              </div>
            ))}
          </>}
          {support.length > 0 && <>
            <ArrowRight size={14} className="text-slate-300 shrink-0" />
            <div className="flex items-center gap-1.5 flex-wrap">
              {support.map((m) => (
                <div key={m.id} className="flex flex-col items-center gap-0.5 px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Support</span>
                  <span className="text-xs font-semibold text-slate-700">{m.personName}</span>
                  {m.title && <span className="text-[10px] text-slate-400">{m.title}</span>}
                </div>
              ))}
            </div>
          </>}
        </div>
      )}
    </div>
  )
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  detail: AccountDetail
  projects: Project[]
  returnTo: string
}

type Tab = 'overview' | 'stakeholders' | 'action_plan' | 'pipeline'

// ─── Component ────────────────────────────────────────────────────────────────

export function AccountDetailClient({ detail, projects, returnTo }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [activeTab, setActiveTab] = useState<Tab>('overview')
  const [stakeholderView, setStakeholderView] = useState<'list' | 'chart'>('list')

  // Stakeholder add form state
  const [showAddStakeholder, setShowAddStakeholder] = useState(false)
  const [sName, setSName]       = useState('')
  const [sTitle, setSTitle]     = useState('')
  const [sStatus, setSStatus]   = useState<EngagementStatus>('not_engaged')
  const [sAreas, setSAreas]     = useState('')
  const [sPriority, setSPriority] = useState(false)

  // Action add form state
  const [showAddAction, setShowAddAction] = useState(false)
  const [aDesc, setADesc]   = useState('')
  const [aType, setAType]   = useState<ActionType>('commercial')
  const [aOwner, setAOwner] = useState('')
  const [aDate, setADate]   = useState('')

  const today      = new Date().toISOString().split('T')[0]
  const tierCfg    = TIER_BADGE_CONFIG[detail.tier]
  const categoryCfg = CATEGORY_CONFIG[detail.category]
  const editHref   = `/clients/${detail.market.code.toLowerCase()}/${detail.id}/edit`

  function mutate(fn: () => Promise<unknown>) {
    startTransition(async () => { await fn(); router.refresh() })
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

  function handleAddAction() {
    if (!aDesc.trim()) return
    mutate(async () => {
      await saveAction(null, { accountId: detail.id, description: aDesc.trim(), actionType: aType, owner: aOwner.trim(), targetDate: aDate || null })
      setADesc(''); setAType('commercial'); setAOwner(''); setADate('')
      setShowAddAction(false)
    })
  }

  const activePipelineCount = projects.filter((p) => ACTIVE_STAGES.includes(p.stage) && !p.archived).length

  // Header win rate
  const headerWon     = projects.filter((p) => p.stage === 'Project Won').length
  const headerLost    = projects.filter((p) => p.stage === 'Project Lost').length
  const headerDelayed = projects.filter((p) => p.stage === 'RfP Delayed/Cancelled').length
  const headerDecided = headerWon + headerLost + headerDelayed
  const headerWinRate = headerDecided > 0 ? Math.round((headerWon / headerDecided) * 100) : null

  const TABS: { id: Tab; label: string; count?: number }[] = [
    { id: 'overview',     label: 'Overview' },
    { id: 'stakeholders', label: 'Stakeholders', count: detail.stakeholders.length },
    { id: 'action_plan',  label: 'Action Plan',  count: detail.actions.length },
    { id: 'pipeline',     label: 'Pipeline',     count: activePipelineCount || undefined },
  ]

  return (
    <div className="space-y-6">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Link
          href={returnTo}
          className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white border border-slate-200/60 transition-colors"
        >
          <ArrowLeft size={16} />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-0.5">
            <Link href="/clients" className="hover:text-slate-600 transition-colors">Clients</Link>
            <span>/</span>
            <Link href={`/clients/${detail.market.code.toLowerCase()}`} className="hover:text-slate-600 transition-colors">
              <FlagIcon iso={CODE_TO_ISO[detail.market.code] ?? ''} /> {detail.market.code}
            </Link>
          </div>
          <h2 className="text-lg font-bold text-slate-900 truncate">{detail.name}</h2>
          <div className="flex items-center gap-2 flex-wrap mt-0.5">
            <span className={cn('inline-flex items-center px-2 py-0.5 rounded text-xs font-medium', categoryCfg.className)}>{categoryCfg.label}</span>
            <span className={cn('inline-flex items-center px-2 py-0.5 rounded text-xs font-medium', tierCfg.className)}>{tierCfg.label}</span>
            <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
              <FlagIcon iso={CODE_TO_ISO[detail.market.code] ?? ''} />
              <span>{detail.market.code}</span>
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {detail.revenuePotentialNearUsd != null && (
            <div className="flex flex-col items-end">
              <span className="text-lg font-bold text-slate-800 tabular-nums">{formatCurrency(detail.revenuePotentialNearUsd)}</span>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Near-term</span>
            </div>
          )}
          {detail.revenuePotential3yrUsd != null && (
            <div className="flex flex-col items-end pl-3 border-l border-slate-100">
              <span className="text-lg font-bold text-slate-800 tabular-nums">{formatCurrency(detail.revenuePotential3yrUsd)}</span>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">3-year</span>
            </div>
          )}
          {headerWinRate != null && (
            <div className="flex flex-col items-end pl-3 border-l border-slate-100">
              <span className={cn(
                'text-lg font-bold tabular-nums',
                headerWinRate >= 40 ? 'text-emerald-600' : headerWinRate >= 20 ? 'text-amber-500' : 'text-rose-500'
              )}>
                {headerWinRate}%
              </span>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Win Rate</span>
            </div>
          )}
          <Link href={editHref} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors">
            <Pencil size={14} />
            Edit account
          </Link>
        </div>
      </div>

      {/* ── Flying Formation ────────────────────────────────────────────── */}
      <FlyingFormationCard team={detail.team} />

      {/* ── Tabs ────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
        <div className="flex items-center gap-0 border-b border-slate-100 px-4">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
                activeTab === tab.id ? 'border-violet-600 text-violet-700' : 'border-transparent text-slate-500 hover:text-slate-700'
              )}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={cn('inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-semibold', activeTab === tab.id ? 'bg-violet-100 text-violet-700' : 'bg-slate-100 text-slate-500')}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="p-5">

          {/* ── Overview ── */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-100 p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Account Context</p>
                {detail.overview ? <p className="text-sm text-slate-700 leading-relaxed">{detail.overview}</p> : <p className="text-sm text-slate-400">No overview added yet.</p>}
                {detail.focusAreas.length > 0 && (
                  <div className="pt-2 border-t border-slate-50">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Areas of Focus</p>
                    <ul className="space-y-1.5">
                      {detail.focusAreas.map((area) => (
                        <li key={area.id} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-violet-400 shrink-0" />
                          <span className="text-sm text-slate-700">{area.areaText}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div className="rounded-xl border border-slate-100 p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Our Position</p>
                {detail.differentiation ? <p className="text-sm text-slate-700 leading-relaxed">{detail.differentiation}</p> : <p className="text-sm text-slate-400">No Our positioning added yet.</p>}
              </div>
              <div className="rounded-xl border border-slate-100 p-4 space-y-3 lg:col-span-2">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Competitive Landscape</p>
                {detail.competitiveNotes ? <p className="text-sm text-slate-700 leading-relaxed">{detail.competitiveNotes}</p> : <p className="text-sm text-slate-400">No competitive notes added yet.</p>}
              </div>
            </div>
          )}

          {/* ── Stakeholders ── */}
          {activeTab === 'stakeholders' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 bg-slate-50 rounded-lg p-1 w-fit">
                  {(['list', 'chart'] as const).map((v) => (
                    <button key={v} onClick={() => setStakeholderView(v)} className={cn('px-3 py-1.5 rounded-md text-xs font-medium transition-colors', stakeholderView === v ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700')}>
                      {v === 'list' ? 'List' : 'Org Chart'}
                    </button>
                  ))}
                </div>
                {stakeholderView === 'list' && (
                  <button onClick={() => setShowAddStakeholder((v) => !v)} className="flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-700 transition-colors">
                    <Plus size={12} />Add stakeholder
                  </button>
                )}
              </div>

              {stakeholderView === 'list' ? (
                <>
                  {detail.stakeholders.length === 0 && !showAddStakeholder && <p className="text-sm text-slate-400">No stakeholders added yet.</p>}
                  {detail.stakeholders.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-slate-100">
                            <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Name</th>
                            <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Title</th>
                            <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Engagement</th>
                            <th className="text-left py-2 pr-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Areas of Collaboration</th>
                            <th className="py-2 w-6" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {detail.stakeholders.map((s) => {
                            const cfg = ENGAGEMENT_CONFIG[s.engagementStatus]
                            return (
                              <tr key={s.id} className="hover:bg-slate-50/50 group">
                                <td className="py-2 pr-3">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-medium text-slate-800">{s.name}</span>
                                    {s.isPriorityFocus && <Star size={10} weight="fill" className="text-amber-400 shrink-0" />}
                                  </div>
                                </td>
                                <td className="py-2 pr-3 text-slate-500 text-xs">{s.title}</td>
                                <td className="py-2 pr-3">
                                  <select
                                    defaultValue={s.engagementStatus}
                                    onChange={(e) => mutate(() => updateStakeholderEngagement(s.id, e.target.value, s.isPriorityFocus))}
                                    className={cn(inputCls, 'w-auto')}
                                  >
                                    {ENGAGEMENT_VALUES.map((v) => <option key={v} value={v}>{ENGAGEMENT_CONFIG[v].label}</option>)}
                                  </select>
                                </td>
                                <td className="py-2 pr-3 text-xs text-slate-500">{s.areasOfCollaboration.join(' · ') || '—'}</td>
                                <td className="py-2">
                                  <button onClick={() => mutate(() => deleteStakeholder(s.id))} className="opacity-0 group-hover:opacity-100 text-rose-400 hover:text-rose-600 transition-all">
                                    <Trash size={13} />
                                  </button>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Add stakeholder form */}
                  {showAddStakeholder && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">New Stakeholder</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        <input value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Name *" className={cn(inputCls, 'col-span-2 md:col-span-1')} />
                        <input value={sTitle} onChange={(e) => setSTitle(e.target.value)} placeholder="Title" className={inputCls} />
                        <select value={sStatus} onChange={(e) => setSStatus(e.target.value as EngagementStatus)} className={inputCls}>
                          {ENGAGEMENT_VALUES.map((v) => <option key={v} value={v}>{ENGAGEMENT_CONFIG[v].label}</option>)}
                        </select>
                        <input value={sAreas} onChange={(e) => setSAreas(e.target.value)} placeholder="Areas (comma-separated)" className={inputCls} />
                      </div>
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                          <input type="checkbox" checked={sPriority} onChange={(e) => setSPriority(e.target.checked)} className="rounded" />
                          Priority Focus
                        </label>
                        <div className="flex items-center gap-2">
                          <button onClick={() => setShowAddStakeholder(false)} className="text-xs text-slate-400 hover:text-slate-600 transition-colors">Cancel</button>
                          <button onClick={handleAddStakeholder} disabled={!sName.trim() || isPending} className="flex items-center gap-1 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60">
                            <Plus size={11} />Add
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <StakeholderOrgChart stakeholders={detail.stakeholders} />
              )}
            </div>
          )}

          {/* ── Action Plan ── */}
          {activeTab === 'action_plan' && (
            <div className="space-y-5">
              <div className="flex justify-end">
                <button onClick={() => setShowAddAction((v) => !v)} className="flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-700 transition-colors">
                  <Plus size={12} />Add action
                </button>
              </div>

              {detail.actions.length === 0 && !showAddAction && <p className="text-sm text-slate-400">No actions added yet.</p>}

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
                        <th className="py-2 w-14" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {detail.actions.map((action) => {
                        const typeCfg   = ACTION_TYPE_CONFIG[action.actionType]
                        const statusCfg = ACTION_STATUS_CONFIG[action.status]
                        const isOverdue = action.targetDate && action.targetDate < today && action.status !== 'completed'
                        const isDone    = action.status === 'completed'
                        return (
                          <tr key={action.id} className={cn('group hover:bg-slate-50/50', isOverdue && 'bg-rose-50')}>
                            <td className={cn('py-2.5 pr-3 max-w-[280px] text-slate-700', isDone && 'line-through text-slate-400')}>{action.description}</td>
                            <td className="py-2.5 pr-3">
                              <span className={cn('inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium', typeCfg.className)}>{typeCfg.label}</span>
                            </td>
                            <td className="py-2.5 pr-3 text-xs text-slate-500">{action.owner || '—'}</td>
                            <td className="py-2.5 pr-3 text-xs tabular-nums text-slate-500">{action.targetDate ?? '—'}</td>
                            <td className="py-2.5 pr-3">
                              <span className={cn('inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium', statusCfg.className)}>{statusCfg.label}</span>
                            </td>
                            <td className="py-2.5">
                              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  title={isDone ? 'Mark pending' : 'Mark complete'}
                                  onClick={() => mutate(() => updateActionStatus(action.id, isDone ? 'pending' : 'completed'))}
                                  className={cn('transition-colors', isDone ? 'text-slate-400 hover:text-slate-600' : 'text-emerald-500 hover:text-emerald-700')}
                                >
                                  <Check size={13} />
                                </button>
                                <button onClick={() => mutate(() => deleteAction(action.id))} className="text-rose-400 hover:text-rose-600 transition-colors">
                                  <Trash size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Add action form */}
              {showAddAction && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">New Action</p>
                  <textarea value={aDesc} onChange={(e) => setADesc(e.target.value)} placeholder="Action description *" rows={2} className={cn(inputCls, 'w-full resize-none')} />
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    <select value={aType} onChange={(e) => setAType(e.target.value as ActionType)} className={inputCls}>
                      <option value="commercial">Commercial</option>
                      <option value="investment">Investment</option>
                      <option value="relationship">Relationship</option>
                    </select>
                    <input value={aOwner} onChange={(e) => setAOwner(e.target.value)} placeholder="Owner" className={inputCls} />
                    <input type="date" value={aDate} onChange={(e) => setADate(e.target.value)} className={inputCls} />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => setShowAddAction(false)} className="text-xs text-slate-400 hover:text-slate-600 transition-colors">Cancel</button>
                    <button onClick={handleAddAction} disabled={!aDesc.trim() || isPending} className="flex items-center gap-1 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60">
                      <Plus size={11} />Add
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-100 p-4">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Resources & Support Required</p>
                <p className="text-sm text-slate-400">No resources documented yet.</p>
              </div>
            </div>
          )}

          {/* ── Pipeline ── */}
          {activeTab === 'pipeline' && (() => {
            const activePipeline = projects.filter((p) => ACTIVE_STAGES.includes(p.stage) && !p.archived)
            const historical     = projects.filter((p) => !ACTIVE_STAGES.includes(p.stage) || p.archived)
            const won            = projects.filter((p) => p.stage === 'Project Won')
            const lost           = projects.filter((p) => p.stage === 'Project Lost')
            const delayed        = projects.filter((p) => p.stage === 'RfP Delayed/Cancelled')
            const decided        = won.length + lost.length + delayed.length
            const winRate        = decided > 0 ? Math.round((won.length / decided) * 100) : null
            const wonRevenue     = won.reduce((sum, p) => sum + p.practiceTotalUSD, 0)
            const returnTo       = `/clients/${detail.market.code.toLowerCase()}/${detail.id}`

            const ProjectRow = ({ p }: { p: Project }) => (
              <tr className="hover:bg-slate-50/60 transition-colors">
                <td className="px-4 py-4">
                  <Link href={p.stage === 'Project Won' ? `/projects/${p.id}?returnTo=${returnTo}` : `/pipeline/${p.id}?returnTo=${returnTo}`} className="font-medium text-slate-800 hover:text-violet-700 transition-colors text-sm">
                    {p.name}
                  </Link>
                </td>
                <td className="px-4 py-4"><StageCell stage={p.stage} /></td>
                <td className="px-4 py-4"><ProbCell category={p.probabilityCategory} pct={p.estimatedProbabilityPct} /></td>
                <td className="px-4 py-4"><RevenueCell fixed={p.practiceFixedUSD} variable={p.practiceVariableUSD} /></td>
              </tr>
            )

            return (
              <div className="space-y-4">
                {projects.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="text-sm text-slate-400 mb-3">No pipeline opportunities linked to this account.</p>
                    <Link href={`/pipeline/new?accountId=${detail.id}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors">
                      Add opportunity
                    </Link>
                  </div>
                ) : (
                  <>
                    {/* Win rate summary */}
                    {decided > 0 && (
                      <div className="flex items-stretch gap-3 p-4 bg-slate-50/60 rounded-xl border border-slate-100">
                        <div className="flex-1 flex flex-col items-center gap-0.5">
                          <span className="text-xl font-bold text-emerald-600 tabular-nums">{won.length}</span>
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Won</span>
                          {wonRevenue > 0 && <span className="text-[10px] text-emerald-500 font-medium">{formatCurrency(wonRevenue)}</span>}
                        </div>
                        <div className="w-px bg-slate-200" />
                        <div className="flex-1 flex flex-col items-center gap-0.5">
                          <span className="text-xl font-bold text-rose-500 tabular-nums">{lost.length}</span>
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Lost</span>
                        </div>
                        <div className="w-px bg-slate-200" />
                        <div className="flex-1 flex flex-col items-center gap-0.5">
                          <span className="text-xl font-bold text-orange-500 tabular-nums">{delayed.length}</span>
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Cancelled</span>
                        </div>
                        <div className="w-px bg-slate-200" />
                        <div className="flex-1 flex flex-col items-center gap-1">
                          <span className={cn('text-xl font-bold tabular-nums', winRate != null && winRate >= 40 ? 'text-emerald-600' : winRate != null && winRate >= 20 ? 'text-amber-500' : 'text-rose-500')}>
                            {winRate != null ? `${winRate}%` : '—'}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Win Rate</span>
                          <div className="w-full max-w-[60px] h-1 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={cn('h-full rounded-full transition-all duration-700', winRate != null && winRate >= 40 ? 'bg-emerald-500' : winRate != null && winRate >= 20 ? 'bg-amber-400' : 'bg-rose-400')}
                              style={{ width: `${winRate ?? 0}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Projects table */}
                    <div className="overflow-x-auto rounded-xl border border-slate-100">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-slate-100 bg-slate-50/50">
                            <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Project</th>
                            <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Stage</th>
                            <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Probability</th>
                            <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Practice Revenue</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {activePipeline.length > 0 && (
                            <>
                              {historical.length > 0 && (
                                <tr><td colSpan={4} className="px-4 py-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wide bg-slate-50/70">Active Pipeline</td></tr>
                              )}
                              {activePipeline.map((p) => <ProjectRow key={p.id} p={p} />)}
                            </>
                          )}
                          {historical.length > 0 && (
                            <>
                              <tr><td colSpan={4} className="px-4 py-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wide bg-slate-50/70 border-t border-slate-100">Historical</td></tr>
                              {historical.map((p) => <ProjectRow key={p.id} p={p} />)}
                            </>
                          )}
                        </tbody>
                      </table>
                      <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/40">
                        <span className="text-[11px] text-slate-400">{projects.length} {projects.length === 1 ? 'opportunity' : 'opportunities'} total</span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )
          })()}

        </div>
      </div>
    </div>
  )
}
