'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Warning, Truck } from '@phosphor-icons/react'
import { ProjectForm } from '@/components/pipeline/ProjectForm'
import { cn } from '@/lib/utils/cn'
import type { ActiveProject, DeliveryStatus, RAGStatus } from '@/lib/types/projects'
import type { ProjectFormData } from '@/app/actions/pipeline'
import type { DeliveryFormData } from '@/app/actions/projects'
import type { TeamMember } from '@/lib/types/clients'
import type { SubCapabilityGrouped, CapabilityTagEntry } from '@/lib/types/capabilities'

// ── Delivery config ────────────────────────────────────────────────────────────

const RAG_OPTIONS: { value: RAGStatus; label: string; active: string; inactive: string }[] = [
  { value: 'Green', label: '🟢 Green', active: 'bg-emerald-500 text-white border-emerald-500', inactive: 'border-emerald-200 text-emerald-700 hover:bg-emerald-50/60' },
  { value: 'Amber', label: '🟡 Amber', active: 'bg-amber-400 text-white border-amber-400',     inactive: 'border-amber-200 text-amber-700 hover:bg-amber-50/60' },
  { value: 'Red',   label: '🔴 Red',   active: 'bg-rose-500 text-white border-rose-500',        inactive: 'border-rose-200 text-rose-700 hover:bg-rose-50/60' },
]

const MAIN_STEPS: DeliveryStatus[] = ['Not Started', 'In Progress', 'Completed']
const STEP_IDX: Partial<Record<DeliveryStatus, number>> = {
  'Not Started': 0,
  'In Progress': 1,
  'Completed':   2,
}

// ── Delivery status stepper ────────────────────────────────────────────────────

function DeliveryStatusStepper({
  status,
  onChange,
}: {
  status: DeliveryStatus
  onChange: (s: DeliveryStatus) => void
}) {
  const isOnHold = status === 'On Hold'
  const activeIdx = STEP_IDX[status] ?? -1

  function barColor(i: number) {
    if (isOnHold)               return 'bg-amber-300'
    if (status === 'Completed') return 'bg-emerald-400'
    if (i < activeIdx)          return 'bg-violet-300'
    if (i === activeIdx)        return 'bg-violet-600'
    return 'bg-slate-100'
  }

  function labelColor(i: number) {
    if (isOnHold)               return 'text-slate-400'
    if (status === 'Completed') return i === 2 ? 'font-semibold text-emerald-700' : 'text-slate-400'
    if (i === activeIdx)        return 'font-semibold text-slate-800'
    if (i < activeIdx)          return 'text-slate-400'
    return 'text-slate-300'
  }

  return (
    <div className="flex items-start gap-2 mb-5">
      <div className="flex gap-1.5 flex-1">
        {MAIN_STEPS.map((step, i) => (
          <div
            key={step}
            className="flex-1 flex flex-col gap-1.5 cursor-pointer group"
            onClick={() => onChange(step)}
          >
            <div className={cn(
              'h-1.5 w-full rounded-full transition-colors',
              barColor(i),
              status !== step && 'group-hover:opacity-70'
            )} />
            <span className={cn('text-[10px] transition-colors', labelColor(i))}>{step}</span>
          </div>
        ))}
      </div>
      <div className="w-px bg-slate-200 self-stretch mb-4 mx-0.5" />
      <div
        className="flex flex-col gap-1.5 w-20 shrink-0 cursor-pointer group"
        onClick={() => onChange('On Hold')}
      >
        <div className={cn(
          'h-1.5 w-full rounded-full transition-colors',
          isOnHold ? 'bg-amber-400' : 'bg-slate-100',
          !isOnHold && 'group-hover:bg-amber-200'
        )} />
        <span className={cn(
          'text-[10px] transition-colors',
          isOnHold ? 'font-semibold text-amber-700' : 'text-slate-300'
        )}>
          On Hold
        </span>
      </div>
    </div>
  )
}

// ── Shared card primitives ─────────────────────────────────────────────────────

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn(
      'bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] p-5',
      className
    )}>
      {children}
    </div>
  )
}

function CardHeader({ icon, title, meta }: { icon: React.ReactNode; title: string; meta?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 pb-3 mb-4 border-b border-slate-100">
      <span className="text-violet-400 shrink-0">{icon}</span>
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      {meta && <span className="ml-auto shrink-0">{meta}</span>}
    </div>
  )
}

// ── Delivery form ──────────────────────────────────────────────────────────────

