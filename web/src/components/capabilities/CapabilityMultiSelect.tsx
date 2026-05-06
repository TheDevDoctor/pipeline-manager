'use client'

import { useState } from 'react'
import { X, Star, StarHalf } from '@phosphor-icons/react'
import type { SubCapabilityGrouped, CapabilityTagEntry, CapabilityDomain } from '@/lib/types/capabilities'

interface Props {
  grouped:   SubCapabilityGrouped[]
  selected:  CapabilityTagEntry[]
  onChange:  (entries: CapabilityTagEntry[]) => void
}

/** Returns a disambiguated display name when the same capability name appears in both HC and LS. */
function displayCapabilityName(name: string, domain: CapabilityDomain, duplicateNames: Set<string>): string {
  if (duplicateNames.has(name)) {
    return `${name} (${domain === 'healthcare' ? 'HC' : 'LS'})`
  }
  return name
}

export function CapabilityMultiSelect({ grouped, selected, onChange }: Props) {
  const [open, setOpen] = useState(false)

  if (grouped.length === 0) return null

  // Build a lookup map of subCapabilityId → name for display
  const nameMap = new Map<string, { subName: string; capName: string }>()
  for (const g of grouped) {
    for (const s of g.subs) {
      nameMap.set(s.id, { subName: s.name, capName: g.capability.name })
    }
  }

  // Detect capability names that appear in both HC and LS (split pairs)
  const nameCounts = new Map<string, number>()
  for (const g of grouped) {
    nameCounts.set(g.capability.name, (nameCounts.get(g.capability.name) ?? 0) + 1)
  }
  const duplicateNames = new Set([...nameCounts.entries()].filter(([, c]) => c > 1).map(([n]) => n))

  const hcGroups = grouped.filter((g) => g.capability.domainApplicability === 'healthcare')
  const lsGroups = grouped.filter((g) => g.capability.domainApplicability === 'life_sciences')

  const selectedIds = new Set(selected.map((e) => e.subCapabilityId))
  const primaryId = selected.find((e) => e.isPrimary)?.subCapabilityId ?? null

  function toggle(subCapabilityId: string) {
    if (selectedIds.has(subCapabilityId)) {
      const next = selected.filter((e) => e.subCapabilityId !== subCapabilityId)
      onChange(next)
    } else {
      onChange([...selected, { subCapabilityId, isPrimary: false }])
    }
    setOpen(false)
  }

  function setPrimary(subCapabilityId: string) {
    onChange(selected.map((e) => ({ ...e, isPrimary: e.subCapabilityId === subCapabilityId })))
  }

  function clearPrimary(subCapabilityId: string) {
    onChange(selected.map((e) =>
      e.subCapabilityId === subCapabilityId ? { ...e, isPrimary: false } : e
    ))
  }

  function remove(subCapabilityId: string) {
    onChange(selected.filter((e) => e.subCapabilityId !== subCapabilityId))
  }

  function renderGroups(groups: SubCapabilityGrouped[]) {
    return groups.map((g) => (
      <div key={g.capability.id}>
        <p className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 border-b border-slate-100">
          {displayCapabilityName(g.capability.name, g.capability.domainApplicability, duplicateNames)}
        </p>
        {g.subs.map((sub) => {
          const isSelected = selectedIds.has(sub.id)
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => toggle(sub.id)}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition-colors hover:bg-slate-50 ${
                isSelected ? 'text-violet-600 font-medium' : 'text-slate-700'
              }`}
            >
              <span>{sub.name}</span>
              {isSelected && <span className="text-[10px] text-violet-400">✓</span>}
            </button>
          )
        })}
      </div>
    ))
  }

  return (
    <div className="space-y-2">
      {/* Selected chips */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((entry) => {
            const names = nameMap.get(entry.subCapabilityId)
            if (!names) return null
            return (
              <div
                key={entry.subCapabilityId}
                className={`inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                  entry.isPrimary
                    ? 'bg-violet-50 text-violet-700 border-violet-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                <span>{names.subName}</span>
                <button
                  type="button"
                  title={entry.isPrimary ? 'Remove primary tag' : 'Set as primary'}
                  onClick={() => entry.isPrimary ? clearPrimary(entry.subCapabilityId) : setPrimary(entry.subCapabilityId)}
                  className="flex items-center p-0.5 hover:text-violet-600 transition-colors"
                >
                  {entry.isPrimary
                    ? <Star size={13} weight="fill" className="text-violet-600" />
                    : <StarHalf size={13} weight="regular" className="text-slate-400" />
                  }
                </button>
                <button
                  type="button"
                  onClick={() => remove(entry.subCapabilityId)}
                  className="flex items-center p-0.5 hover:text-red-500 transition-colors"
                >
                  <X size={13} weight="bold" />
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Dropdown trigger */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:border-violet-300 hover:text-violet-600 transition-colors"
        >
          + Add capability tag
        </button>

        {open && (
          <div className="absolute top-full left-0 mt-1 z-50 w-72 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden">
            <div className="max-h-72 overflow-y-auto">
              {hcGroups.length > 0 && (
                <>
                  <p className="px-3 py-1 text-[9px] font-bold text-emerald-600 uppercase tracking-widest bg-emerald-50 border-b border-emerald-100 sticky top-0">
                    Healthcare
                  </p>
                  {renderGroups(hcGroups)}
                </>
              )}
              {lsGroups.length > 0 && (
                <>
                  <p className="px-3 py-1 text-[9px] font-bold text-blue-600 uppercase tracking-widest bg-blue-50 border-b border-blue-100 sticky top-0">
                    Life Sciences
                  </p>
                  {renderGroups(lsGroups)}
                </>
              )}
            </div>
            <div className="px-3 py-2 bg-slate-50 border-t border-slate-100">
              <p className="text-[10px] text-slate-400">
                Click <Star size={8} className="inline" weight="fill" /> to mark as primary capability
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Click-outside overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setOpen(false)}
        />
      )}
    </div>
  )
}
