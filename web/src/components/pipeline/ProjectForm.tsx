'use client'

import { useState, useTransition, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash, Briefcase, Percent, CurrencyDollar, Info, Note, Star, Link } from '@phosphor-icons/react'
import { cn } from '@/lib/utils/cn'
import { formatCurrencyOrDash } from '@/lib/utils/formatting'
import { ALL_STAGES, PROB_CONFIG, EXIT_STAGE_PROB } from '@/lib/constants/pipeline'
import type { Project, ProbabilityCategory } from '@/lib/types/pipeline'
import type { ProjectFormData } from '@/app/actions/pipeline'
import type { TeamMember } from '@/lib/types/clients'
import type { PendingTeamEntry } from '@/lib/types/team'
import type { SubCapabilityGrouped, CapabilityTagEntry } from '@/lib/types/capabilities'
import { OpportunityTeamEditor } from '@/components/pipeline/OpportunityTeamEditor'
import { CapabilityMultiSelect } from '@/components/capabilities/CapabilityMultiSelect'

const MARKETS = [
  'Saudi Arabia',
  'United Arab Emirates',
  'Qatar',
  'Kuwait',
  'Bahrain',
  'Oman',
  'India',
] as const

function calcProbabilityCategory(pct: number): ProbabilityCategory {
  if (pct >= 100) return 'Confirmed Revenue'
  if (pct >= 70) return 'High Probability'
  if (pct >= 30) return 'Moderate Probability'
  return 'Low Probability'
}

// Unified schedule row — one entry per year covers both fixed and variable
interface ScheduleRow { year: string; fixed: string; variable: string }

function buildInitialSchedule(data?: Project): ScheduleRow[] {
  if (!data) {
    return [{ year: String(new Date().getFullYear()), fixed: '', variable: '' }]
  }
  const years = Array.from(new Set([
    ...data.revenue.fixed.map(e => String(e.year)),
    ...data.revenue.variable.schedule.map(e => String(e.year)),
  ])).sort()
  if (years.length === 0) {
    return [{ year: String(new Date().getFullYear()), fixed: '', variable: '' }]
  }
  return years.map(year => ({
    year,
    fixed: String(data.revenue.fixed.find(e => String(e.year) === year)?.amountUSD ?? ''),
    variable: String(data.revenue.variable.schedule.find(e => String(e.year) === year)?.amountUSD ?? ''),
  }))
}

// Grid template shared across header, rows, success-metric row, and footer
// year | fixed | practice-fixed | variable | practice-variable | row-total | delete
const ROW_GRID = '76px 1fr 68px 1fr 68px 100px 28px'

interface Props {
  clients: string[]
  practiceTeam?: TeamMember[]
  subCapabilitiesGrouped?: SubCapabilityGrouped[]
  initialCapabilities?: CapabilityTagEntry[]
  initialData?: Project
  action: (data: ProjectFormData) => Promise<unknown>
  submitLabel: string
  externalStage?: string
  onExternalStageChange?: (stage: string) => void
  onDirtyChange?: (dirty: boolean) => void
  onCancel?: () => void
  beforeActions?: React.ReactNode
  afterBasicFields?: React.ReactNode
}

