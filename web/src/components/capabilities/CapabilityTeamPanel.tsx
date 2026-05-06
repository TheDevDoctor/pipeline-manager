'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Users, Plus, X, Trash, Lock, PencilSimple } from '@phosphor-icons/react'
import { RoleBadge } from './RoleBadge'
import { CompetencyBadge } from './CompetencyBadge'
import { DomainBadge } from './DomainBadge'
import { MARKET_META, GCC_MARKETS, SOUTH_ASIA_MARKETS } from '@/lib/constants/pipeline'
import { CAPABILITY_ROLES, CAPABILITY_ROLE_ORDER, COMPETENCY_LEVELS, COMPETENCY_LEVEL_ORDER, CAPABILITY_DOMAINS } from '@/lib/constants/capabilities'
import { addTeamMemberCapability, removeTeamMemberCapability, updateTeamMemberCapabilityLevel } from '@/app/actions/team'
import { cn } from '@/lib/utils/cn'
import type { TeamMemberCapabilityDetail, SubCapability, CapabilityRole, CapabilityDomain, CompetencyLevel } from '@/lib/types/capabilities'
import type { GeographicMarket } from '@/lib/types/pipeline'

const ALL_MARKETS: GeographicMarket[] = [...GCC_MARKETS, ...SOUTH_ASIA_MARKETS]

const COMPETENCY_RANK: Record<string, number> = {
  expert: 4, advanced: 3, proficient: 2, emerging: 1,
}

interface Props {
  teamMappings:     TeamMemberCapabilityDetail[]
  capabilitySlug:   string
  allTeamMembers:   { id: string; name: string }[]
  subCapabilities:  Pick<SubCapability, 'id' | 'name' | 'domain'>[]
  hideSubCapHeader?: boolean
}

const inputCls =
  'text-xs border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 transition-colors'

// ── Per-sub-capability add form ────────────────────────────────────────────────

interface SubCapFormProps {
  subCap:        Pick<SubCapability, 'id' | 'name' | 'domain'>
  allTeamMembers: { id: string; name: string }[]
  usedPairs:     Set<string>
  capabilitySlug: string
  onDone:        () => void
}

