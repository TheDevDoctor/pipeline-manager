'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft, Funnel, Truck, Users, PencilSimple, Plus, Trash, Star, CurrencyDollar,
} from '@phosphor-icons/react'
import { cn, safeReturnUrl } from '@/lib/utils/cn'
import { formatCurrency, formatPercent } from '@/lib/utils/formatting'
import { MARKET_META, PROB_CONFIG } from '@/lib/constants/pipeline'
import { FlagIcon } from '@/components/ui/FlagIcon'
import { RevenueCell } from '@/components/pipeline/PipelineCells'
import type { ActiveProject, DeliveryStatus } from '@/lib/types/projects'
import type { TeamMember } from '@/lib/types/clients'
import type { GeographicMarket } from '@/lib/types/pipeline'

type ProjectCapability = {
  subCapabilityId: string
  subCapabilityName: string
  capabilityName: string
  isPrimary: boolean
}

// ── Config ────────────────────────────────────────────────────────────────────

const PROJECT_ROLES: { level: string; label: string }[] = [
  { level: 'partner',    label: 'Partner' },
  { level: 'principal',  label: 'Principal' },
  { level: 'director',   label: 'Director' },
  { level: 'em',         label: 'Engagement Manager' },
  { level: 'sc',         label: 'Senior Consultant' },
  { level: 'associate',  label: 'Associate' },
]

const LEVEL_LABEL: Record<string, string> = Object.fromEntries(
  PROJECT_ROLES.map(r => [r.level, r.label])
)

// ── Shared card primitives ────────────────────────────────────────────────────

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

function CardHeader({
  icon, title, meta,
}: { icon: React.ReactNode; title: string; meta?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 pb-3 mb-4 border-b border-slate-100">
      <span className="text-violet-400 shrink-0">{icon}</span>
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      {meta && <span className="ml-auto shrink-0">{meta}</span>}
    </div>
  )
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-slate-400 mb-0.5">{label}</p>
      <div className="text-sm text-slate-700">{children}</div>
    </div>
  )
}

// ── Delivery status stepper ───────────────────────────────────────────────────

const MAIN_STEPS: DeliveryStatus[] = ['Not Started', 'In Progress', 'Completed']
const STEP_IDX: Partial<Record<DeliveryStatus, number>> = {
  'Not Started': 0,
  'In Progress': 1,
  'Completed':   2,
}

function DeliveryStatusStepper({ status }: { status: DeliveryStatus }) {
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
    <div className="flex items-start gap-2 mb-4">
      <div className="flex gap-1.5 flex-1">
        {MAIN_STEPS.map((step, i) => (
          <div key={step} className="flex-1 flex flex-col gap-1.5">
            <div className={cn('h-1.5 w-full rounded-full', barColor(i))} />
            <span className={cn('text-[10px]', labelColor(i))}>{step}</span>
          </div>
        ))}
      </div>
      <div className="w-px bg-slate-200 self-stretch mb-4 mx-0.5" />
      <div className="flex flex-col gap-1.5 w-20 shrink-0">
        <div className={cn('h-1.5 w-full rounded-full', isOnHold ? 'bg-amber-400' : 'bg-slate-100')} />
        <span className={cn('text-[10px]', isOnHold ? 'font-semibold text-amber-700' : 'text-slate-300')}>
          On Hold
        </span>
      </div>
    </div>
  )
}

// ── Revenue card (replicates pipeline detail view) ────────────────────────────

const REV_GRID = '72px 1fr 1fr 1fr 1fr 110px 150px'