export function ProjectForm({
  clients,
  practiceTeam = [],
  subCapabilitiesGrouped = [],
  initialCapabilities = [],
  initialData,
  action,
  submitLabel,
  externalStage,
  onExternalStageChange: _onExternalStageChange,
  onDirtyChange,
  onCancel,
  beforeActions,
  afterBasicFields,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const mountedRef = useRef(false)

  const hasExternalStage = externalStage !== undefined

  // ── Client ──────────────────────────────────────────────────────────────────
  const existingClient = initialData ? clients.includes(initialData.client) : false
  const [clientMode, setClientMode] = useState<'select' | 'new'>(
    initialData && !existingClient ? 'new' : 'select'
  )
  const [clientSelect, setClientSelect] = useState(
    initialData && existingClient ? initialData.client : (clients[0] ?? '')
  )
  const [clientNew, setClientNew] = useState(
    initialData && !existingClient ? initialData.client : ''
  )

  // ── Basic fields ─────────────────────────────────────────────────────────────
  const [name, setName] = useState(initialData?.name ?? '')
  const [location, setLocation] = useState<string>(initialData?.location ?? MARKETS[0])
  const [internalStage, setInternalStage] = useState<string>(initialData?.stage ?? ALL_STAGES[0])
  const stage = hasExternalStage ? externalStage : internalStage

  const [probPct, setProbPct] = useState(String(initialData?.estimatedProbabilityPct ?? 50))
  const [practiceSharePct, setPracticeSharePct] = useState(String(initialData?.practiceRevenueSharePct ?? 100))
  const [competitor, setCompetitor] = useState(initialData?.likelyCompetitor ?? '')
  const [bdResource, setBdResource] = useState(initialData?.assignedBDResource ?? '')
  const [notes, setNotes] = useState(initialData?.notes ?? '')
  const [rfpReleaseDate, setRfpReleaseDate] = useState(initialData?.rfpReleaseDate ?? '')
  const [rfpSubmissionDate, setRfpSubmissionDate] = useState(initialData?.rfpSubmissionDate ?? '')
  const [rfpDocumentLink, setRfpDocumentLink] = useState(initialData?.rfpDocumentLink ?? '')
  const [proposalCommercialLink, setProposalCommercialLink] = useState(initialData?.proposalCommercialLink ?? '')
  const [proposalTechnicalLink, setProposalTechnicalLink] = useState(initialData?.proposalTechnicalLink ?? '')

  // Bid team — only used in create mode (no initialData); edit mode uses OpportunityTeamEditor via beforeActions
  const [pendingBidTeam, setPendingBidTeam] = useState<PendingTeamEntry[]>([])

  // Capability tags — used in both create and edit modes
  const [pendingCapabilities, setPendingCapabilities] = useState<CapabilityTagEntry[]>(initialCapabilities)

  const probNum = Math.min(100, Math.max(0, Number(probPct) || 0))
  const probCategory = calcProbabilityCategory(probNum)
  const isProbLocked = stage in EXIT_STAGE_PROB

  const [showProbLocked, setShowProbLocked] = useState(false)
  const probLockedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Auto-set probability when stage changes to an exit outcome
  useEffect(() => {
    const forced = EXIT_STAGE_PROB[stage]
    if (forced !== undefined) {
      setProbPct(String(forced))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage])

  // ── Revenue ──────────────────────────────────────────────────────────────────
  const [schedule, setSchedule] = useState<ScheduleRow[]>(() => buildInitialSchedule(initialData))
  const [hasVariable, setHasVariable] = useState(
    (initialData?.revenue.variable.schedule.length ?? 0) > 0 ||
    !!initialData?.revenue.variable.successMetric
  )
  const [successMetric, setSuccessMetric] = useState(initialData?.revenue.variable.successMetric ?? '')

  // ── Dirty tracking ───────────────────────────────────────────────────────────
  // Reset mountedRef on cleanup so StrictMode double-invocation is handled correctly
  useEffect(() => {
    return () => { mountedRef.current = false }
  }, [])

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      return
    }
    onDirtyChange?.(true)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, clientSelect, clientNew, clientMode, location, internalStage, probPct, practiceSharePct,
      competitor, bdResource, notes, schedule, successMetric, hasVariable, rfpReleaseDate, rfpSubmissionDate,
      rfpDocumentLink, proposalCommercialLink, proposalTechnicalLink])

  // ── Revenue computed values ──────────────────────────────────────────────────
  const totalFixed = schedule.reduce((s, r) => s + (Number(r.fixed) || 0), 0)
  const totalVariable = hasVariable
    ? schedule.reduce((s, r) => s + (Number(r.variable) || 0), 0)
    : 0
  const grandTotal = totalFixed + totalVariable

  function addRow() {
    const lastYear = schedule.length > 0
      ? Number(schedule[schedule.length - 1].year)
      : new Date().getFullYear()
    setSchedule([...schedule, { year: String(lastYear + 1), fixed: '', variable: '' }])
  }

  function removeRow(i: number) {
    setSchedule(schedule.filter((_, idx) => idx !== i))
  }

  function updateRow(i: number, patch: Partial<ScheduleRow>) {
    setSchedule(prev => prev.map((r, idx) => idx === i ? { ...r, ...patch } : r))
  }

  // ── Validation ───────────────────────────────────────────────────────────────
  function validate(): Record<string, string> {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = 'Project name is required'
    const clientVal = clientMode === 'select' ? clientSelect : clientNew.trim()
    if (!clientVal) e.client = 'Client is required'
    if (clientMode === 'new' && !clientNew.trim()) e.client = 'Enter the new client name'
    if (!isProbLocked && (!probPct || Number(probPct) < 0 || Number(probPct) > 100)) e.probPct = 'Enter a value between 0 and 100'
    if (!practiceSharePct || Number(practiceSharePct) <= 0 || Number(practiceSharePct) > 100) e.practiceSharePct = 'Enter a value between 1 and 100'
    if (schedule.length === 0) e.schedule = 'Add at least one year'
    schedule.forEach((row, i) => {
      const hasFixed = row.fixed && Number(row.fixed) > 0
      const hasVariableAmt = hasVariable && row.variable && Number(row.variable) > 0
      if (!row.year || (!hasFixed && !hasVariableAmt)) {
        e[`row_${i}`] = 'Fill in year and at least one revenue amount'
      }
    })
    return e
  }

  // ── Submit ───────────────────────────────────────────────────────────────────
  function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault()
    const e = validate()
    if (Object.keys(e).length > 0) { setErrors(e); return }
    setErrors({})

    const clientVal = clientMode === 'select' ? clientSelect : clientNew.trim()
    const fixedParsed = schedule
      .filter(r => r.year && r.fixed)
      .map(r => ({ year: Number(r.year), amountUSD: Number(r.fixed) }))
    const variableParsed = hasVariable
      ? schedule.filter(r => r.year && r.variable).map(r => ({ year: Number(r.year), amountUSD: Number(r.variable) }))
      : []

    const data: ProjectFormData = {
      name: name.trim(),
      client: clientVal,
      location,
      stage,
      estimatedProbabilityPct: probNum,
      probabilityCategory: probCategory,
      practiceRevenueSharePct: Number(practiceSharePct),
      revenueFixed: fixedParsed,
      revenueVariableSchedule: variableParsed,
      revenueVariableSuccessMetric: hasVariable ? successMetric.trim() : '',
      likelyCompetitor: competitor.trim(),
      assignedBdResource: bdResource.trim(),
      notes: notes,
      rfpReleaseDate: rfpReleaseDate,
      rfpSubmissionDate: rfpSubmissionDate,
      rfpDocumentLink: rfpDocumentLink,
      proposalCommercialLink: proposalCommercialLink,
      proposalTechnicalLink: proposalTechnicalLink,
      pendingBidTeam: !initialData ? pendingBidTeam : undefined,
      pendingCapabilities,
    }

    startTransition(async () => {
      try {
        await action(data)
        onDirtyChange?.(false)
      } catch (err) {
        if (err instanceof Error && err.message !== 'NEXT_REDIRECT') {
          setErrors({ _form: err.message })
        }
      }
    })
  }

  function handleCancel() {
    if (onCancel) onCancel()
    else router.back()
  }

  function handleProbLockedClick() {
    setShowProbLocked(true)
    if (probLockedTimerRef.current) clearTimeout(probLockedTimerRef.current)
    probLockedTimerRef.current = setTimeout(() => setShowProbLocked(false), 3500)
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {errors._form && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {errors._form}
        </div>
      )}

      {/* Project Details + Probability */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Section title="Project Details" icon={<Briefcase size={15} weight="bold" />}>
          <Field label="Project name" error={errors.name} required>
            <Input value={name} onChange={setName} placeholder="e.g. MOH Digital Strategy" hasError={!!errors.name} />
          </Field>

          <Field label="Client" error={errors.client} required>
            {clientMode === 'select' ? (
              <div className="flex gap-2">
                <select
                  value={clientSelect}
                  onChange={(e) => setClientSelect(e.target.value)}
                  className={cn(inputCls, 'flex-1')}
                >
                  {clients.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => { setClientMode('new'); setClientNew('') }}
                  className="shrink-0 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-violet-600 font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  + New client
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  autoFocus
                  value={clientNew}
                  onChange={(e) => setClientNew(e.target.value)}
                  placeholder="Enter new client name"
                  className={cn(inputCls, 'flex-1', errors.client && 'border-red-300 focus:ring-red-500/20 focus:border-red-300')}
                />
                {clients.length > 0 && (
                  <button
                    type="button"
                    onClick={() => { setClientMode('select'); setClientSelect(clients[0]) }}
                    className="shrink-0 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-500 hover:bg-slate-50 transition-colors"
                  >
                    Pick existing
                  </button>
                )}
              </div>
            )}
          </Field>

          {hasExternalStage ? (
            <Field label="Market">
              <SelectField value={location} onChange={setLocation} options={MARKETS} />
            </Field>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Market">
                <SelectField value={location} onChange={setLocation} options={MARKETS} />
              </Field>
              <Field label="Stage">
                <SelectField value={internalStage} onChange={setInternalStage} options={ALL_STAGES} />
              </Field>
            </div>
          )}
        </Section>

        <Section title="Probability" icon={<Percent size={15} weight="bold" />}>
          <Field label="Estimated probability (%)" error={errors.probPct} required>
            {isProbLocked ? (
              <div onClick={handleProbLockedClick} className="cursor-not-allowed">
                <input
                  type="number"
                  value={probPct}
                  readOnly
                  className={cn(inputCls, 'bg-slate-50 text-slate-400 cursor-not-allowed pointer-events-none')}
                />
              </div>
            ) : (
              <Input
                type="number"
                value={probPct}
                onChange={setProbPct}
                min="0"
                max="100"
                placeholder="50"
                hasError={!!errors.probPct}
              />
            )}
          </Field>
          <div>
            <p className="text-xs font-medium text-slate-600 mb-1.5">Probability category</p>
            <div className={cn('inline-flex items-center px-3 py-1.5 rounded-lg border text-xs font-semibold',
              PROB_CONFIG[probCategory].bgColor, PROB_CONFIG[probCategory].textColor, PROB_CONFIG[probCategory].borderColor)}>
              {PROB_CONFIG[probCategory].label}
            </div>
            {isProbLocked ? (
              <p className="text-xs text-slate-400 mt-1.5">
                Automatically set — probability is fixed for <span className="font-medium text-slate-500">{stage}</span> opportunities.
              </p>
            ) : (
              <p className="text-xs text-slate-400 mt-1.5">
                Auto-calculated: &lt;30% Low · 30–69% Moderate · 70–99% High · 100% Confirmed
              </p>
            )}
            {showProbLocked && (
              <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 transition-opacity">
                <span className="text-amber-700 text-xs leading-relaxed">
                  Probability cannot be edited for <span className="font-semibold">{stage}</span> opportunities — it is automatically set.
                </span>
              </div>
            )}
          </div>
        </Section>
      </div>

      {afterBasicFields}

      {/* Revenue */}
      <Section title="Revenue" icon={<CurrencyDollar size={15} weight="bold" />}>
        <div className="max-w-xs">
          <Field label="Practice revenue share (%)" error={errors.practiceSharePct} required>
            <Input type="number" value={practiceSharePct} onChange={setPracticeSharePct} min="1" max="100" placeholder="100" hasError={!!errors.practiceSharePct} />
          </Field>
        </div>

        {/* ── Column headers — same grid as rows ── */}
        <div className="grid items-end gap-3 pb-1" style={{ gridTemplateColumns: ROW_GRID }}>
          <p className="text-xs text-slate-400">Year</p>
          <p className="text-xs font-semibold text-slate-600">
            Fixed revenue <span className="font-normal text-slate-400">(USD)</span>
          </p>
          <p className="text-xs text-slate-400">Practice fixed</p>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-600">
              Variable <span className="font-normal text-slate-400">(USD)</span>
            </p>
            <label className="flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={hasVariable}
                onChange={(e) => setHasVariable(e.target.checked)}
                className="rounded"
              />
              Enabled
            </label>
          </div>
          <p className="text-xs text-slate-400">Practice var.</p>
          <p className="text-xs text-slate-400 text-right pr-1">Total</p>
          <span />
        </div>

        {/* ── Data rows ── */}
        {errors.schedule && <p className="text-xs text-red-600">{errors.schedule}</p>}
        <div className="space-y-2">
          {schedule.map((row, i) => {
            const fixedAmt = Number(row.fixed) || 0
            const variableAmt = Number(row.variable) || 0
            const practiceFixed = Math.round(fixedAmt * (Number(practiceSharePct) || 0) / 100)
            const practiceVariable = Math.round(variableAmt * (Number(practiceSharePct) || 0) / 100)
            const rowTotal = fixedAmt + (hasVariable ? variableAmt : 0)
            return (
              <div key={i} className="space-y-0.5">
                <div className="grid items-center gap-3" style={{ gridTemplateColumns: ROW_GRID }}>
                  {/* Year */}
                  <input
                    type="number"
                    value={row.year}
                    onChange={(e) => updateRow(i, { year: e.target.value })}
                    placeholder="Year"
                    className={cn(inputCls, errors[`row_${i}`] && 'border-red-300')}
                  />
                  {/* Fixed amount */}
                  <FormattedAmountInput
                    value={row.fixed}
                    onChange={(v) => updateRow(i, { fixed: v })}
                    placeholder="e.g. 500,000"
                    hasError={!!errors[`row_${i}`]}
                  />
                  {/* Practice fixed (auto-calculated) */}
                  <p className={cn('text-xs tabular-nums', practiceFixed > 0 ? 'text-slate-400' : 'text-slate-200')}>
                    {practiceFixed > 0 ? formatCurrencyOrDash(practiceFixed) : '—'}
                  </p>
                  {/* Variable amount or placeholder */}
                  {hasVariable ? (
                    <FormattedAmountInput
                      value={row.variable}
                      onChange={(v) => updateRow(i, { variable: v })}
                      placeholder="e.g. 200,000"
                    />
                  ) : (
                    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 h-[34px]" />
                  )}
                  {/* Practice variable (auto-calculated) */}
                  <p className={cn('text-xs tabular-nums', hasVariable && practiceVariable > 0 ? 'text-slate-400' : 'text-slate-200')}>
                    {hasVariable && practiceVariable > 0 ? formatCurrencyOrDash(practiceVariable) : '—'}
                  </p>
                  {/* Row total */}
                  <p className={cn(
                    'text-sm font-semibold tabular-nums text-right pr-1',
                    rowTotal > 0 ? 'text-slate-800' : 'text-slate-300'
                  )}>
                    {formatCurrencyOrDash(rowTotal)}
                  </p>
                  {/* Delete */}
                  <button
                    type="button"
                    onClick={() => removeRow(i)}
                    disabled={schedule.length <= 1}
                    className="flex items-center justify-center p-1 text-slate-300 hover:text-red-400 disabled:opacity-20 transition-colors"
                  >
                    <Trash size={14} />
                  </button>
                </div>
                {errors[`row_${i}`] && (
                  <p className="text-xs text-red-600 pl-[88px]">{errors[`row_${i}`]}</p>
                )}
              </div>
            )
          })}
        </div>

        {/* Add year */}
        <button
          type="button"
          onClick={addRow}
          className="flex items-center gap-1.5 text-xs text-violet-600 hover:text-indigo-700 font-medium"
        >
          <Plus size={12} weight="bold" /> Add year
        </button>

        {/* Success metric — aligned under the Variable column */}
        {hasVariable && (
          <div className="grid gap-3 pt-1" style={{ gridTemplateColumns: ROW_GRID }}>
            <span />{/* year spacer */}
            <span />{/* fixed spacer */}
            <span />{/* practice-fixed spacer */}
            <Field label="Success metric">
              <Input
                value={successMetric}
                onChange={setSuccessMetric}
                placeholder="e.g. Sales growth >15% in target accounts"
              />
            </Field>
            <span />
            <span />
            <span />
          </div>
        )}

        {/* ── Footer totals — same grid so columns align ── */}
        <div className="grid gap-3 pt-4 border-t border-slate-100" style={{ gridTemplateColumns: ROW_GRID }}>
          <span />{/* year spacer */}
          <div>
            <p className="text-xs text-slate-400 mb-0.5">Fixed total</p>
            <p className="text-sm font-bold text-slate-700 tabular-nums">{formatCurrencyOrDash(totalFixed)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 mb-0.5">Practice fixed</p>
            <p className="text-sm font-semibold text-slate-500 tabular-nums">
              {formatCurrencyOrDash(Math.round(totalFixed * (Number(practiceSharePct) || 0) / 100))}
            </p>
          </div>
          <div>
            {hasVariable ? (
              <>
                <p className="text-xs text-slate-400 mb-0.5">Variable total</p>
                <p className="text-sm font-bold text-slate-700 tabular-nums">{formatCurrencyOrDash(totalVariable)}</p>
              </>
            ) : <span />}
          </div>
          <div>
            {hasVariable ? (
              <>
                <p className="text-xs text-slate-400 mb-0.5">Practice variable</p>
                <p className="text-sm font-semibold text-slate-500 tabular-nums">
                  {formatCurrencyOrDash(Math.round(totalVariable * (Number(practiceSharePct) || 0) / 100))}
                </p>
              </>
            ) : <span />}
          </div>
          <div className="text-right pr-1">
            <p className="text-xs text-slate-400 mb-0.5">Total project value</p>
            <p className="text-base font-bold text-slate-900 tabular-nums">{formatCurrencyOrDash(grandTotal)}</p>
            <p className="text-xs text-slate-400 tabular-nums mt-0.5">
              Practice: {formatCurrencyOrDash(Math.round(grandTotal * (Number(practiceSharePct) || 0) / 100))}
            </p>
          </div>
          <span />
        </div>
      </Section>

      {/* Additional Details */}
      <Section title="Additional Details" icon={<Info size={15} weight="bold" />}>
        <p className="text-xs text-slate-400 -mt-1">Optional fields</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="RfP Release Date">
            <Input type="date" value={rfpReleaseDate} onChange={setRfpReleaseDate} />
          </Field>
          <Field label="RfP Submission Date">
            <Input type="date" value={rfpSubmissionDate} onChange={setRfpSubmissionDate} />
          </Field>
        </div>
        <Field label="Likely competitor">
          <Input value={competitor} onChange={setCompetitor} placeholder="e.g. Acme, Globex" />
        </Field>
      </Section>

      {/* Documents */}
      {stage !== 'Exploratory Discussions' && (
        <Section title="Documents" icon={<Link size={15} weight="bold" />}>
          <p className="text-xs text-slate-400 -mt-1">SharePoint links to key documents for this opportunity</p>

          {/* RfP */}
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">RfP</p>
            <Field label="RfP document">
              <Input
                value={rfpDocumentLink}
                onChange={setRfpDocumentLink}
                placeholder="https://..."
              />
            </Field>
          </div>

          {/* Submitted proposals — only from Proposal Submitted onwards */}
          {(stage === 'Proposal Submitted' || stage === 'Invited to Pitch' ||
            stage === 'Project Won' || stage === 'Project Lost' || stage === 'RfP Delayed/Cancelled') && (
            <div className="pt-4 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Submitted proposals</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Commercial proposal">
                  <Input
                    value={proposalCommercialLink}
                    onChange={setProposalCommercialLink}
                    placeholder="https://..."
                  />
                </Field>
                <Field label="Technical proposal">
                  <Input
                    value={proposalTechnicalLink}
                    onChange={setProposalTechnicalLink}
                    placeholder="https://..."
                  />
                </Field>
              </div>
            </div>
          )}
        </Section>
      )}

      {/* Bid Team — beforeActions in edit mode (live mutations), inline pending editor in create mode */}
      {beforeActions ?? (
        !initialData && (
          <OpportunityTeamEditor
            allMembers={practiceTeam}
            pendingEntries={pendingBidTeam}
            onPendingChange={setPendingBidTeam}
          />
        )
      )}

      {/* Capabilities */}
      {subCapabilitiesGrouped.length > 0 && (
        <Section title="Capabilities" icon={<Star size={15} weight="bold" />}>
          <p className="text-xs text-slate-400 -mt-1">Tag this opportunity with relevant service line offerings</p>
          <CapabilityMultiSelect
            grouped={subCapabilitiesGrouped}
            selected={pendingCapabilities}
            onChange={setPendingCapabilities}
          />
          {pendingCapabilities.length > 0 && !pendingCapabilities.some((e) => e.isPrimary) && (
            <p className="text-xs text-amber-600">
              Tip: mark one tag as primary using the <Star size={10} className="inline" weight="fill" /> icon
            </p>
          )}
        </Section>
      )}

      {/* Notes */}
      <Section title="Notes" icon={<Note size={15} weight="bold" />}>
        <p className="text-xs text-slate-400 -mt-1">Context, background, next steps — anything relevant to this opportunity</p>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add free-form notes here…"
          rows={6}
          className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2.5 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 transition-colors resize-y leading-relaxed"
        />
      </Section>

      {/* Actions */}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={isPending}
          className="px-5 py-2 rounded-lg bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 disabled:opacity-60 transition-colors"
        >
          {isPending ? 'Saving…' : submitLabel}
        </button>
        <button
          type="button"
          onClick={handleCancel}
          className="px-5 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

// ── UI helpers ────────────────────────────────────────────────────────────────

const inputCls =
  'text-sm border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 w-full transition-colors'

function Input({
  value, onChange, type = 'text', placeholder, required, min, max, hasError,
}: {
  value: string
  onChange: (v: string) => void
  type?: string
  placeholder?: string
  required?: boolean
  min?: string
  max?: string
  hasError?: boolean
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      min={min}
      max={max}
      className={cn(inputCls, hasError && 'border-red-300 focus:ring-red-500/20 focus:border-red-300')}
    />
  )
}

function FormattedAmountInput({
  value, onChange, placeholder, hasError,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  hasError?: boolean
}) {
  const [focused, setFocused] = useState(false)
  const displayValue = focused ? value : (value ? Number(value).toLocaleString('en-US') : '')
  return (
    <input
      type="text"
      inputMode="numeric"
      value={displayValue}
      placeholder={placeholder}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, ''))}
      className={cn(inputCls, hasError && 'border-red-300 focus:ring-red-500/20 focus:border-red-300')}
    />
  )
}

function SelectField<T extends string>({
  value, onChange, options,
}: {
  value: string
  onChange: (v: string) => void
  options: readonly T[]
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

function Field({ label, required, error, hint, children }: { label: string; required?: boolean; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-slate-600">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-slate-400">{hint}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}

function Section({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] p-5 space-y-4">
      <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
        {icon && <span className="text-violet-400 shrink-0">{icon}</span>}
        <p className="text-sm font-semibold text-slate-800">{title}</p>
      </div>
      {children}
    </div>
  )
}
