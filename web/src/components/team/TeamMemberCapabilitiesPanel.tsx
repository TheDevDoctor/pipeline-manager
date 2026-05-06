'use client'

import { useState, useTransition } from 'react'
import { Star, Trash, Plus, X, Lock, PencilSimple, LinkSimple } from '@phosphor-icons/react'
import { Card, CardHeader } from '@/components/ui/Card'
import { cn } from '@/lib/utils/cn'
import { RoleBadge } from '@/components/capabilities/RoleBadge'
import { CompetencyBadge } from '@/components/capabilities/CompetencyBadge'
import { CAPABILITY_ROLES, CAPABILITY_ROLE_ORDER, COMPETENCY_LEVELS, COMPETENCY_LEVEL_ORDER } from '@/lib/constants/capabilities'
import { GCC_MARKETS, SOUTH_ASIA_MARKETS, MARKET_META } from '@/lib/constants/pipeline'
import { addTeamMemberCapability, removeTeamMemberCapability, updateTeamMemberCapabilityLevel } from '@/app/actions/team'
import type { TeamMemberCapabilityDetail, SubCapabilityGrouped, CapabilityRole, CompetencyLevel } from '@/lib/types/capabilities'
import type { GeographicMarket } from '@/lib/types/pipeline'
import Link from 'next/link'

const ALL_MARKETS: GeographicMarket[] = [...GCC_MARKETS, ...SOUTH_ASIA_MARKETS]

interface Props {
  memberId: string
  capabilities: TeamMemberCapabilityDetail[]
  subCapabilitiesGrouped: SubCapabilityGrouped[]
}

const inputCls =
  'text-xs border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 transition-colors'

function CapabilityCard({
  cap,
  isPending,
  editingLevelId,
  onEditLevel,
  onUpdateLevel,
  onDelete,
}: {
  cap: TeamMemberCapabilityDetail
  isPending: boolean
  editingLevelId: string | null
  onEditLevel: (id: string) => void
  onUpdateLevel: (id: string, level: CompetencyLevel | null) => void
  onDelete: (id: string) => void
}) {
  return (
    <div className="group relative bg-white border border-slate-200/60 rounded-xl p-4 flex flex-col gap-3 shadow-[0_2px_12px_-2px_rgba(0,0,0,0.04)] hover:border-violet-200/80 hover:shadow-[0_4px_16px_-4px_rgba(109,40,217,0.08)] transition-all">
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <Link
            href={`/capabilities/${cap.capabilitySlug}`}
            className="text-sm font-semibold text-slate-800 hover:text-violet-600 transition-colors leading-tight flex items-center gap-1 group/link"
          >
            {cap.subCapabilityName}
            <LinkSimple size={11} className="text-slate-300 group-hover/link:text-violet-400 transition-colors shrink-0 mt-px" />
          </Link>
          <p className="text-xs text-slate-400 mt-0.5">{cap.capabilityName}</p>
        </div>
        <button
          onClick={() => onDelete(cap.id)}
          disabled={isPending}
          className="p-1 rounded text-slate-200 hover:text-rose-500 hover:bg-rose-50 transition-colors shrink-0 opacity-0 group-hover:opacity-100"
          aria-label="Remove capability"
        >
          <Trash size={13} />
        </button>
      </div>

      {/* Market tags */}
      {cap.market && cap.market.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {cap.market.map((m) => (
            <span key={m} className="text-[10px] bg-violet-50 text-violet-600 border border-violet-100 px-1.5 py-0.5 rounded-full font-medium">
              {MARKET_META[m]?.code ?? m}
            </span>
          ))}
        </div>
      )}

      {/* Signals row */}
      <div className="flex items-center gap-2 flex-wrap">
        {editingLevelId === cap.id ? (
          <select
            className={cn(inputCls, 'text-[10px] py-0.5 px-1.5')}
            defaultValue={cap.competencyLevel ?? ''}
            onChange={(e) => {
              onUpdateLevel(cap.id, (e.target.value as CompetencyLevel) || null)
            }}
            onBlur={() => onEditLevel('')}
            autoFocus
            disabled={isPending}
          >
            <option value="">— Not set —</option>
            {COMPETENCY_LEVEL_ORDER.map((l) => (
              <option key={l} value={l}>{COMPETENCY_LEVELS[l].label}</option>
            ))}
          </select>
        ) : (
          <button
            onClick={() => onEditLevel(cap.id)}
            className="flex items-center gap-1 group/lvl"
            title="Set competency level (practice lead)"
          >
            <CompetencyBadge level={cap.competencyLevel} showTooltip />
            <PencilSimple size={10} className="text-slate-300 group-hover/lvl:text-slate-500 transition-colors" />
          </button>
        )}
        <span className="text-[10px] text-slate-400">
          {cap.platformProjectCount} project{cap.platformProjectCount !== 1 ? 's' : ''} in platform
        </span>
      </div>

      {/* Notes */}
      {cap.notes && (
        <p className="text-xs text-slate-500 italic leading-snug border-t border-slate-100 pt-2.5">{cap.notes}</p>
      )}
    </div>
  )
}