function SubCapAddForm({ subCap, allTeamMembers, usedPairs, capabilitySlug, onDone }: SubCapFormProps) {
  const [memberId, setMemberId]       = useState(allTeamMembers[0]?.id ?? '')
  const [role, setRole]               = useState<CapabilityRole>('practitioner')
  const [markets, setMarkets]         = useState<GeographicMarket[]>([])
  const [competencyLevel, setCompetency] = useState<CompetencyLevel | ''>('')
  const [notes, setNotes]             = useState('')
  const [formError, setFormError]     = useState<string | null>(null)
  const [isPending, startTransition]  = useTransition()

  function toggleMarket(m: GeographicMarket) {
    setMarkets((prev) => prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m])
  }

  function handleAdd() {
    const tid = memberId || allTeamMembers[0]?.id
    if (!tid) return
    if (usedPairs.has(`${tid}::${subCap.id}`)) {
      setFormError('This person is already mapped to this sub-capability.')
      return
    }
    setFormError(null)
    startTransition(async () => {
      const result = await addTeamMemberCapability(tid, {
        subCapabilityId: subCap.id,
        role,
        market:          role === 'champion' ? (markets.length > 0 ? markets : null) : null,
        competencyLevel: competencyLevel || null,
        notes:           notes.trim(),
      }, { capabilitySlug })
      if (result.error) {
        setFormError(result.error)
      } else {
        onDone()
      }
    })
  }

  return (
    <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-700">Add team member to {subCap.name}</p>
        <button onClick={onDone} className="p-0.5 text-slate-400 hover:text-slate-700">
          <X size={13} />
        </button>
      </div>

      {allTeamMembers.length === 0 ? (
        <p className="text-xs text-slate-400">No team members found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Team member</label>
            <select className={cn(inputCls, 'w-full')} value={memberId} onChange={(e) => setMemberId(e.target.value)}>
              {allTeamMembers.map((tm) => <option key={tm.id} value={tm.id}>{tm.name}</option>)}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Role</label>
            <select
              className={cn(inputCls, 'w-full')}
              value={role}
              onChange={(e) => { setRole(e.target.value as CapabilityRole); setMarkets([]) }}
            >
              {CAPABILITY_ROLE_ORDER.map((r) => <option key={r} value={r}>{CAPABILITY_ROLES[r].label}</option>)}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wide flex items-center gap-1">
              <Lock size={9} />Competency
            </label>
            <select className={cn(inputCls, 'w-full')} value={competencyLevel} onChange={(e) => setCompetency(e.target.value as CompetencyLevel | '')}>
              <option value="">— Not set —</option>
              {COMPETENCY_LEVEL_ORDER.map((l) => <option key={l} value={l}>{COMPETENCY_LEVELS[l].label}</option>)}
            </select>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Notes</label>
            <input className={cn(inputCls, 'w-full')} placeholder="Optional context" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          {role === 'champion' && (
            <div className="sm:col-span-2 lg:col-span-4 space-y-1.5">
              <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Markets covered</label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_MARKETS.map((m) => {
                  const selected = markets.includes(m)
                  return (
                    <button key={m} type="button" onClick={() => toggleMarket(m)} className={cn('px-2.5 py-1 rounded-full text-[10px] font-medium border transition-colors', selected ? 'bg-violet-100 text-violet-700 border-violet-300' : 'bg-white text-slate-500 border-slate-200 hover:border-violet-300 hover:text-violet-600')}>
                      {MARKET_META[m].code}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {formError && <p className="text-[10px] text-rose-600 leading-snug">{formError}</p>}

      {allTeamMembers.length > 0 && (
        <div className="flex justify-end">
          <button onClick={handleAdd} disabled={isPending} className="px-4 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 disabled:opacity-50 transition-colors">
            {isPending ? 'Saving…' : 'Add to team'}
          </button>
        </div>
      )}
    </div>
  )
}

// ── Main panel ─────────────────────────────────────────────────────────────────

export function CapabilityTeamPanel({ teamMappings, capabilitySlug, allTeamMembers, subCapabilities, hideSubCapHeader = false }: Props) {
  const [openFormForSubCap, setOpenFormForSubCap] = useState<string | null>(null)
  const [editingLevelId, setEditingLevelId]       = useState<string | null>(null)
  const [isPending, startTransition]              = useTransition()

  const opts = { capabilitySlug }

  const usedPairs = new Set(teamMappings.map((m) => `${m.teamMemberId}::${m.subCapabilityId}`))

  function handleDelete(id: string, teamMemberId: string) {
    startTransition(async () => {
      await removeTeamMemberCapability(id, teamMemberId, opts)
    })
  }

  function handleUpdateLevel(id: string, level: CompetencyLevel | null, teamMemberId: string) {
    startTransition(async () => {
      await updateTeamMemberCapabilityLevel(id, level, teamMemberId, opts)
      setEditingLevelId(null)
    })
  }

  // Group mappings by sub-capability ID
  const bySubCap = new Map<string, TeamMemberCapabilityDetail[]>()
  for (const m of teamMappings) {
    const list = bySubCap.get(m.subCapabilityId) ?? []
    list.push(m)
    bySubCap.set(m.subCapabilityId, list)
  }

  const totalMembers = new Set(teamMappings.map((m) => m.teamMemberId)).size

  function CompetencyCell({ mapping }: { mapping: TeamMemberCapabilityDetail }) {
    return (
      <div className="flex items-center gap-1">
        {editingLevelId === mapping.id ? (
          <select
            className={cn(inputCls, 'text-[10px] py-0.5 px-1.5')}
            defaultValue={mapping.competencyLevel ?? ''}
            onChange={(e) => handleUpdateLevel(mapping.id, (e.target.value as CompetencyLevel) || null, mapping.teamMemberId)}
            onBlur={() => setEditingLevelId(null)}
            autoFocus
            disabled={isPending}
          >
            <option value="">— Not set —</option>
            {COMPETENCY_LEVEL_ORDER.map((l) => <option key={l} value={l}>{COMPETENCY_LEVELS[l].label}</option>)}
          </select>
        ) : (
          <button
            onClick={() => setEditingLevelId(mapping.id)}
            className="flex items-center gap-1 group/lvl"
            title="Edit competency level"
          >
            <CompetencyBadge level={mapping.competencyLevel} showTooltip />
            <PencilSimple size={10} className="text-slate-300 opacity-0 group-hover/lvl:opacity-100 transition-opacity" />
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-6 pt-5 pb-4 border-b border-slate-100">
        <span className="text-violet-400"><Users size={15} weight="bold" /></span>
        <p className="text-sm font-semibold text-slate-800">Team</p>
        {totalMembers > 0 && (
          <span className="ml-1 text-xs text-slate-400">
            {totalMembers} member{totalMembers !== 1 ? 's' : ''}
          </span>
        )}
        {hideSubCapHeader && subCapabilities.length === 1 && openFormForSubCap !== subCapabilities[0].id && (
          <button
            onClick={() => setOpenFormForSubCap(subCapabilities[0].id)}
            className="ml-auto flex items-center gap-1 text-xs text-slate-400 hover:text-violet-600 transition-colors"
          >
            <Plus size={12} weight="bold" />
            Add
          </button>
        )}
      </div>

      {/* Sub-capability sections */}
      <div className="divide-y divide-slate-100">
        {subCapabilities.map((subCap) => {
          const mappings  = bySubCap.get(subCap.id) ?? []
          const champions = mappings.filter((m) => m.role === 'champion').sort((a, b) => {
            const ra = a.competencyLevel ? (COMPETENCY_RANK[a.competencyLevel] ?? 0) : 0
            const rb = b.competencyLevel ? (COMPETENCY_RANK[b.competencyLevel] ?? 0) : 0
            return rb - ra
          })
          const practitioners = mappings.filter((m) => m.role === 'practitioner').sort((a, b) => {
            const ra = a.competencyLevel ? (COMPETENCY_RANK[a.competencyLevel] ?? 0) : 0
            const rb = b.competencyLevel ? (COMPETENCY_RANK[b.competencyLevel] ?? 0) : 0
            return rb - ra
          })
          const isEmpty = mappings.length === 0

          // Column layout for champions: Name | Markets | Competency | Actions
          const champCols = 'grid grid-cols-[1fr_120px_110px_28px] gap-4 items-start'
          const practCols = 'grid grid-cols-[1fr_110px_28px] gap-4 items-start'

          return (
            <div key={subCap.id} className="px-6 py-4">
              {/* Sub-cap header — suppressed on single-sub-cap detail pages */}
              {!hideSubCapHeader && (
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-700">{subCap.name}</p>
                    <DomainBadge domain={subCap.domain as CapabilityDomain} />
                  </div>
                  {openFormForSubCap !== subCap.id && (
                    <button
                      onClick={() => setOpenFormForSubCap(subCap.id)}
                      className="flex items-center gap-1 text-xs text-slate-400 hover:text-violet-600 transition-colors"
                    >
                      <Plus size={12} weight="bold" />
                      Add
                    </button>
                  )}
                </div>
              )}

              {/* Champions */}
              {champions.length > 0 && (
                <div className="mb-3">
                  <div className="flex items-center gap-1.5 mb-2">
                    <RoleBadge role="champion" />
                    <span className="text-[10px] text-slate-400">{champions.length}</span>
                  </div>
                  {/* Headers */}
                  <div className={cn(champCols, 'px-2 pb-1.5 border-b border-slate-100')}>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Name</span>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Markets</span>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Competency</span>
                    <span />
                  </div>
                  <div className="divide-y divide-slate-50">
                    {champions.map((m) => (
                      <div key={m.id} className={cn(champCols, 'group px-2 py-2.5 rounded-lg hover:bg-violet-50/40 transition-colors')}>
                        <Link href={`/team/${m.teamMemberId}`} className="text-sm font-medium text-slate-800 hover:text-violet-600 transition-colors">
                          {m.memberName}
                        </Link>
                        <div className="flex flex-wrap gap-1">
                          {(m.market ?? []).length > 0 ? (m.market ?? []).map((mk) => (
                            <span key={mk} className="text-[10px] bg-violet-50 text-violet-600 border border-violet-100 px-1.5 py-0.5 rounded-full font-medium">
                              {MARKET_META[mk]?.code ?? mk}
                            </span>
                          )) : <span className="text-[10px] text-slate-300">—</span>}
                        </div>
                        <CompetencyCell mapping={m} />
                        <button
                          onClick={() => handleDelete(m.id, m.teamMemberId)}
                          disabled={isPending}
                          className="p-1 rounded text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors opacity-0 group-hover:opacity-100"
                          aria-label="Remove"
                        >
                          <Trash size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Practitioners */}
              {practitioners.length > 0 && (
                <div className={champions.length > 0 ? 'mt-2' : ''}>
                  <div className="flex items-center gap-1.5 mb-2">
                    <RoleBadge role="practitioner" />
                    <span className="text-[10px] text-slate-400">{practitioners.length}</span>
                  </div>
                  {/* Headers */}
                  <div className={cn(practCols, 'px-2 pb-1.5 border-b border-slate-100')}>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Name</span>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Competency</span>
                    <span />
                  </div>
                  <div className="divide-y divide-slate-50">
                    {practitioners.map((m) => (
                      <div key={m.id} className={cn(practCols, 'group px-2 py-2.5 rounded-lg hover:bg-slate-50/60 transition-colors')}>
                        <Link href={`/team/${m.teamMemberId}`} className="text-sm font-medium text-slate-800 hover:text-violet-600 transition-colors">
                          {m.memberName}
                        </Link>
                        <CompetencyCell mapping={m} />
                        <button
                          onClick={() => handleDelete(m.id, m.teamMemberId)}
                          disabled={isPending}
                          className="p-1 rounded text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors opacity-0 group-hover:opacity-100"
                          aria-label="Remove"
                        >
                          <Trash size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Empty state */}
              {isEmpty && openFormForSubCap !== subCap.id && (
                <p className="text-xs text-slate-400 italic">No team members assigned yet.</p>
              )}

              {/* Inline add form */}
              {openFormForSubCap === subCap.id && (
                <SubCapAddForm
                  subCap={subCap}
                  allTeamMembers={allTeamMembers}
                  usedPairs={usedPairs}
                  capabilitySlug={capabilitySlug}
                  onDone={() => setOpenFormForSubCap(null)}
                />
              )}
            </div>
          )
        })}
      </div>

      {subCapabilities.length === 0 && (
        <div className="px-6 py-10 flex flex-col items-center text-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center">
            <Users size={20} weight="duotone" className="text-violet-400" />
          </div>
          <p className="text-sm font-medium text-slate-600">No sub-capabilities defined</p>
        </div>
      )}
    </div>
  )
}
