'use client'

import Link from 'next/link'
import { ArrowLeft, PencilSimple } from '@phosphor-icons/react'
import { MaturityBadge } from '@/components/capabilities/MaturityBadge'
import { DomainBadge } from '@/components/capabilities/DomainBadge'
import { SubCapabilityList } from '@/components/capabilities/SubCapabilityList'
import { CapabilityPerformancePanel } from '@/components/capabilities/CapabilityPerformancePanel'
import { CapabilityAssetsPanel } from '@/components/capabilities/CapabilityAssetsPanel'
import { CapabilityPipelineTable } from '@/components/capabilities/CapabilityPipelineTable'
import { MarketCoverageMatrix } from '@/components/capabilities/MarketCoverageMatrix'
import type { CapabilityDetail } from '@/lib/types/capabilities'

interface Props {
  capability: CapabilityDetail
}

export function CapabilityDetailClient({ capability }: Props) {
  return (
    <div className="space-y-6">
      {/* Back + Header */}
      <div className="flex items-start gap-3">
        <Link
          href="/capabilities"
          className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white border border-slate-200/60 transition-colors"
        >
          <ArrowLeft size={16} />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{capability.name}</h1>
            <DomainBadge domain={capability.domainApplicability} full />
            <MaturityBadge maturity={capability.maturity} />
          </div>
          {capability.description && (
            <p className="text-sm text-slate-500 max-w-2xl leading-relaxed mt-0.5">{capability.description}</p>
          )}
        </div>
        <Link
          href={`/capabilities/${capability.slug}/edit`}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors shrink-0"
        >
          <PencilSimple size={14} />
          Edit
        </Link>
      </div>

      {/* Row 1: Sub-capabilities (2/3) + Performance (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <SubCapabilityList
            capabilitySlug={capability.slug}
            subCapabilities={capability.subCapabilities}
            taggedProjects={capability.taggedProjects}
          />
        </div>
        <div className="lg:col-span-1">
          <CapabilityPerformancePanel capability={capability} />
        </div>
      </div>

      {/* Row 2: Assets */}
      <CapabilityAssetsPanel assets={capability.assets} />

      {/* Row 4: Market coverage matrix (hidden when no data) */}
      <MarketCoverageMatrix
        subCapabilities={capability.subCapabilities}
        taggedProjects={capability.taggedProjects}
      />

      {/* Row 5: Tagged pipeline */}
      <CapabilityPipelineTable taggedProjects={capability.taggedProjects} />
    </div>
  )
}