export function TeamMemberCapabilitiesPanel({ memberId, capabilities, subCapabilitiesGrouped }: Props) {
  const [showForm, setShowForm] = useState(false)
  const [subCapId, setSubCapId] = useState('')
  const [role, setRole] = useState<CapabilityRole>('practitioner')
  const [markets, setMarkets] = useState<GeographicMarket[]>([])
  const [competencyLevel, setCompetencyLevel] = useState<CompetencyLevel | ''>('')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [editingLevelId, setEditingLevelId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const allSubCaps = subCapabilitiesGrouped.flatMap((g) =>
    g.subs.map((s) => ({ id: s.id, name: s.name, capName: g.capability.name }))
  )
  const usedSubCapIds = new Set(capabilities.map((c) => c.subCapabilityId))
  const availableSubCaps = allSubCaps.filter((s) => !usedSubCapIds.has(s.id))
  const defaultSubCapId = availableSubCaps[0]?.id ?? ''

  function resetForm() {
    setSubCapId('')
    setRole('practitioner')
    setMarkets([])
    setCompetencyLevel('')
    setNotes('')
    setFormError(null)
    setShowForm(false)
  }

  function toggleMarket(m: GeographicMarket) {
    setMarkets((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    )
  }

  function handleAdd() {
    const capId = subCapId || defaultSubCapId
    if (!capId) return
    setFormError(null)
    startTransition(async () => {
      const result = await addTeamMemberCapability(memberId, {
        subCapabilityId: capId,
        role,
        market: role === 'champion' ? (markets.length > 0 ? markets : null) : null,
        competencyLevel: competencyLevel || null,
        notes: notes.trim(),
      })
      if (result.error) {
        setFormError(result.error)
      } else {
        resetForm()
      }
    })
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      await removeTeamMemberCapability(id, memberId)
    })
  }

  function handleUpdateLevel(id: string, level: CompetencyLevel | null) {
    startTransition(async () => {
      await updateTeamMemberCapabilityLevel(id, level, memberId)
      setEditingLevelId(null)
    })
  }

  // Group by role for display
  const grouped = new Map<CapabilityRole, TeamMemberCapabilityDetail[]>()
  for (const cap of capabilities) {
    const list = grouped.get(cap.role) ?? []
    list.push(cap)
    grouped.set(cap.role, list)
  }

  return (
    <Card className="p-0 overflow-hidden">
      {/* Header */}
      <div className="px-6 pt-5 pb-4 flex items-center justify-between border-b border-slate-100">
        <CardHeader
          icon={<Star size={15} weight="bold" />}
          title="Skills & Capabilities"
          meta={
            capabilities.length > 0 ? (
              <span className="text-xs font-semibold text-slate-500">{capabilities.length}</span>
            ) : undefined
          }
        />
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-violet-600 transition-colors ml-auto"
          >
            <Plus size={13} weight="bold" />
            Add capability
          </button>
        )}
      </div>

      {/* Add capability form */}
      {showForm && (
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-700">Add capability</p>
            <button onClick={resetForm} className="p-0.5 text-slate-400 hover:text-slate-700">
              <X size={13} />
            </button>
          </div>

          {availableSubCaps.length === 0 ? (
            <p className="text-xs text-slate-400">All sub-capabilities already mapped.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Sub-capability */}
              <div className="space-y-1">
                <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Sub-capability</label>
                <select
                  className={cn(inputCls, 'w-full')}
                  value={subCapId || defaultSubCapId}
                  onChange={(e) => setSubCapId(e.target.value)}
                >
                  {subCapabilitiesGrouped.map((g) => {
                    const available = g.subs.filter((s) => !usedSubCapIds.has(s.id))
                    if (available.length === 0) return null
                    return (
                      <optgroup key={g.capability.id} label={g.capability.name}>
                        {available.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </optgroup>
                    )
                  })}
                </select>
              </div>

              {/* Role */}
              <div className="space-y-1">
                <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Role</label>
                <select
                  className={cn(inputCls, 'w-full')}
                  value={role}
                  onChange={(e) => {
                    setRole(e.target.value as CapabilityRole)
                    setMarkets([])
                  }}
                >
                  {CAPABILITY_ROLE_ORDER.map((r) => (
                    <option key={r} value={r}>{CAPABILITY_ROLES[r].label}</option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400">{CAPABILITY_ROLES[role].description}</p>
              </div>

              {/* Competency level */}
              <div className="space-y-1">
                <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wide flex items-center gap-1">
                  <Lock size={9} />
                  Competency level
                </label>
                <select
                  className={cn(inputCls, 'w-full')}
                  value={competencyLevel}
                  onChange={(e) => setCompetencyLevel(e.target.value as CompetencyLevel | '')}
                >
                  <option value="">— Not set —</option>
                  {COMPETENCY_LEVEL_ORDER.map((l) => (
                    <option key={l} value={l}>{COMPETENCY_LEVELS[l].label}</option>
                  ))}
                </select>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Notes</label>
                <input
                  className={cn(inputCls, 'w-full')}
                  placeholder="Optional"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {/* Markets (champion only) */}
              {role === 'champion' && (
                <div className="sm:col-span-2 lg:col-span-4 space-y-1.5">
                  <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Markets covered</label>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_MARKETS.map((m) => {
                      const selected = markets.includes(m)
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => toggleMarket(m)}
                          className={cn(
                            'px-2.5 py-1 rounded-full text-[10px] font-medium border transition-colors',
                            selected
                              ? 'bg-violet-100 text-violet-700 border-violet-300'
                              : 'bg-white text-slate-500 border-slate-200 hover:border-violet-300 hover:text-violet-600'
                          )}
                        >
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

          {availableSubCaps.length > 0 && (
            <div className="flex justify-end">
              <button
                onClick={handleAdd}
                disabled={isPending}
                className="px-4 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 disabled:opacity-50 transition-colors"
              >
                {isPending ? 'Saving…' : 'Add capability'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Grouped capability cards */}
      {capabilities.length > 0 && (
        <div className="divide-y divide-slate-100">
          {CAPABILITY_ROLE_ORDER.map((roleKey) => {
            const items = grouped.get(roleKey)
            if (!items?.length) return null
            return (
              <div key={roleKey} className="px-6 py-5">
                <div className="flex items-center gap-2 mb-4">
                  <RoleBadge role={roleKey} />
                  <span className="text-xs text-slate-400">{items.length} {items.length === 1 ? 'capability' : 'capabilities'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {items.map((cap) => (
                    <CapabilityCard
                      key={cap.id}
                      cap={cap}
                      isPending={isPending}
                      editingLevelId={editingLevelId}
                      onEditLevel={(id) => setEditingLevelId(id || null)}
                      onUpdateLevel={handleUpdateLevel}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Empty state */}
      {capabilities.length === 0 && !showForm && (
        <div className="px-6 py-10 flex flex-col items-center text-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center mb-1">
            <Star size={20} weight="duotone" className="text-violet-400" />
          </div>
          <p className="text-sm font-medium text-slate-600">No capabilities mapped yet</p>
          <p className="text-xs text-slate-400">Add the sub-capabilities this person champions or practises</p>
        </div>
      )}
    </Card>
  )
}