function DeliveryForm({
  delivery,
  saveDelivery,
}: {
  delivery: ActiveProject['delivery']
  saveDelivery: (data: DeliveryFormData) => Promise<void>
}) {
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [form, setForm] = useState<DeliveryFormData>({
    internalCode: delivery.internalCode,
    deliveryStatus: delivery.deliveryStatus,
    ragStatus: delivery.ragStatus,
    startDate: delivery.startDate ?? '',
    endDate: delivery.endDate ?? '',
    projectManagerId: delivery.projectManagerId ?? '',
    revenueInvoicedToDateUSD: delivery.revenueInvoicedToDateUSD,
    wonDate: delivery.wonDate ?? '',
    deliveryNotes: delivery.deliveryNotes,
  })

  function set<K extends keyof DeliveryFormData>(key: K, value: DeliveryFormData[K]) {
    setForm((f) => ({ ...f, [key]: value }))
    setSaved(false)
  }

  async function handleSave() {
    setSaving(true)
    await saveDelivery(form)
    setSaved(true)
    setSaving(false)
  }

  const inputCls = 'w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300'

  return (
    <Card>
      <CardHeader
        icon={<Truck size={15} weight="bold" />}
        title="Delivery Information"
        meta={
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-violet-600 text-white rounded-lg hover:bg-violet-700 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Saving…' : saved ? 'Saved' : 'Save'}
          </button>
        }
      />

      <DeliveryStatusStepper
        status={form.deliveryStatus as DeliveryStatus}
        onChange={(s) => set('deliveryStatus', s)}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Internal Code</label>
          <input className={inputCls} value={form.internalCode} onChange={(e) => set('internalCode', e.target.value)} placeholder="e.g. PM-2025-042" />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">Won Date</label>
          <input type="date" className={inputCls} value={form.wonDate} onChange={(e) => set('wonDate', e.target.value)} />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-2">RAG Status</label>
          <div className="flex items-stretch gap-0">
            {RAG_OPTIONS.map((opt, i) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => set('ragStatus', opt.value)}
                className={cn(
                  'flex-1 px-3 py-1.5 text-xs font-semibold border transition-colors focus:outline-none',
                  i === 0 ? 'rounded-l-lg' : '',
                  i === RAG_OPTIONS.length - 1 ? 'rounded-r-lg' : '',
                  i > 0 ? '-ml-px' : '',
                  form.ragStatus === opt.value ? opt.active : `bg-white ${opt.inactive}`
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">Start Date</label>
          <input type="date" className={inputCls} value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">End Date</label>
          <input type="date" className={inputCls} value={form.endDate} onChange={(e) => set('endDate', e.target.value)} />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">Revenue Invoiced to Date (USD)</label>
          <input
            type="text"
            inputMode="numeric"
            className={inputCls}
            value={form.revenueInvoicedToDateUSD ? form.revenueInvoicedToDateUSD.toLocaleString('en-US') : ''}
            onChange={(e) => {
              const raw = e.target.value.replace(/,/g, '')
              const num = Number(raw)
              if (!isNaN(num)) set('revenueInvoicedToDateUSD', num)
            }}
            placeholder="0"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Delivery Notes</label>
          <textarea rows={3} className={cn(inputCls, 'resize-none')} value={form.deliveryNotes} onChange={(e) => set('deliveryNotes', e.target.value)} />
        </div>
      </div>
    </Card>
  )
}

// ── Main edit client ───────────────────────────────────────────────────────────

interface Props {
  project: ActiveProject
  clients: string[]
  practiceTeam: TeamMember[]
  subCapabilitiesGrouped?: SubCapabilityGrouped[]
  initialCapabilities?: CapabilityTagEntry[]
  returnTo?: string
  action: (data: ProjectFormData) => Promise<void>
  saveDelivery: (data: DeliveryFormData) => Promise<void>
}

export function EditProjectClient({ project, clients, practiceTeam, subCapabilitiesGrouped, initialCapabilities, returnTo, action, saveDelivery }: Props) {
  const router = useRouter()
  const [isDirty, setIsDirty] = useState(false)
  const [showDialog, setShowDialog] = useState(false)
  const [pendingNav, setPendingNav] = useState<(() => void) | null>(null)

  function guardedNavigate(nav: () => void) {
    if (isDirty) {
      setPendingNav(() => nav)
      setShowDialog(true)
    } else {
      nav()
    }
  }

  function handleBack() {
    const dest = `/projects/${project.id}${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`
    guardedNavigate(() => router.push(dest))
  }

  function handleLeave() {
    setShowDialog(false)
    setIsDirty(false)
    pendingNav?.()
    setPendingNav(null)
  }

  function handleStay() {
    setShowDialog(false)
    setPendingNav(null)
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white border border-slate-200/60 transition-colors"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900">Edit Project</h2>
            <p className="text-sm text-slate-500 truncate">{project.name}</p>
          </div>
        </div>

        {/* Opportunity fields — stage locked to Project Won, delivery injected above revenue */}
        <ProjectForm
          clients={clients}
          practiceTeam={practiceTeam}
          subCapabilitiesGrouped={subCapabilitiesGrouped}
          initialCapabilities={initialCapabilities}
          initialData={project}
          action={action}
          submitLabel="Save changes"
          externalStage="Project Won"
          onDirtyChange={setIsDirty}
          onCancel={handleBack}
          afterBasicFields={
            <DeliveryForm delivery={project.delivery} saveDelivery={saveDelivery} />
          }
        />
      </div>

      {showDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/25 backdrop-blur-[2px]"
            onClick={handleStay}
          />
          <div className="relative bg-white rounded-2xl border border-slate-200/60 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.15)] p-6 max-w-sm w-full mx-4">
            <div className="flex items-start gap-3 mb-5">
              <div className="flex-shrink-0 w-9 h-9 rounded-full bg-amber-50 border border-amber-100 flex items-center justify-center">
                <Warning size={17} weight="fill" className="text-amber-500" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">Unsaved changes</p>
                <p className="text-sm text-slate-500 mt-1">
                  You have unsaved changes that will be lost if you leave this page.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={handleStay}
                className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={handleLeave}
                className="px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-semibold hover:bg-red-600 transition-colors"
              >
                Leave without saving
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
