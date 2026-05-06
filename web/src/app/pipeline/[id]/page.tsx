import { getProjectById } from '@/lib/data/pipeline'
import { getOpportunityTeam } from '@/lib/data/team'
import { getProjectCapabilities } from '@/lib/data/capabilities'
import { notFound } from 'next/navigation'
import { formatCurrency, formatPercent } from '@/lib/utils/formatting'
import Link from 'next/link'
import {
  ArrowLeft, PencilSimple,
  Percent, CurrencyDollar, Info, Note, Flag, Star, Link as LinkIcon,
} from '@phosphor-icons/react/dist/ssr'
import { ArchiveButton } from '@/components/pipeline/ArchiveButton'
import { OpportunityTeamPanel } from '@/components/pipeline/OpportunityTeamPanel'
import { cn, safeReturnUrl } from '@/lib/utils/cn'
import type { PipelineStage } from '@/lib/types/pipeline'
import { ACTIVE_STAGES, ACTIVE_STAGE_SHORT, PROB_CONFIG } from '@/lib/constants/pipeline'

// ── Stage config (page-specific) ───────────────────────────────────────────────

const EXIT_STAGES: { value: PipelineStage; label: string; on: string; barColor: string }[] = [
  { value: 'Project Won',            label: 'Won',     on: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200', barColor: 'bg-emerald-400' },
  { value: 'Project Lost',           label: 'Lost',    on: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',          barColor: 'bg-rose-300'    },
  { value: 'RfP Delayed/Cancelled',  label: 'Delayed', on: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200',    barColor: 'bg-orange-300'  },
]

const OUTCOME_STAGES = new Set<PipelineStage>(['Project Won', 'Project Lost', 'RfP Delayed/Cancelled'])

const ROW_GRID = '72px 1fr 1fr 1fr 1fr 120px'

// ── Helpers ───────────────────────────────────────────────────────────────────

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

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function OpportunityPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ returnTo?: string }>
}) {
  const { id } = await params
  const { returnTo } = await searchParams
  const [project, opportunityTeam, projectCapabilities] = await Promise.all([
    getProjectById(id),
    getOpportunityTeam(id),
    getProjectCapabilities(id),
  ])
  if (!project) notFound()

  const backHref = safeReturnUrl(returnTo, '/pipeline')

  const hasVariable =
    project.revenue.variable.schedule.length > 0 ||
    !!project.revenue.variable.successMetric

  const isActiveStage = ACTIVE_STAGES.includes(project.stage)
  const isOutcomeStage = OUTCOME_STAGES.has(project.stage)
  const activeIdx = ACTIVE_STAGES.indexOf(project.stage)
  const outcomeConfig = EXIT_STAGES.find(s => s.value === project.stage)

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

  const hasExtraDetails = !!(project.likelyCompetitor || project.rfpReleaseDate || project.rfpSubmissionDate)
  const hasDocLinks = !!(project.rfpDocumentLink || project.proposalCommercialLink || project.proposalTechnicalLink)
  const probCfg = PROB_CONFIG[project.probabilityCategory]

  return (
    <div className="space-y-5">

      {/* ── Header ── */}
      <div className="flex items-center gap-3">
        <Link
          href={backHref}
          className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white border border-slate-200/60 transition-colors"
        >
          <ArrowLeft size={16} />
        </Link>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold text-slate-900 truncate">{project.name}</h2>
          <p className="text-sm text-slate-500">{project.client} · {project.location}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <ArchiveButton id={project.id} archived={project.archived} />
          <Link
            href={project.stage === 'Project Won'
              ? `/projects/${project.id}/edit${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`
              : `/pipeline/${project.id}/edit${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition-colors"
          >
            <PencilSimple size={14} />
            Edit
          </Link>
        </div>
      </div>

      {/* ── Row 1: Stage (3fr) + Probability (1fr) ── */}
      <div className="grid grid-cols-1 xl:grid-cols-[3fr_1fr] gap-5 items-start">

        {/* Stage */}
        <Card>
          <CardHeader icon={<Flag size={15} weight="bold" />} title="Stage" />

          {/* Segmented progress bar */}
          <div className="flex gap-1.5 mb-3">
            {ACTIVE_STAGES.map((s, i) => {
              let barClass: string
              if (isOutcomeStage && outcomeConfig) {
                barClass = outcomeConfig.barColor
              } else {
                barClass = i < activeIdx ? 'bg-violet-300'
                         : i === activeIdx ? 'bg-violet-600'
                         : 'bg-slate-100'
              }
              return (
                <div key={s} className="flex-1 flex flex-col gap-2">
                  <div className={cn('h-2 w-full rounded-full', barClass)} />
                  <span className={cn(
                    'text-[11px] font-medium leading-tight',
                    isOutcomeStage              ? 'text-slate-400'
                    : i === activeIdx           ? 'text-slate-800'
                    : i < activeIdx             ? 'text-slate-400'
                    :                             'text-slate-300'
                  )}>
                    {ACTIVE_STAGE_SHORT[s]}
                  </span>
                </div>
              )
            })}
          </div>

          {/* Current stage callout (active stages only) */}
          {isActiveStage && (
            <p className="text-xs text-slate-500 mb-3">
              Currently at <span className="font-semibold text-slate-700">{project.stage}</span>
            </p>
          )}

          {/* Outcome row */}
          <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
            <span className="text-xs font-medium text-slate-400 shrink-0">Outcome</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {EXIT_STAGES.map(s => (
                <span
                  key={s.value}
                  className={cn(
                    'px-2.5 py-1 text-xs font-semibold rounded-lg whitespace-nowrap',
                    s.value === project.stage
                      ? s.on
                      : 'text-slate-300 ring-1 ring-slate-100'
                  )}
                >
                  {s.label}
                </span>
              ))}
            </div>
          </div>
        </Card>

        {/* Probability */}
        <Card>
          <CardHeader icon={<Percent size={15} weight="bold" />} title="Probability" />
          <div className="flex items-end gap-3 mt-1">
            <p className={cn('text-5xl font-bold tracking-tight tabular-nums', probCfg.textColor)}>
              {project.estimatedProbabilityPct}%
            </p>
          </div>
          <div className={cn(
            'inline-flex items-center mt-3 px-2.5 py-1 rounded-lg text-xs font-semibold ring-1',
            probCfg.bgColor, probCfg.textColor, probCfg.ringColor
          )}>
            {probCfg.label}
          </div>
        </Card>

      </div>

      {/* ── Row 2: Revenue + Additional Details ── */}
      <div className="grid grid-cols-1 xl:grid-cols-[2fr_1fr] gap-5 items-stretch">

        {/* Revenue */}
        <Card className="min-w-0 overflow-x-auto">
          <CardHeader
            icon={<CurrencyDollar size={15} weight="bold" />}
            title="Revenue"
            meta={<span className="text-xs font-semibold text-violet-600">{formatPercent(project.practiceRevenueSharePct)} practice share</span>}
          />

          <div className="grid gap-x-3 mb-1" style={{ gridTemplateColumns: ROW_GRID }}>
            {/* Group header row */}
            <div />
            <div className="col-span-2 pb-1.5 border-b border-slate-200 pr-3">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Fixed Revenue</span>
            </div>
            <div className={cn('col-span-2 pb-1.5 border-b pr-3', hasVariable ? 'border-slate-200' : 'border-slate-100')}>
              <span className={cn('text-[10px] font-semibold uppercase tracking-wider', hasVariable ? 'text-slate-400' : 'text-slate-300')}>
                Variable Revenue
              </span>
              {!hasVariable && <span className="text-[10px] italic text-slate-300 ml-1.5">None</span>}
            </div>
            <div />

            {/* Sub-header row */}
            <p className="text-[11px] text-slate-400 pt-2">Year</p>
            <p className="text-[11px] font-semibold text-slate-500 pt-2">Project total</p>
            <p className="text-[11px] font-semibold text-slate-500 pt-2">Practice</p>
            <p className={cn('text-[11px] font-semibold pt-2', hasVariable ? 'text-slate-500' : 'text-slate-300')}>Project total</p>
            <p className={cn('text-[11px] font-semibold pt-2', hasVariable ? 'text-slate-500' : 'text-slate-300')}>Practice</p>
            <p className="text-[11px] text-slate-400 text-right pt-2">Total</p>
          </div>

          <div className="divide-y divide-slate-50">
            {revenueRows.map(row => {
              const practiceFixed    = Math.round(row.fixed    * project.practiceRevenueSharePct / 100)
              const practiceVariable = Math.round(row.variable * project.practiceRevenueSharePct / 100)
              return (
                <div key={row.year} className="grid gap-3 items-center py-3" style={{ gridTemplateColumns: ROW_GRID }}>
                  <span className="text-sm font-semibold text-slate-700">{row.year}</span>
                  <span className="text-sm tabular-nums text-slate-800">
                    {row.fixed > 0 ? formatCurrency(row.fixed) : <span className="text-slate-300">—</span>}
                  </span>
                  <span className="text-sm tabular-nums text-violet-600">
                    {practiceFixed > 0 ? formatCurrency(practiceFixed) : <span className="text-slate-300">—</span>}
                  </span>
                  {hasVariable ? (
                    <span className="text-sm tabular-nums text-slate-800">
                      {row.variable > 0 ? formatCurrency(row.variable) : <span className="text-slate-300">—</span>}
                    </span>
                  ) : (
                    <div className="rounded-lg border border-dashed border-slate-100 bg-slate-50/50 h-[28px]" />
                  )}
                  <span className="text-sm tabular-nums text-violet-600">
                    {hasVariable && practiceVariable > 0 ? formatCurrency(practiceVariable) : <span className="text-slate-300">—</span>}
                  </span>
                  <div className="text-right">
                    <p className={cn('text-sm font-semibold tabular-nums', row.total > 0 ? 'text-slate-900' : 'text-slate-300')}>
                      {row.total > 0 ? formatCurrency(row.total) : '—'}
                    </p>
                    {row.total > 0 && (
                      <p className="text-xs font-semibold text-violet-600 tabular-nums mt-0.5">
                        {formatCurrency(Math.round(row.total * project.practiceRevenueSharePct / 100))} Practice
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="grid gap-3 pt-4 mt-2 border-t border-slate-100" style={{ gridTemplateColumns: ROW_GRID }}>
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
              {hasVariable ? (
                <>
                  <p className="text-xs text-slate-400 mb-1">Variable — project</p>
                  <p className="text-sm font-bold text-slate-700 tabular-nums">{formatCurrency(totalVariable)}</p>
                </>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-100 bg-slate-50/50 h-[44px]" />
              )}
            </div>
            <div>
              {hasVariable ? (
                <>
                  <p className="text-xs text-slate-400 mb-1">Variable — Practice</p>
                  <p className="text-sm font-bold text-violet-600 tabular-nums">
                    {formatCurrency(Math.round(totalVariable * project.practiceRevenueSharePct / 100))}
                  </p>
                </>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-100 bg-slate-50/50 h-[44px]" />
              )}
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400 mb-1">Total project value</p>
              <p className="text-base font-bold text-slate-900 tabular-nums">{formatCurrency(grandTotal)}</p>
              <p className="text-xs font-bold text-violet-600 tabular-nums mt-1">
                {formatCurrency(Math.round(grandTotal * project.practiceRevenueSharePct / 100))} Practice
              </p>
            </div>
          </div>

          {hasVariable && project.revenue.variable.successMetric && (
            <div className="pt-4 mt-2 border-t border-slate-100">
              <p className="text-xs text-slate-400 mb-1">Success metric</p>
              <p className="text-sm text-slate-700">{project.revenue.variable.successMetric}</p>
            </div>
          )}
        </Card>

        {/* Additional Details */}
        {hasExtraDetails ? (
          <Card className="flex flex-col">
            <CardHeader icon={<Info size={15} weight="bold" />} title="Additional Details" />
            <div className="space-y-4 text-sm flex-1">
              {(project.rfpReleaseDate || project.rfpSubmissionDate) && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-slate-400 mb-1">RfP Release Date</p>
                    <p className="text-slate-700 font-medium">
                      {project.rfpReleaseDate
                        ? new Date(project.rfpReleaseDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                        : <span className="text-slate-300">—</span>}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 mb-1">RfP Submission Date</p>
                    <p className="text-slate-700 font-medium">
                      {project.rfpSubmissionDate
                        ? new Date(project.rfpSubmissionDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                        : <span className="text-slate-300">—</span>}
                    </p>
                  </div>
                </div>
              )}
              {project.likelyCompetitor && (
                <div>
                  <p className="text-xs text-slate-400 mb-1">Likely Competitor</p>
                  <p className="text-slate-700 font-medium">{project.likelyCompetitor}</p>
                </div>
              )}
            </div>
          </Card>
        ) : (
          <div />
        )}

      </div>

      {/* ── Documents ── */}
      {hasDocLinks && (
        <Card>
          <CardHeader icon={<LinkIcon size={15} weight="bold" />} title="Documents" />
          <div className="space-y-5">

            {/* RfP */}
            {project.rfpDocumentLink && (
              <div>
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">RfP</p>
                <p className="text-xs text-slate-400 mb-1">RfP document</p>
                <a
                  href={project.rfpDocumentLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-violet-600 hover:text-violet-700 hover:underline break-all font-medium"
                >
                  {project.rfpDocumentLink}
                </a>
              </div>
            )}

            {/* Submitted proposals */}
            {(project.proposalCommercialLink || project.proposalTechnicalLink) && (
              <div className={project.rfpDocumentLink ? 'pt-4 border-t border-slate-100' : ''}>
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-3">Submitted proposals</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-slate-400 mb-1">Commercial proposal</p>
                    {project.proposalCommercialLink ? (
                      <a
                        href={project.proposalCommercialLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-violet-600 hover:text-violet-700 hover:underline break-all font-medium"
                      >
                        {project.proposalCommercialLink}
                      </a>
                    ) : (
                      <span className="text-sm text-slate-300">—</span>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 mb-1">Technical proposal</p>
                    {project.proposalTechnicalLink ? (
                      <a
                        href={project.proposalTechnicalLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-violet-600 hover:text-violet-700 hover:underline break-all font-medium"
                      >
                        {project.proposalTechnicalLink}
                      </a>
                    ) : (
                      <span className="text-sm text-slate-300">—</span>
                    )}
                  </div>
                </div>
              </div>
            )}

          </div>
        </Card>
      )}

      {/* ── Notes ── */}
      {project.notes && (
        <Card>
          <CardHeader icon={<Note size={15} weight="bold" />} title="Notes" />
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{project.notes}</p>
        </Card>
      )}

      {/* ── Capabilities ── */}
      {projectCapabilities.length > 0 && (
        <Card>
          <CardHeader icon={<Star size={15} weight="bold" />} title="Capabilities" />
          <div className="flex flex-wrap gap-1.5">
            {projectCapabilities.map((cap) => (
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
      )}

      {/* ── Bid Team ── */}
      <OpportunityTeamPanel team={opportunityTeam} />

    </div>
  )
}
