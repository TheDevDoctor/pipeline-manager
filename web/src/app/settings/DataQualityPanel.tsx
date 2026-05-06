'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Heartbeat,
  ArrowsClockwise,
  CheckCircle,
  Warning,
  XCircle,
  Info,
  User,
  Buildings,
  Briefcase,
  Users,
  Sparkle,
  ArrowRight,
  CaretRight,
} from '@phosphor-icons/react'
import { Card, CardHeader } from '@/components/ui/Card'
import { runDataQualityCheck } from './actions'
import type { DataQualityReport, DataQualityIssue, IssueSeverity, IssueEntityType } from '@/lib/data/data-quality'

type GroupMode = 'person' | 'type'

// ── Severity config ────────────────────────────────────────────────────────

const SEVERITY_CONFIG: Record<
  IssueSeverity,
  { label: string; dotClass: string; rowClass: string; icon: React.ReactNode; chipClass: string }
> = {
  critical: {
    label: 'Critical',
    dotClass: 'bg-rose-500',
    rowClass: 'bg-rose-50/60',
    chipClass: 'bg-rose-100 text-rose-700',
    icon: <XCircle size={13} weight="fill" className="text-rose-500" />,
  },
  warning: {
    label: 'Warning',
    dotClass: 'bg-amber-400',
    rowClass: 'bg-amber-50/60',
    chipClass: 'bg-amber-100 text-amber-700',
    icon: <Warning size={13} weight="fill" className="text-amber-500" />,
  },
  info: {
    label: 'Info',
    dotClass: 'bg-blue-400',
    rowClass: '',
    chipClass: 'bg-blue-100 text-blue-600',
    icon: <Info size={13} weight="fill" className="text-blue-400" />,
  },
}

const SEVERITY_ORDER: IssueSeverity[] = ['critical', 'warning', 'info']

// ── Entity config ──────────────────────────────────────────────────────────

const ENTITY_CONFIG: Record<IssueEntityType, { label: string; icon: React.ReactNode }> = {
  pipeline: { label: 'Pipeline', icon: <Briefcase size={12} /> },
  project: { label: 'Project', icon: <Briefcase size={12} /> },
  team: { label: 'Team', icon: <Users size={12} /> },
  client: { label: 'Client', icon: <Buildings size={12} /> },
  capability: { label: 'Capability', icon: <Sparkle size={12} /> },
}

const ENTITY_ORDER: IssueEntityType[] = ['pipeline', 'project', 'team', 'client', 'capability']

// ── Helpers ────────────────────────────────────────────────────────────────

function sortBySeverity(issues: DataQualityIssue[]): DataQualityIssue[] {
  return [...issues].sort(
    (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity)
  )
}

function groupByPerson(issues: DataQualityIssue[]): Map<string, DataQualityIssue[]> {
  const map = new Map<string, DataQualityIssue[]>()
  for (const issue of issues) {
    const existing = map.get(issue.responsiblePerson) ?? []
    existing.push(issue)
    map.set(issue.responsiblePerson, existing)
  }
  return new Map(
    [...map.entries()].sort(([, a], [, b]) => {
      const critA = a.filter((i) => i.severity === 'critical').length
      const critB = b.filter((i) => i.severity === 'critical').length
      if (critB !== critA) return critB - critA
      const warnA = a.filter((i) => i.severity === 'warning').length
      const warnB = b.filter((i) => i.severity === 'warning').length
      return warnB - warnA
    })
  )
}

function groupByType(issues: DataQualityIssue[]): Map<IssueEntityType, DataQualityIssue[]> {
  const map = new Map<IssueEntityType, DataQualityIssue[]>()
  for (const issue of issues) {
    const existing = map.get(issue.entityType) ?? []
    existing.push(issue)
    map.set(issue.entityType, existing)
  }
  return map
}

// ── Sub-components ─────────────────────────────────────────────────────────

