'use client'

import Link from 'next/link'
import { ArrowLeft, FunnelSimple, Star, Users, CurrencyDollar, MapPin } from '@phosphor-icons/react'
import { DomainBadge } from '@/components/capabilities/DomainBadge'
import { CapabilityTeamPanel } from '@/components/capabilities/CapabilityTeamPanel'
import { CapabilityPipelineTable } from '@/components/capabilities/CapabilityPipelineTable'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { MARKET_META } from '@/lib/constants/pipeline'
import { formatCurrencyOrDash } from '@/lib/utils/formatting'
import type { SubCapabilityDetail } from '@/lib/types/capabilities'

interface Props {
  subCap: SubCapabilityDetail
}

export function SubCapabilityDetailClient({ subCap }: Props) {
  return (
    <div className="space-y-6">
      {/* Breadcrumb + header */}
      <div className="flex items-start gap-3">
        <Link
          href={`/capabilities/${subCap.capabilitySlug}`}
          className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white border border-slate-200/60 transition-colors"
        >
          <ArrowLeft size={16} />
        </Link>
        <div className="flex-1 min-w-0">
          {/* Breadcrumb */}
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
            <Link href="/capabilities" className="hover:text-slate-600 transition-colors">Capabilities</Link>
            <span>›</span>
            <Link href={`/capabilities/${subCap.capabilitySlug}`} className="hover:text-slate-600 transition-colors">
              {subCap.capabilityName}
            </Link>
            <span>›</span>
            <span className="text-slate-600">{subCap.name}</span>
          </div>
          {/* Title */}
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{subCap.name}</h1>
            <DomainBadge domain={subCap.domain} full />
          </div>
          {subCap.description && (
            <p className="text-sm text-slate-500 max-w-2xl leading-relaxed mt-0.5">{subCap.description}</p>
          )}
        </div>
      </div>

      {/* Summary stats row */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
          <div className="flex items-center gap-2 px-5 pt-4 pb-3 border-b border-slate-100">
            <span className="text-violet-400"><FunnelSimple size={15} weight="bold" /></span>
            <p className="text-xs font-semibold text-slate-500">Active Opportunities</p>
          </div>
          <p className="px-5 pt-3 pb-4 text-3xl font-bold text-slate-900 tabular-nums tracking-tight">{subCap.activePipelineCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
          <div className="flex items-center gap-2 px-5 pt-4 pb-3 border-b border-slate-100">
            <span className="text-violet-400"><CurrencyDollar size={15} weight="bold" /></span>
            <p className="text-xs font-semibold text-slate-500">Won Revenue</p>
          </div>
          <p className="px-5 pt-3 pb-4 text-3xl font-bold text-emerald-600 tabular-nums tracking-tight">
            {formatCurrencyOrDash(subCap.revenueUSD)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
          <div className="flex items-center gap-2 px-5 pt-4 pb-3 border-b border-slate-100">
            <span className="text-violet-400"><Star size={15} weight="bold" /></span>
            <p className="text-xs font-semibold text-slate-500">Champions</p>
          </div>
          <p className="px-5 pt-3 pb-4 text-3xl font-bold text-slate-900 tabular-nums tracking-tight">
            {subCap.teamMappings.filter((m) => m.role === 'champion').length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
          <div className="flex items-center gap-2 px-5 pt-4 pb-3 border-b border-slate-100">
            <span className="text-violet-400"><Users size={15} weight="bold" /></span>
            <p className="text-xs font-semibold text-slate-500">Practitioners</p>
          </div>
          <p className="px-5 pt-3 pb-4 text-3xl font-bold text-slate-900 tabular-nums tracking-tight">
            {subCap.teamMappings.filter((m) => m.role === 'practitioner').length}
          </p>
        </div>
      </div>

      {/* Team panel — scoped to this single sub-cap */}
      <CapabilityTeamPanel
        teamMappings={subCap.teamMappings}
        capabilitySlug={subCap.capabilitySlug}
        allTeamMembers={subCap.allTeamMembers}
        subCapabilities={[{ id: subCap.id, name: subCap.name, domain: subCap.domain }]}
        hideSubCapHeader
      />

      {/* Market coverage (shown only if any champions have market coverage) */}
      {subCap.marketCoverage.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
          <div className="flex items-center gap-2 px-5 pt-5 pb-4 border-b border-slate-100">
            <span className="text-violet-400"><MapPin size={15} weight="bold" /></span>
            <p className="text-sm font-semibold text-slate-800">Market Coverage</p>
            <span className="ml-auto text-xs text-slate-400">{subCap.marketCoverage.length} market{subCap.marketCoverage.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="px-5 py-4">
            <div className="flex flex-wrap gap-2">
              {subCap.marketCoverage.map(({ market, count }) => {
                const meta = MARKET_META[market as keyof typeof MARKET_META]
                return (
                  <div
                    key={market}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200"
                  >
                    {meta?.iso && <FlagIcon iso={meta.iso} />}
                    <span className="text-xs font-medium text-slate-700">{meta?.code ?? market}</span>
                    <span className="text-xs text-slate-400">{count} champion{count !== 1 ? 's' : ''}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tagged pipeline opportunities */}
      <CapabilityPipelineTable taggedProjects={subCap.taggedProjects} hideOffering />
    </div>
  )
}
