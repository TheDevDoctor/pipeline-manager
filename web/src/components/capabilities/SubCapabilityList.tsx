'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CaretDown, CaretRight, ArrowRight } from '@phosphor-icons/react'
import { DomainBadge } from './DomainBadge'
import type { SubCapabilityWithStats, TaggedProject } from '@/lib/types/capabilities'

interface Props {
  capabilitySlug:  string
  subCapabilities: SubCapabilityWithStats[]
  taggedProjects:  TaggedProject[]
}

export function SubCapabilityList({ capabilitySlug, subCapabilities, taggedProjects }: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) { next.delete(id) } else { next.add(id) }
      return next
    })

  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
      <div className="flex items-center gap-2 px-5 pt-5 pb-4 border-b border-slate-100">
        <p className="text-sm font-semibold text-slate-800">Offerings</p>
        <span className="ml-auto text-xs text-slate-400">{subCapabilities.length} sub-capabilities</span>
      </div>

      {subCapabilities.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <p className="text-sm text-slate-400">No sub-capabilities defined yet.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {subCapabilities.map((sub) => {
            const isOpen = expanded.has(sub.id)
            const relatedProjects = taggedProjects.filter((p) => p.subCapabilityId === sub.id)

            return (
              <div key={sub.id}>
                <div className="flex items-start gap-0 hover:bg-slate-50 transition-colors">
                  {/* Expand toggle button */}
                  <button
                    onClick={() => toggle(sub.id)}
                    className="flex items-center px-4 py-4 text-slate-400 hover:text-slate-600 shrink-0"
                  >
                    {isOpen ? <CaretDown size={12} weight="bold" /> : <CaretRight size={12} weight="bold" />}
                  </button>

                  {/* Sub-cap content area */}
                  <div className="flex-1 min-w-0 py-4 pr-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium text-slate-800">{sub.name}</p>
                      <DomainBadge domain={sub.domain} />
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">
                        {sub.projectCount} project{sub.projectCount !== 1 ? 's' : ''}
                      </span>
                      <span className="text-[10px] bg-violet-50 text-violet-600 px-1.5 py-0.5 rounded-full">
                        {sub.memberCount} member{sub.memberCount !== 1 ? 's' : ''}
                      </span>
                    </div>
                    {sub.description && (
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{sub.description}</p>
                    )}
                  </div>

                  {/* Link to sub-cap detail */}
                  <Link
                    href={`/capabilities/${capabilitySlug}/${sub.slug}`}
                    className="flex items-center justify-center w-10 h-14 text-slate-300 hover:text-violet-500 transition-colors shrink-0"
                    title={`Manage ${sub.name}`}
                  >
                    <ArrowRight size={13} weight="bold" />
                  </Link>
                </div>

                {isOpen && relatedProjects.length > 0 && (
                  <div className="bg-slate-50 border-t border-slate-100 divide-y divide-slate-200/70">
                    {relatedProjects.map((p) => (
                      <div key={`${p.projectId}-${p.subCapabilityId}`} className="flex items-center justify-between gap-4 px-5 py-3">
                        <div className="min-w-0">
                          <span className="text-xs font-medium text-slate-700 truncate block">{p.projectName}</span>
                          <span className="text-[10px] text-slate-400">{p.client}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] text-slate-500">{p.stage}</span>
                          {p.isPrimary ? (
                            <span className="text-[10px] bg-violet-100 text-violet-700 px-1.5 py-0.5 rounded-full font-medium">Primary</span>
                          ) : (
                            <span className="text-[10px] bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded-full font-medium">Secondary</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {isOpen && relatedProjects.length === 0 && (
                  <div className="bg-slate-50 border-t border-slate-100 px-5 py-3">
                    <p className="text-xs text-slate-400">No opportunities tagged with this offering yet.</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
