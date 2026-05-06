'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Star, BookOpen, Plus, X, Trash } from '@phosphor-icons/react'
import Link from 'next/link'
import { cn } from '@/lib/utils/cn'
import { CAPABILITY_MATURITY, CAPABILITY_DOMAINS, ASSET_TYPES } from '@/lib/constants/capabilities'
import { updateCapability, addSubCapability, updateSubCapability, addCapabilityAsset, removeCapabilityAsset } from '@/app/actions/capabilities'
import type { CapabilityDetail, AssetType, CapabilityDomain } from '@/lib/types/capabilities'

interface Props {
  capability: CapabilityDetail
}

const inputCls =
  'text-sm border border-slate-200 rounded-lg px-3 py-2 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 w-full transition-colors'

const ASSET_TYPE_KEYS = Object.keys(ASSET_TYPES) as AssetType[]

export function CapabilityEditClient({ capability }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  // ── Capability fields ──────────────────────────────────────────────────────
  const [description,         setDescription]         = useState(capability.description)
  const [maturity,            setMaturity]            = useState<'core' | 'incubating'>(capability.maturity)
  const [domainApplicability, setDomainApplicability] = useState<CapabilityDomain>(capability.domainApplicability)

  // ── Sub-capability add form ────────────────────────────────────────────────
  const [showSubCapForm,   setShowSubCapForm]   = useState(false)
  const [subCapName,       setSubCapName]       = useState('')
  const [subCapDesc,       setSubCapDesc]       = useState('')
  const [subCapDomain,     setSubCapDomain]     = useState<CapabilityDomain>(capability.domainApplicability)
  const [subCapMaturity,   setSubCapMaturity]   = useState<'core' | 'incubating'>('core')

  // ── Asset add form ─────────────────────────────────────────────────────────
  const [showAssetForm, setShowAssetForm] = useState(false)
  const [assetName, setAssetName] = useState('')
  const [assetType, setAssetType] = useState<AssetType>('methodology')
  const [assetDesc, setAssetDesc] = useState('')
  const [assetPath, setAssetPath] = useState('')

  function handleSaveCapability() {
    startTransition(async () => {
      await updateCapability(capability.id, {
        description:         description.trim(),
        maturity,
        domainApplicability,
      })
      router.push(`/capabilities/${capability.slug}`)
    })
  }

  function handleAddSubCap() {
    if (!subCapName.trim()) return
    startTransition(async () => {
      await addSubCapability(capability.id, {
        name:        subCapName.trim(),
        description: subCapDesc.trim(),
        sortOrder:   capability.subCapabilities.length,
        domain:      subCapDomain,
        maturity:    subCapMaturity,
      })
      setSubCapName('')
      setSubCapDesc('')
      setSubCapDomain(capability.domainApplicability)
      setSubCapMaturity('core')
      setShowSubCapForm(false)
    })
  }

  function handleAddAsset() {
    if (!assetName.trim() || !assetPath.trim()) return
    startTransition(async () => {
      await addCapabilityAsset(capability.id, {
        name:            assetName.trim(),
        type:            assetType,
        description:     assetDesc.trim(),
        filePath:        assetPath.trim(),
        subCapabilityId: null,
        uploadedById:    null,
      })
      setAssetName('')
      setAssetType('methodology')
      setAssetDesc('')
      setAssetPath('')
      setShowAssetForm(false)
    })
  }

  function handleDeleteAsset(id: string) {
    startTransition(async () => {
      await removeCapabilityAsset(id)
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href={`/capabilities/${capability.slug}`}
          className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white border border-slate-200/60 transition-colors"
        >
          <ArrowLeft size={16} />
        </Link>
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-slate-900">Edit Capability</h1>
          <p className="text-sm text-slate-500">{capability.name}</p>
        </div>
      </div>

      {/* Core details */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] p-5 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <span className="text-violet-400"><Star size={15} weight="bold" /></span>
          <p className="text-sm font-semibold text-slate-800">Capability Details</p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className={cn(inputCls, 'resize-y leading-relaxed')}
              placeholder="Describe what this capability area covers…"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Maturity</label>
            <div className="flex gap-3">
              {(['core', 'incubating'] as const).map((m) => {
                const meta = CAPABILITY_MATURITY[m]
                const isSelected = maturity === m
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMaturity(m)}
                    className={cn(
                      'px-4 py-2 rounded-lg border text-xs font-semibold transition-colors',
                      isSelected
                        ? `${meta.bgColor} ${meta.textColor} ${meta.borderColor}`
                        : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                    )}
                  >
                    {meta.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Domain Applicability</label>
            <div className="flex gap-3 flex-wrap">
              {(['healthcare', 'life_sciences'] as const).map((d) => {
                const cfg = CAPABILITY_DOMAINS[d]
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDomainApplicability(d)}
                    className={cn(
                      'px-4 py-2 rounded-lg border text-xs font-semibold transition-colors',
                      domainApplicability === d
                        ? `${cfg.bgColor} ${cfg.textColor} ${cfg.borderColor}`
                        : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                    )}
                  >
                    {cfg.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={handleSaveCapability}
            disabled={isPending}
            className="px-5 py-2 rounded-lg bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 disabled:opacity-60 transition-colors"
          >
            {isPending ? 'Saving…' : 'Save changes'}
          </button>
          <Link
            href={`/capabilities/${capability.slug}`}
            className="px-5 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            Cancel
          </Link>
        </div>
      </div>

      {/* Sub-capabilities */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
        <div className="flex items-center gap-2 px-5 pt-5 pb-4 border-b border-slate-100">
          <span className="text-violet-400"><Star size={15} weight="bold" /></span>
          <p className="text-sm font-semibold text-slate-800">Offerings / Sub-capabilities</p>
          <span className="ml-auto text-xs text-slate-400">{capability.subCapabilities.length}</span>
        </div>

        {capability.subCapabilities.length > 0 && (
          <div className="divide-y divide-slate-50">
            {capability.subCapabilities.map((sub) => (
              <SubCapabilityEditRow
                key={sub.id}
                id={sub.id}
                name={sub.name}
                description={sub.description}
                domain={sub.domain}
                maturity={sub.maturity}
                isPending={isPending}
              />
            ))}
          </div>
        )}

        {showSubCapForm ? (
          <div className="px-5 py-4 space-y-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-600">Add offering</p>
              <button onClick={() => setShowSubCapForm(false)} className="p-0.5 text-slate-400 hover:text-slate-700">
                <X size={13} />
              </button>
            </div>
            <input
              className={inputCls}
              placeholder="Offering name (e.g. Clinical Pathway Standardisation)"
              value={subCapName}
              onChange={(e) => setSubCapName(e.target.value)}
            />
            <input
              className={inputCls}
              placeholder="Description (optional)"
              value={subCapDesc}
              onChange={(e) => setSubCapDesc(e.target.value)}
            />
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs font-medium text-slate-600 mb-1">Domain</label>
                <select
                  className={inputCls}
                  value={subCapDomain}
                  onChange={(e) => setSubCapDomain(e.target.value as CapabilityDomain)}
                >
                  <option value="healthcare">Healthcare</option>
                  <option value="life_sciences">Life Sciences</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-xs font-medium text-slate-600 mb-1">Maturity</label>
                <select
                  className={inputCls}
                  value={subCapMaturity}
                  onChange={(e) => setSubCapMaturity(e.target.value as 'core' | 'incubating')}
                >
                  <option value="core">Core</option>
                  <option value="incubating">Incubating</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAddSubCap}
              disabled={isPending || !subCapName.trim()}
              className="px-4 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 disabled:opacity-50 transition-colors"
            >
              {isPending ? 'Saving…' : 'Add offering'}
            </button>
          </div>
        ) : (
          <div className="px-5 py-4">
            <button
              type="button"
              onClick={() => setShowSubCapForm(true)}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-violet-600 transition-colors"
            >
              <Plus size={13} weight="bold" />
              Add offering
            </button>
          </div>
        )}
      </div>

      {/* Knowledge Assets */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
        <div className="flex items-center gap-2 px-5 pt-5 pb-4 border-b border-slate-100">
          <span className="text-violet-400"><BookOpen size={15} weight="bold" /></span>
          <p className="text-sm font-semibold text-slate-800">Knowledge Assets</p>
          <span className="ml-auto text-xs text-slate-400">{capability.assets.length}</span>
        </div>

        {capability.assets.length > 0 && (
          <div className="divide-y divide-slate-50">
            {capability.assets.map((asset) => (
              <div key={asset.id} className="flex items-start justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{asset.name}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{ASSET_TYPES[asset.type as AssetType]?.label ?? asset.type}</p>
                  {asset.description && (
                    <p className="text-xs text-slate-500 mt-0.5">{asset.description}</p>
                  )}
                </div>
                <button
                  onClick={() => handleDeleteAsset(asset.id)}
                  disabled={isPending}
                  className="p-1 rounded text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors shrink-0"
                >
                  <Trash size={13} />
                </button>
              </div>
            ))}
          </div>
        )}

        {showAssetForm ? (
          <div className="px-5 py-4 space-y-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-600">Add asset</p>
              <button onClick={() => setShowAssetForm(false)} className="p-0.5 text-slate-400 hover:text-slate-700">
                <X size={13} />
              </button>
            </div>
            <input
              className={inputCls}
              placeholder="Asset name"
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
            />
            <select
              className={inputCls}
              value={assetType}
              onChange={(e) => setAssetType(e.target.value as AssetType)}
            >
              {ASSET_TYPE_KEYS.map((t) => (
                <option key={t} value={t}>{ASSET_TYPES[t].label}</option>
              ))}
            </select>
            <input
              className={inputCls}
              placeholder="Description (optional)"
              value={assetDesc}
              onChange={(e) => setAssetDesc(e.target.value)}
            />
            <input
              className={inputCls}
              placeholder="File path or URL"
              value={assetPath}
              onChange={(e) => setAssetPath(e.target.value)}
            />
            <button
              type="button"
              onClick={handleAddAsset}
              disabled={isPending || !assetName.trim() || !assetPath.trim()}
              className="px-4 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 disabled:opacity-50 transition-colors"
            >
              {isPending ? 'Saving…' : 'Add asset'}
            </button>
          </div>
        ) : (
          <div className="px-5 py-4">
            <button
              type="button"
              onClick={() => setShowAssetForm(true)}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-violet-600 transition-colors"
            >
              <Plus size={13} weight="bold" />
              Add asset
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Sub-capability inline edit row ─────────────────────────────────────────────

function SubCapabilityEditRow({
  id, name, description, domain, maturity, isPending,
}: {
  id:          string
  name:        string
  description: string
  domain:      CapabilityDomain
  maturity:    'core' | 'incubating'
  isPending:   boolean
}) {
  const [editing, setEditing]           = useState(false)
  const [editName, setEditName]         = useState(name)
  const [editDesc, setEditDesc]         = useState(description)
  const [editDomain, setEditDomain]     = useState<CapabilityDomain>(domain)
  const [editMaturity, setEditMaturity] = useState<'core' | 'incubating'>(maturity)
  const [isSaving, startTransition]     = useTransition()

  const rowInputCls = 'text-sm border border-slate-200 rounded-lg px-3 py-2 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 w-full transition-colors'

  function handleSave() {
    if (!editName.trim()) return
    startTransition(async () => {
      await updateSubCapability(id, { name: editName.trim(), description: editDesc.trim(), domain: editDomain, maturity: editMaturity })
      setEditing(false)
    })
  }

  if (editing) {
    return (
      <div className="px-5 py-3 space-y-2 bg-slate-50/60">
        <input className={rowInputCls} value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus />
        <input className={rowInputCls} value={editDesc} onChange={(e) => setEditDesc(e.target.value)} placeholder="Description (optional)" />
        <div className="flex gap-2">
          <select className={cn(rowInputCls, 'flex-1')} value={editDomain} onChange={(e) => setEditDomain(e.target.value as CapabilityDomain)}>
            <option value="healthcare">Healthcare</option>
            <option value="life_sciences">Life Sciences</option>
          </select>
          <select className={cn(rowInputCls, 'flex-1')} value={editMaturity} onChange={(e) => setEditMaturity(e.target.value as 'core' | 'incubating')}>
            <option value="core">Core</option>
            <option value="incubating">Incubating</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={handleSave} disabled={isSaving || !editName.trim()} className="px-3 py-1 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 disabled:opacity-50 transition-colors">
            {isSaving ? 'Saving…' : 'Save'}
          </button>
          <button type="button" onClick={() => { setEditing(false); setEditName(name); setEditDesc(description); setEditDomain(domain); setEditMaturity(maturity) }} className="px-3 py-1 rounded-lg border border-slate-200 text-slate-600 text-xs hover:bg-slate-50 transition-colors">
            Cancel
          </button>
        </div>
      </div>
    )
  }

  const domainCfg  = CAPABILITY_DOMAINS[domain]
  const maturityCfg = CAPABILITY_MATURITY[maturity]

  return (
    <div className="flex items-start justify-between gap-3 px-5 py-3 hover:bg-slate-50/60 transition-colors">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-medium text-slate-800">{name}</p>
          <span className={cn('inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-semibold border', domainCfg.textColor, domainCfg.bgColor, domainCfg.borderColor)}>
            {domain === 'healthcare' ? 'HC' : 'LS'}
          </span>
          <span className={cn('inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-semibold border', maturityCfg.textColor, maturityCfg.bgColor, maturityCfg.borderColor)}>
            {maturityCfg.label}
          </span>
        </div>
        {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
      </div>
      <button type="button" onClick={() => setEditing(true)} disabled={isPending} className="shrink-0 text-xs text-slate-400 hover:text-violet-600 transition-colors px-2 py-0.5 rounded border border-transparent hover:border-violet-200">
        Edit
      </button>
    </div>
  )
}