function RevenueCard({
  project,
  updateVariableConfidence,
}: {
  project: ActiveProject
  updateVariableConfidence: (pct: number) => Promise<void>
}) {
  const hasVariable = project.revenue.variable.schedule.length > 0
  const hasVariableOrMetric = hasVariable || !!project.revenue.variable.successMetric

  const [confidencePct, setConfidencePct] = useState(project.variableRevenueConfidencePct ?? 100)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  async function handleSaveConfidence() {
    setSaving(true)
    await updateVariableConfidence(confidencePct)
    setSaved(true)
    setSaving(false)
    setTimeout(() => setSaved(false), 2500)
  }

  const allYears = Array.from(new Set([
    ...project.revenue.fixed.map(e => String(e.year)),
    ...project.revenue.variable.schedule.map(e => String(e.year)),
  ])).sort()

  const revenueRows = allYears.map(year => {
    const fixed    = project.revenue.fixed.find(e => String(e.year) === year)?.amountUSD ?? 0
    const variable = project.revenue.variable.schedule.find(e => String(e.year) === year)?.amountUSD ?? 0
    return { year, fixed, variable, total: fixed + variable }
  })

  const totalFixed    = project.revenue.fixed.reduce((s, e) => s + e.amountUSD, 0)
  const totalVariable = project.revenue.variable.schedule.reduce((s, e) => s + e.amountUSD, 0)
  const grandTotal    = totalFixed + totalVariable

  // Expected values — apply confidence to variable only
  const conf = confidencePct / 100
  const totalFixedPractice    = Math.round(totalFixed * project.practiceRevenueSharePct / 100)
  const totalVariablePractice = Math.round(totalVariable * project.practiceRevenueSharePct / 100)
  const expectedVariablePractice = Math.round(totalVariablePractice * conf)
  const expectedTotalPractice    = totalFixedPractice + expectedVariablePractice
  const expectedTotal       = Math.round(totalFixed + totalVariable * conf)

  return (
    <Card className="min-w-0 overflow-x-auto">
      <CardHeader
        icon={<CurrencyDollar size={15} weight="bold" />}
        title="Revenue"
        meta={<span className="text-xs font-semibold text-violet-600">{formatPercent(project.practiceRevenueSharePct)} practice share</span>}
      />

      {/* ── Group header row ── */}
      <div className="grid gap-x-3 mb-1" style={{ gridTemplateColumns: REV_GRID }}>
        <div />
        <div className="col-span-2 pb-1.5 border-b border-slate-200 pr-3">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Fixed Revenue</span>
        </div>
        <div className={cn('col-span-2 pb-1.5 border-b pr-3', hasVariableOrMetric ? 'border-slate-200' : 'border-slate-100')}>
          <span className={cn('text-[10px] font-semibold uppercase tracking-wider', hasVariableOrMetric ? 'text-slate-400' : 'text-slate-300')}>
            Variable Revenue
          </span>
          {!hasVariableOrMetric && <span className="text-[10px] italic text-slate-300 ml-1.5">None</span>}
        </div>
        {/* Max total header — blank */}
        <div />
        {/* Expected total group header */}
        {hasVariable && (
          <div className="pb-1.5 border-b border-violet-200 pl-3">
            <span className="text-[10px] font-semibold text-violet-500 uppercase tracking-wider">Expected</span>
          </div>
        )}

        {/* Sub-header row */}
        <p className="text-[11px] text-slate-400 pt-2">Year</p>
        <p className="text-[11px] font-semibold text-slate-500 pt-2">Project total</p>
        <p className="text-[11px] font-semibold text-slate-500 pt-2">Practice</p>
        <p className={cn('text-[11px] font-semibold pt-2', hasVariableOrMetric ? 'text-slate-500' : 'text-slate-300')}>Project total</p>
        <p className={cn('text-[11px] font-semibold pt-2', hasVariableOrMetric ? 'text-slate-500' : 'text-slate-300')}>Practice</p>
        <p className="text-[11px] text-slate-400 text-right pt-2">Max total</p>
        {hasVariable && (
          <p className="text-[11px] font-semibold text-violet-600 text-right pt-2 pl-3">Incl. confidence</p>
        )}
      </div>

      {/* ── Data rows ── */}
      <div className="divide-y divide-slate-50">
        {revenueRows.map(row => {
          const practiceFixed      = Math.round(row.fixed    * project.practiceRevenueSharePct / 100)
          const practiceVariable   = Math.round(row.variable * project.practiceRevenueSharePct / 100)
          const expectedRow   = Math.round(row.fixed + row.variable * conf)
          const expectedRowPractice = Math.round(expectedRow * project.practiceRevenueSharePct / 100)
          return (
            <div key={row.year} className="grid gap-3 items-center py-3" style={{ gridTemplateColumns: REV_GRID }}>
              <span className="text-sm font-semibold text-slate-700">{row.year}</span>
              <span className="text-sm tabular-nums text-slate-800">
                {row.fixed > 0 ? formatCurrency(row.fixed) : <span className="text-slate-300">—</span>}
              </span>
              <span className="text-sm tabular-nums text-violet-600">
                {practiceFixed > 0 ? formatCurrency(practiceFixed) : <span className="text-slate-300">—</span>}
              </span>
              {hasVariableOrMetric ? (
                <span className="text-sm tabular-nums text-slate-800">
                  {row.variable > 0 ? formatCurrency(row.variable) : <span className="text-slate-300">—</span>}
                </span>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-100 bg-slate-50/50 h-[28px]" />
              )}
              <span className="text-sm tabular-nums text-violet-600">
                {hasVariableOrMetric && practiceVariable > 0 ? formatCurrency(practiceVariable) : <span className="text-slate-300">—</span>}
              </span>
              {/* Max total */}
              <div className="text-right">
                <p className={cn('text-sm tabular-nums text-slate-400', row.total > 0 ? '' : 'text-slate-300')}>
                  {row.total > 0 ? formatCurrency(row.total) : '—'}
                </p>
              </div>
              {/* Expected total (incl. confidence) */}
              {hasVariable && (
                <div className="text-right pl-3 border-l border-violet-100">
                  <p className={cn('text-sm font-bold tabular-nums', expectedRow > 0 ? 'text-violet-700' : 'text-slate-300')}>
                    {expectedRow > 0 ? formatCurrency(expectedRow) : '—'}
                  </p>
                  {expectedRow > 0 && (
                    <p className="text-xs font-semibold text-violet-500 tabular-nums mt-0.5">
                      {formatCurrency(expectedRowPractice)} Practice
                    </p>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* ── Footer totals ── */}
      <div className="grid gap-3 pt-4 mt-2 border-t border-slate-100" style={{ gridTemplateColumns: REV_GRID }}>
        <span />
        <div>
          <p className="text-xs text-slate-400 mb-1">Fixed — project</p>
          <p className="text-sm font-bold text-slate-700 tabular-nums">{formatCurrency(totalFixed)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-400 mb-1">Fixed — Practice</p>
          <p className="text-sm font-bold text-violet-600 tabular-nums">
            {formatCurrency(Math.round(totalFixed * project.practiceRevenueSharePct / 100))}
          </p>
        </div>
        <div>
          {hasVariableOrMetric ? (
            <>
              <p className="text-xs text-slate-400 mb-1">Variable max — project</p>
              <p className="text-sm font-bold text-slate-700 tabular-nums">{formatCurrency(totalVariable)}</p>
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-100 bg-slate-50/50 h-[44px]" />
          )}
        </div>
        <div>
          {hasVariableOrMetric ? (
            <>
              <p className="text-xs text-slate-400 mb-1">Variable max — Practice</p>
              <p className="text-sm font-bold text-slate-700 tabular-nums">
                {formatCurrency(totalVariablePractice)}
              </p>
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-100 bg-slate-50/50 h-[44px]" />
          )}
        </div>
        {/* Max total footer */}
        <div className="text-right">
          <p className="text-xs text-slate-400 mb-1">Max total</p>
          <p className="text-sm font-bold text-slate-500 tabular-nums">{formatCurrency(grandTotal)}</p>
          <p className="text-xs text-slate-400 tabular-nums mt-0.5">
            {formatCurrency(Math.round(grandTotal * project.practiceRevenueSharePct / 100))} Practice
          </p>
        </div>
        {/* Expected total footer — highlighted */}
        {hasVariable && (
          <div className="text-right pl-3 border-l-2 border-violet-200 bg-violet-50/40 rounded-lg px-3 py-2">
            <p className="text-xs font-semibold text-violet-600 mb-1">Expected total</p>
            <p className="text-base font-bold text-violet-700 tabular-nums">{formatCurrency(expectedTotal)}</p>
            <p className="text-xs font-bold text-violet-500 tabular-nums mt-0.5">
              {formatCurrency(expectedTotalPractice)} Practice
            </p>
          </div>
        )}
      </div>

      {/* ── Bottom section: success metric (left) + confidence slider (right) ── */}
      {hasVariable && (
        <div className="grid grid-cols-2 gap-6 pt-4 mt-3 border-t border-slate-100">

          {/* Left — success metric */}
          <div>
            {project.revenue.variable.successMetric ? (
              <>
                <p className="text-xs text-slate-400 mb-1">Success metric</p>
                <p className="text-sm text-slate-700 leading-relaxed">{project.revenue.variable.successMetric}</p>
              </>
            ) : (
              <p className="text-xs text-slate-300 italic">No success metric defined</p>
            )}
          </div>

          {/* Right — variable revenue confidence */}
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-700">Variable revenue confidence</p>
                <p className="text-xs text-slate-400 mt-0.5">Proportion of max variable expected to be collected</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-semibold text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full tabular-nums">
                  {confidencePct}%
                </span>
                <button
                  type="button"
                  onClick={handleSaveConfidence}
                  disabled={saving}
                  className="px-2.5 py-1 text-xs font-semibold bg-violet-600 text-white rounded-lg hover:bg-violet-700 disabled:opacity-50 transition-colors"
                >
                  {saving ? 'Saving…' : saved ? 'Saved ✓' : 'Save'}
                </button>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={confidencePct}
              onChange={e => { setConfidencePct(Number(e.target.value)); setSaved(false) }}
              className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-slate-200 accent-violet-600"
            />
            <div className="grid grid-cols-3 text-[10px] text-slate-400 px-[8px]">
              <span>0%</span>
              <span className="text-center">50%</span>
              <span className="text-right">100%</span>
            </div>
          </div>
        </div>
      )}

      {/* Success metric only (no variable revenue but has metric text) */}
      {!hasVariable && hasVariableOrMetric && project.revenue.variable.successMetric && (
        <div className="pt-4 mt-2 border-t border-slate-100">
          <p className="text-xs text-slate-400 mb-1">Success metric</p>
          <p className="text-sm text-slate-700">{project.revenue.variable.successMetric}</p>
        </div>
      )}
    </Card>
  )
}

// ── Section 1: Opportunity Context ────────────────────────────────────────────

function OpportunityContext({ project }: { project: ActiveProject }) {
  const market = MARKET_META[project.location as GeographicMarket]
  const probCfg = PROB_CONFIG[project.probabilityCategory]

  return (
    <Card>
      <CardHeader
        icon={<Funnel size={15} weight="bold" />}
        title="Opportunity Context"
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        <FieldRow label="Client">
          <span className="font-medium">{project.client}</span>
        </FieldRow>

        <FieldRow label="Market">
          {market
            ? <span className="flex items-center gap-1.5" title={project.location}><FlagIcon iso={market.iso} /> {market.code}</span>
            : project.location}
        </FieldRow>

        <FieldRow label="Probability">
          <div className="flex items-center gap-2">
            <span className={cn('font-bold tabular-nums', probCfg.textColor)}>
              {project.estimatedProbabilityPct}%
            </span>
            <span className={cn('px-1.5 py-0.5 rounded text-[11px] font-semibold', probCfg.bgColor, probCfg.textColor)}>
              {probCfg.label}
            </span>
          </div>
        </FieldRow>

        <FieldRow label="Revenue (practice share)">
          <RevenueCell fixed={project.practiceFixedUSD} variable={project.practiceVariableUSD} />
        </FieldRow>
      </div>

      {project.notes && (
        <div className="mt-4 pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-400 mb-1">Notes</p>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{project.notes}</p>
        </div>
      )}
    </Card>
  )
}

// ── Section 2: Delivery Information ───────────────────────────────────────────

function DeliverySection({ project }: { project: ActiveProject }) {
  const d = project.delivery

  return (
    <Card>
      <CardHeader
        icon={<Truck size={15} weight="bold" />}
        title="Delivery Information"
      />

      <DeliveryStatusStepper status={d.deliveryStatus} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        <FieldRow label="Internal Code">
          {d.internalCode || <span className="text-slate-300">—</span>}
        </FieldRow>
        <FieldRow label="Won Date">
          {d.wonDate || <span className="text-slate-300">—</span>}
        </FieldRow>
        <FieldRow label="RAG">
          <div className="flex items-center gap-2">
            <span className={cn(
              'w-2.5 h-2.5 rounded-full',
              d.ragStatus === 'Green' ? 'bg-emerald-500'
              : d.ragStatus === 'Amber' ? 'bg-amber-400'
              : 'bg-rose-500'
            )} />
            <span>{d.ragStatus}</span>
          </div>
        </FieldRow>
        <FieldRow label="Start Date">{d.startDate || <span className="text-slate-300">—</span>}</FieldRow>
        <FieldRow label="End Date">{d.endDate || <span className="text-slate-300">—</span>}</FieldRow>
        <FieldRow label="Revenue Invoiced">
          {d.revenueInvoicedToDateUSD > 0
            ? <span className="font-semibold text-slate-900">{formatCurrency(d.revenueInvoicedToDateUSD)}</span>
            : <span className="text-slate-300">—</span>}
        </FieldRow>
        {d.deliveryNotes && (
          <div className="md:col-span-4">
            <FieldRow label="Delivery Notes">{d.deliveryNotes}</FieldRow>
          </div>
        )}
      </div>
    </Card>
  )
}

// ── Section 3: Team Allocation ────────────────────────────────────────────────

function TeamSection({
  project,
  teamMembers,
  addMember,
  editMember,
  removeMember,
}: {
  project: ActiveProject
  teamMembers: TeamMember[]
  addMember: (data: { teamMemberId: string; allocationPct: number; roleOnProject: string; startDate?: string; endDate?: string }) => Promise<void>
  editMember: (id: string, data: { allocationPct?: number; roleOnProject?: string; startDate?: string; endDate?: string }) => Promise<void>
  removeMember: (id: string) => Promise<void>
}) {
  const [showAdd, setShowAdd] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [addForm, setAddForm] = useState({ teamMemberId: '', allocationPct: 100, roleLevel: '', startDate: '', endDate: '' })
  const [addSaving, setAddSaving] = useState(false)

  const [editForm, setEditForm] = useState({ allocationPct: 0, roleOnProject: '', startDate: '', endDate: '' })
  const [editSaving, setEditSaving] = useState(false)

  // Members already on this project
  const allocatedIds = new Set(project.team.map((t) => t.teamMemberId))

  // Filter members available for a given level
  function membersForLevel(level: string) {
    return teamMembers.filter((m) => m.level === level)
  }

  async function handleAdd() {
    if (!addForm.teamMemberId || !addForm.roleLevel) return
    const roleLabel = PROJECT_ROLES.find(r => r.level === addForm.roleLevel)?.label ?? addForm.roleLevel
    setAddSaving(true)
    await addMember({
      teamMemberId: addForm.teamMemberId,
      allocationPct: addForm.allocationPct,
      roleOnProject: roleLabel,
      startDate: addForm.startDate || undefined,
      endDate: addForm.endDate || undefined,
    })
    setAddForm({ teamMemberId: '', allocationPct: 100, roleLevel: '', startDate: '', endDate: '' })
    setShowAdd(false)
    setAddSaving(false)
  }

  function startEdit(t: typeof project.team[0]) {
    setEditingId(t.id)
    setEditForm({ allocationPct: t.allocationPct, roleOnProject: t.roleOnProject, startDate: t.startDate ?? '', endDate: t.endDate ?? '' })
  }

  async function handleEdit() {
    if (!editingId) return
    setEditSaving(true)
    await editMember(editingId, {
      allocationPct: editForm.allocationPct,
      roleOnProject: editForm.roleOnProject,
      startDate: editForm.startDate,
      endDate: editForm.endDate,
    })
    setEditingId(null)
    setEditSaving(false)
  }

  const inputCls = 'px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300'

  // When role level changes in add form, reset member selection
  function setAddRoleLevel(level: string) {
    setAddForm((f) => ({ ...f, roleLevel: level, teamMemberId: '' }))
  }

  const availableForRole = addForm.roleLevel ? membersForLevel(addForm.roleLevel) : []

  return (
    <Card>
      <CardHeader
        icon={<Users size={15} weight="bold" />}
        title="Team Allocation"
        meta={
          !showAdd && (
            <button
              onClick={() => setShowAdd(true)}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors"
            >
              <Plus size={12} /> Add Member
            </button>
          )
        }
      />

      {/* Add member panel */}
      {showAdd && (
        <div className="mb-4 p-4 rounded-xl border border-violet-100 bg-violet-50/40 space-y-3">
          <p className="text-xs font-semibold text-slate-700">Add team member</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Role */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">Role</label>
              <select
                className={cn(inputCls, 'w-full')}
                value={addForm.roleLevel}
                onChange={(e) => setAddRoleLevel(e.target.value)}
              >
                <option value="">— Select role —</option>
                {PROJECT_ROLES.map((r) => (
                  <option key={r.level} value={r.level}>{r.label}</option>
                ))}
              </select>
            </div>

            {/* Member — filtered by role */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Member
                {addForm.roleLevel && availableForRole.length === 0 && (
                  <span className="ml-1.5 text-amber-600">(no {PROJECT_ROLES.find(r => r.level === addForm.roleLevel)?.label}s in practice)</span>
                )}
              </label>
              <select
                className={cn(inputCls, 'w-full')}
                value={addForm.teamMemberId}
                disabled={!addForm.roleLevel}
                onChange={(e) => setAddForm((f) => ({ ...f, teamMemberId: e.target.value }))}
              >
                <option value="">— Select —</option>
                {availableForRole.map((m) => (
                  <option key={m.id} value={m.id} disabled={allocatedIds.has(m.id)}>
                    {m.name}{allocatedIds.has(m.id) ? ' (already on project)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Allocation */}
            <div>
              <label className="block text-xs text-slate-400 mb-1">Allocation %</label>
              <input
                type="number" min={0} max={100}
                className={cn(inputCls, 'w-full')}
                value={addForm.allocationPct}
                onChange={(e) => setAddForm((f) => ({ ...f, allocationPct: Number(e.target.value) }))}
              />
            </div>

            {/* Dates */}
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs text-slate-400 mb-1">Start</label>
                <input type="date" className={cn(inputCls, 'w-full')} value={addForm.startDate} onChange={(e) => setAddForm((f) => ({ ...f, startDate: e.target.value }))} />
              </div>
              <div className="flex-1">
                <label className="block text-xs text-slate-400 mb-1">End</label>
                <input type="date" className={cn(inputCls, 'w-full')} value={addForm.endDate} onChange={(e) => setAddForm((f) => ({ ...f, endDate: e.target.value }))} />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={handleAdd}
              disabled={!addForm.teamMemberId || !addForm.roleLevel || addSaving}
              className="px-3 py-1.5 text-xs font-semibold bg-violet-600 text-white rounded-lg hover:bg-violet-700 disabled:opacity-50 transition-colors"
            >
              {addSaving ? 'Adding…' : 'Add'}
            </button>
            <button
              onClick={() => { setShowAdd(false); setAddForm({ teamMemberId: '', allocationPct: 100, roleLevel: '', startDate: '', endDate: '' }) }}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {project.team.length === 0 && !showAdd && (
        <p className="text-sm text-slate-400 text-center py-6">No team members allocated yet.</p>
      )}

      {/* Allocation list */}
      {project.team.length > 0 && (
        <div className="space-y-1">
          {project.team.map((t) => (
            <div key={t.id}>
              {editingId === t.id ? (
                <div className="p-3 rounded-xl border border-violet-100 bg-violet-50/40 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Role</label>
                      <select
                        className={cn(inputCls, 'w-full')}
                        value={editForm.roleOnProject}
                        onChange={(e) => setEditForm((f) => ({ ...f, roleOnProject: e.target.value }))}
                      >
                        <option value="">— Select role —</option>
                        {PROJECT_ROLES.map((r) => (
                          <option key={r.level} value={r.label}>{r.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Allocation %</label>
                      <input type="number" min={0} max={100} className={cn(inputCls, 'w-full')} value={editForm.allocationPct} onChange={(e) => setEditForm((f) => ({ ...f, allocationPct: Number(e.target.value) }))} />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Start</label>
                      <input type="date" className={cn(inputCls, 'w-full')} value={editForm.startDate} onChange={(e) => setEditForm((f) => ({ ...f, startDate: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">End</label>
                      <input type="date" className={cn(inputCls, 'w-full')} value={editForm.endDate} onChange={(e) => setEditForm((f) => ({ ...f, endDate: e.target.value }))} />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={handleEdit} disabled={editSaving} className="px-3 py-1.5 text-xs font-semibold bg-violet-600 text-white rounded-lg hover:bg-violet-700 disabled:opacity-50 transition-colors">
                      {editSaving ? 'Saving…' : 'Save'}
                    </button>
                    <button onClick={() => setEditingId(null)} className="px-3 py-1.5 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 group">
                  {/* Avatar */}
                  <span className="w-8 h-8 rounded-full bg-violet-100 text-violet-700 text-xs font-bold flex items-center justify-center shrink-0">
                    {t.memberName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                  </span>
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{t.memberName}</p>
                    <p className="text-xs text-slate-400">
                      {t.roleOnProject || (LEVEL_LABEL[t.memberLevel] ?? t.memberLevel)}
                    </p>
                  </div>
                  {/* Allocation */}
                  <span className="text-sm font-bold text-violet-600 tabular-nums shrink-0">{t.allocationPct}%</span>
                  {/* Date range */}
                  {(t.startDate || t.endDate) && (
                    <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                      {t.startDate ?? ''}{t.endDate ? ` → ${t.endDate}` : ''}
                    </span>
                  )}
                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button
                      onClick={() => startEdit(t)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                    >
                      <PencilSimple size={13} />
                    </button>
                    <button
                      onClick={() => removeMember(t.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Trash size={13} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

// ── Section 4: Capabilities ───────────────────────────────────────────────────

function CapabilitiesSection({ capabilities }: { capabilities: ProjectCapability[] }) {
  if (capabilities.length === 0) return null
  return (
    <Card>
      <CardHeader icon={<Star size={15} weight="bold" />} title="Capabilities" />
      <div className="flex flex-wrap gap-1.5">
        {capabilities.map((cap) => (
          <span
            key={cap.subCapabilityId}
            className={cn(
              'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border',
              cap.isPrimary
                ? 'bg-violet-50 text-violet-700 border-violet-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            )}
          >
            {cap.isPrimary && <Star size={10} weight="fill" className="text-violet-500" />}
            {cap.subCapabilityName}
          </span>
        ))}
      </div>
    </Card>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

interface Props {
  project: ActiveProject
  teamMembers: TeamMember[]
  capabilities: ProjectCapability[]
  returnTo?: string
  addMember: (data: { teamMemberId: string; allocationPct: number; roleOnProject: string; startDate?: string; endDate?: string }) => Promise<void>
  editMember: (id: string, data: { allocationPct?: number; roleOnProject?: string; startDate?: string; endDate?: string }) => Promise<void>
  removeMember: (id: string) => Promise<void>
  updateVariableConfidence: (pct: number) => Promise<void>
}

export function ProjectDetailClient({ project, teamMembers, capabilities, returnTo, addMember, editMember, removeMember, updateVariableConfidence }: Props) {
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href={safeReturnUrl(returnTo, '/projects')}
          className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white border border-slate-200/60 transition-colors"
        >
          <ArrowLeft size={16} />
        </Link>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold text-slate-900 truncate">{project.name}</h2>
          <p className="text-sm text-slate-500">{project.client} · {project.location}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {project.delivery.internalCode && (
            <span className="px-2.5 py-1 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg">
              {project.delivery.internalCode}
            </span>
          )}
          <Link
            href={`/projects/${project.id}/edit${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors"
          >
            <PencilSimple size={14} />
            Edit
          </Link>
        </div>
      </div>

      <OpportunityContext project={project} />
      <RevenueCard project={project} updateVariableConfidence={updateVariableConfidence} />
      <DeliverySection project={project} />
      <CapabilitiesSection capabilities={capabilities} />
      <TeamSection project={project} teamMembers={teamMembers} addMember={addMember} editMember={editMember} removeMember={removeMember} />
    </div>
  )
}