function IssueRow({
  issue,
  showEntityBadge,
}: {
  issue: DataQualityIssue
  showEntityBadge: boolean
}) {
  const sev = SEVERITY_CONFIG[issue.severity]
  const ent = ENTITY_CONFIG[issue.entityType]
  const editUrl = `${issue.editUrl}?returnTo=%2Fsettings`

  return (
    <div
      className={`flex items-start gap-3 px-3 py-2.5 rounded-lg border border-slate-100 ${sev.rowClass}`}
    >
      <span className="mt-0.5 shrink-0">{sev.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-800 truncate">{issue.entityName}</span>
          {showEntityBadge && (
            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-medium">
              {ent.icon}
              {ent.label}
            </span>
          )}
        </div>
        <p className="text-xs text-slate-700 mt-0.5">{issue.issue}</p>
        <p className="text-[11px] text-slate-500 mt-0.5">{issue.detail}</p>
      </div>
      <Link
        href={editUrl}
        className="shrink-0 flex items-center gap-1 text-[11px] text-violet-600 hover:text-violet-700 font-medium mt-0.5 whitespace-nowrap"
      >
        Edit
        <ArrowRight size={10} weight="bold" />
      </Link>
    </div>
  )
}

function SeverityChips({ issues }: { issues: DataQualityIssue[] }) {
  const critical = issues.filter((i) => i.severity === 'critical').length
  const warning = issues.filter((i) => i.severity === 'warning').length
  const info = issues.filter((i) => i.severity === 'info').length

  return (
    <div className="flex items-center gap-1.5 ml-2">
      {critical > 0 && (
        <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-rose-100 text-rose-700">
          <XCircle size={10} weight="fill" />
          {critical}
        </span>
      )}
      {warning > 0 && (
        <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-amber-100 text-amber-700">
          <Warning size={10} weight="fill" />
          {warning}
        </span>
      )}
      {info > 0 && (
        <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-blue-100 text-blue-600">
          <Info size={10} weight="fill" />
          {info}
        </span>
      )}
    </div>
  )
}

function SummaryStrip({ issues }: { issues: DataQualityIssue[] }) {
  const critical = issues.filter((i) => i.severity === 'critical').length
  const warning = issues.filter((i) => i.severity === 'warning').length
  const info = issues.filter((i) => i.severity === 'info').length

  return (
    <div className="flex items-center gap-4 text-xs">
      {critical > 0 && (
        <span className="flex items-center gap-1.5 text-rose-600 font-medium">
          <XCircle size={13} weight="fill" />
          {critical} critical
        </span>
      )}
      {warning > 0 && (
        <span className="flex items-center gap-1.5 text-amber-600 font-medium">
          <Warning size={13} weight="fill" />
          {warning} {warning === 1 ? 'warning' : 'warnings'}
        </span>
      )}
      {info > 0 && (
        <span className="flex items-center gap-1.5 text-blue-500 font-medium">
          <Info size={13} weight="fill" />
          {info} info
        </span>
      )}
    </div>
  )
}

// ── Accordion group ─────────────────────────────────────────────────────────

function AccordionGroup({
  label,
  icon,
  issues,
  showEntityBadge,
  defaultOpen = false,
}: {
  label: string
  icon: React.ReactNode
  issues: DataQualityIssue[]
  showEntityBadge: boolean
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className="border border-slate-200/60 rounded-xl overflow-hidden bg-white">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2.5 px-4 py-3 hover:bg-slate-50 transition-colors text-left"
      >
        <span
          className={`text-slate-400 shrink-0 transition-transform duration-150 ${open ? 'rotate-90' : ''}`}
        >
          <CaretRight size={11} weight="bold" />
        </span>
        <span className="text-slate-400 shrink-0">{icon}</span>
        <span className="text-sm font-semibold text-slate-800 flex-1 truncate">{label}</span>
        <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full font-medium shrink-0">
          {issues.length}
        </span>
        <SeverityChips issues={issues} />
      </button>

      {open && (
        <div className="border-t border-slate-100 p-3 space-y-1.5 bg-slate-50/30">
          {sortBySeverity(issues).map((issue, i) => (
            <IssueRow
              key={`${issue.entityId}-${issue.issue}-${i}`}
              issue={issue}
              showEntityBadge={showEntityBadge}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────

const SESSION_KEY = 'dq_report'

export function DataQualityPanel() {
  const [loading, setLoading] = useState(false)
  const [report, setReport] = useState<DataQualityReport | null>(null)
  const [groupMode, setGroupMode] = useState<GroupMode>('person')

  // Restore cached report on mount (survives navigation away and back)
  useEffect(() => {
    try {
      const cached = sessionStorage.getItem(SESSION_KEY)
      if (cached) setReport(JSON.parse(cached))
    } catch {
      // sessionStorage unavailable or corrupt — start fresh
    }
  }, [])

  async function handleRun() {
    setLoading(true)
    try {
      const result = await runDataQualityCheck()
      setReport(result)
      try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(result)) } catch { /* ignore */ }
    } finally {
      setLoading(false)
    }
  }

  const hasIssues = report && report.issues.length > 0

  const runButton = (
    <button
      onClick={handleRun}
      disabled={loading}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
        bg-violet-600 text-white hover:bg-violet-700 active:bg-violet-800
        disabled:opacity-40 disabled:cursor-not-allowed
        transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500/20"
    >
      <span className={loading ? 'animate-spin' : ''}>
        <ArrowsClockwise size={13} weight="bold" />
      </span>
      {loading ? 'Scanning…' : report ? 'Re-scan' : 'Run health check'}
    </button>
  )

  return (
    <Card>
      <CardHeader
        icon={<Heartbeat size={15} weight="bold" />}
        title="Data Health"
        meta={runButton}
      />

      {!report && !loading && (
        <p className="mt-3 text-xs text-slate-500">
          Scan the database for missing or incomplete data — revenue, team assignments, delivery
          records, and more. Results are grouped by the person responsible for each fix.
        </p>
      )}

      {loading && (
        <p className="mt-3 text-xs text-slate-400 italic">Scanning all records…</p>
      )}

      {report && (
        <div className="mt-4">
          {/* Summary + toggle row */}
          <div className="flex items-center justify-between gap-4 flex-wrap">
            {hasIssues ? (
              <SummaryStrip issues={report.issues} />
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
                <CheckCircle size={13} weight="fill" />
                All checks passed
              </span>
            )}

            {hasIssues && (
              <div className="flex items-center rounded-lg border border-slate-200 overflow-hidden text-[11px] font-medium">
                <button
                  onClick={() => setGroupMode('person')}
                  className={`px-2.5 py-1.5 transition-colors ${
                    groupMode === 'person'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  By Person
                </button>
                <button
                  onClick={() => setGroupMode('type')}
                  className={`px-2.5 py-1.5 transition-colors border-l border-slate-200 ${
                    groupMode === 'type'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  By Type
                </button>
              </div>
            )}
          </div>

          {/* Accordion issue list */}
          {hasIssues && (
            <div className="mt-4">
              {groupMode === 'person' ? (
                <PersonView issues={report.issues} />
              ) : (
                <TypeView issues={report.issues} />
              )}
            </div>
          )}

          <p className="mt-3 text-[11px] text-slate-400" suppressHydrationWarning>
            Last scanned:{' '}
            {new Date(report.generatedAt).toLocaleString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
      )}
    </Card>
  )
}

// ── View sub-components ────────────────────────────────────────────────────

function PersonView({ issues }: { issues: DataQualityIssue[] }) {
  const grouped = groupByPerson(issues)
  return (
    <div className="space-y-2">
      {[...grouped.entries()].map(([person, personIssues]) => (
        <AccordionGroup
          key={person}
          label={person}
          icon={<User size={13} />}
          issues={personIssues}
          showEntityBadge
          defaultOpen={personIssues.some((i) => i.severity === 'critical')}
        />
      ))}
    </div>
  )
}

function TypeView({ issues }: { issues: DataQualityIssue[] }) {
  const grouped = groupByType(issues)
  return (
    <div className="space-y-2">
      {ENTITY_ORDER.filter((type) => grouped.has(type)).map((type) => {
        const typeIssues = grouped.get(type)!
        const ent = ENTITY_CONFIG[type]
        return (
          <AccordionGroup
            key={type}
            label={ent.label}
            icon={ent.icon}
            issues={typeIssues}
            showEntityBadge={false}
            defaultOpen={typeIssues.some((i) => i.severity === 'critical')}
          />
        )
      })}
    </div>
  )
}
