'use client'

import { useState } from 'react'
import {
  FileText,
  Lock,
  ArrowClockwise,
  DownloadSimple,
  ChartBar,
  CurrencyDollar,
  Users,
  Buildings,
  Trophy,
  TrendUp,
} from '@phosphor-icons/react'
import { cn } from '@/lib/utils/cn'

// ─── Report catalogue ─────────────────────────────────────────────────────────

type ReportStatus = 'active' | 'coming_soon'

interface ReportDef {
  id: string
  title: string
  description: string
  category: string
  estimatedTime: string
  status: ReportStatus
  apiPath?: string
  filename?: string
}

const REPORT_GROUPS: { label: string; icon: React.ElementType; reports: ReportDef[] }[] = [
  {
    label: 'Pipeline & Business Development',
    icon: ChartBar,
    reports: [
      {
        id: 'weekly-pipeline',
        title: 'Weekly Pipeline Report',
        description:
          'A comprehensive snapshot of the active pipeline, revenue outlook, team allocation, and week-on-week movements. Designed for regional leadership and talent management.',
        category: 'Pipeline & Business Development',
        estimatedTime: '~5 seconds',
        status: 'active',
        apiPath: '/api/reports/weekly-pipeline',
        filename: `Weekly_Pipeline_${new Date().toISOString().slice(0, 10)}.pdf`,
      },
      {
        id: 'monthly-pipeline',
        title: 'Monthly Pipeline Summary',
        description: 'End-of-month snapshot covering pipeline movement, stage transitions, and revenue forecast updates.',
        category: 'Pipeline & Business Development',
        estimatedTime: '~8 seconds',
        status: 'coming_soon',
      },
      {
        id: 'stage-conversion',
        title: 'Stage Conversion Report',
        description: 'Tracks stage-to-stage conversion rates and time-in-stage metrics across the active pipeline.',
        category: 'Pipeline & Business Development',
        estimatedTime: '~6 seconds',
        status: 'coming_soon',
      },
      {
        id: 'opportunity-age',
        title: 'Opportunity Age Report',
        description: 'Highlights stale opportunities and time-since-last-update metrics to support pipeline hygiene.',
        category: 'Pipeline & Business Development',
        estimatedTime: '~4 seconds',
        status: 'coming_soon',
      },
      {
        id: 'win-loss',
        title: 'Win/Loss Analysis',
        description: 'Analyses won vs. lost outcomes by market, client type, and competitor to surface strategic patterns.',
        category: 'Pipeline & Business Development',
        estimatedTime: '~10 seconds',
        status: 'coming_soon',
      },
    ],
  },
  {
    label: 'Revenue & Financial',
    icon: CurrencyDollar,
    reports: [
      {
        id: 'revenue-forecast',
        title: 'Revenue Forecast Report',
        description: 'Probability-adjusted revenue outlook by quarter and year, including fixed and variable components.',
        category: 'Revenue & Financial',
        estimatedTime: '~7 seconds',
        status: 'coming_soon',
      },
      {
        id: 'confirmed-vs-pipeline',
        title: 'Confirmed vs Pipeline Revenue',
        description: 'Side-by-side comparison of confirmed project revenue against pipeline expectations.',
        category: 'Revenue & Financial',
        estimatedTime: '~5 seconds',
        status: 'coming_soon',
      },
      {
        id: 'revenue-by-market',
        title: 'Revenue by Market',
        description: 'Breakdown of total and probability-adjusted revenue across GCC and India markets.',
        category: 'Revenue & Financial',
        estimatedTime: '~5 seconds',
        status: 'coming_soon',
      },
      {
        id: 'revenue-by-capability',
        title: 'Revenue by Capability',
        description: 'Revenue analysis segmented by service line and capability to identify growth areas.',
        category: 'Revenue & Financial',
        estimatedTime: '~6 seconds',
        status: 'coming_soon',
      },
    ],
  },
  {
    label: 'Team & Resource Planning',
    icon: Users,
    reports: [
      {
        id: 'team-utilization',
        title: 'Team Utilization Report',
        description: 'Current and projected utilization rates per team member, with bench and over-allocation flags.',
        category: 'Team & Resource Planning',
        estimatedTime: '~8 seconds',
        status: 'coming_soon',
      },
      {
        id: 'resource-demand',
        title: 'Resource Demand Forecast',
        description: 'Forward-looking view of resource requirements based on high-probability pipeline opportunities.',
        category: 'Team & Resource Planning',
        estimatedTime: '~9 seconds',
        status: 'coming_soon',
      },
      {
        id: 'bench-report',
        title: 'Bench Report',
        description: 'Identifies team members with available capacity and their market and capability profiles.',
        category: 'Team & Resource Planning',
        estimatedTime: '~4 seconds',
        status: 'coming_soon',
      },
      {
        id: 'skills-gap',
        title: 'Skills Gap Analysis',
        description: 'Compares required capabilities for pipeline opportunities against current team proficiencies.',
        category: 'Team & Resource Planning',
        estimatedTime: '~12 seconds',
        status: 'coming_soon',
      },
    ],
  },
  {
    label: 'Client & Market Intelligence',
    icon: Buildings,
    reports: [
      {
        id: 'client-portfolio',
        title: 'Client Portfolio Report',
        description: 'Overview of the account universe by tier, market, and engagement depth with win-rate metrics.',
        category: 'Client & Market Intelligence',
        estimatedTime: '~7 seconds',
        status: 'coming_soon',
      },
      {
        id: 'market-penetration',
        title: 'Market Penetration by Geography',
        description: 'Revenue and opportunity coverage across markets, highlighting whitespace and concentration risk.',
        category: 'Client & Market Intelligence',
        estimatedTime: '~6 seconds',
        status: 'coming_soon',
      },
      {
        id: 'new-vs-existing',
        title: 'New vs Existing Client Split',
        description: 'Tracks the balance between new client acquisition and repeat business across the pipeline.',
        category: 'Client & Market Intelligence',
        estimatedTime: '~5 seconds',
        status: 'coming_soon',
      },
    ],
  },
  {
    label: 'Practice Health & Leadership',
    icon: Trophy,
    reports: [
      {
        id: 'qbr',
        title: 'Quarterly Business Review Pack',
        description: 'Leadership-ready QBR pack covering pipeline, revenue, team, and market performance for the quarter.',
        category: 'Practice Health & Leadership',
        estimatedTime: '~20 seconds',
        status: 'coming_soon',
      },
      {
        id: 'ytd-performance',
        title: 'Year-to-Date Performance Summary',
        description: 'Cumulative YTD metrics for revenue, win rate, market coverage, and team utilization.',
        category: 'Practice Health & Leadership',
        estimatedTime: '~10 seconds',
        status: 'coming_soon',
      },
      {
        id: 'capability-performance',
        title: 'Capability Performance Report',
        description: 'Tracks revenue and pipeline contribution by capability/service line against practice targets.',
        category: 'Practice Health & Leadership',
        estimatedTime: '~8 seconds',
        status: 'coming_soon',
      },
    ],
  },
  {
    label: 'Strategic',
    icon: TrendUp,
    reports: [
      {
        id: 'sector-focus',
        title: 'Sector Focus Report',
        description: 'Pipeline and revenue breakdown by healthcare sector — pharma, payor, provider, regulator, and innovation.',
        category: 'Strategic',
        estimatedTime: '~6 seconds',
        status: 'coming_soon',
      },
      {
        id: 'pipeline-growth-trend',
        title: 'Pipeline Growth Trend',
        description: 'Week-on-week and month-on-month pipeline value and deal count trends to identify momentum shifts.',
        category: 'Strategic',
        estimatedTime: '~7 seconds',
        status: 'coming_soon',
      },
    ],
  },
]

// ─── Card component ───────────────────────────────────────────────────────────

function ReportCard({ report }: { report: ReportDef }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleGenerate = async () => {
    if (!report.apiPath || !report.filename) return
    setLoading(true)
    setError(null)
    setSuccess(false)
    try {
      const res = await fetch(report.apiPath, { method: 'POST' })
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(text || `Server returned ${res.status}`)
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = report.filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 4000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate report. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const isActive = report.status === 'active'

  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] p-5 flex flex-col gap-4',
        !isActive && 'opacity-50'
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className={cn('p-1.5 rounded-lg', isActive ? 'bg-violet-50' : 'bg-slate-100')}>
            <FileText
              size={15}
              weight="bold"
              className={isActive ? 'text-violet-400' : 'text-slate-400'}
            />
          </div>
          <span
            className={cn(
              'text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full',
              isActive ? 'bg-violet-50 text-violet-600' : 'bg-slate-100 text-slate-500'
            )}
          >
            {report.category}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 flex flex-col gap-1.5">
        <p className="text-sm font-semibold text-slate-900 leading-snug">{report.title}</p>
        <p className="text-xs text-slate-500 leading-relaxed">{report.description}</p>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100">
        <span className="text-[11px] text-slate-400 tabular-nums">{report.estimatedTime}</span>

        {isActive ? (
          <div className="flex flex-col items-end gap-1">
            <button
              onClick={handleGenerate}
              disabled={loading}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                loading
                  ? 'bg-violet-100 text-violet-400 cursor-not-allowed'
                  : success
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-violet-600 hover:bg-violet-700 text-white'
              )}
            >
              {loading ? (
                <>
                  <ArrowClockwise size={12} className="animate-spin" />
                  Generating report…
                </>
              ) : success ? (
                <>
                  <DownloadSimple size={12} />
                  Downloaded
                </>
              ) : (
                <>
                  <DownloadSimple size={12} />
                  Generate Report
                </>
              )}
            </button>
            {error && (
              <p className="text-[11px] text-rose-600 max-w-[200px] text-right leading-snug">{error}</p>
            )}
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-500 text-xs font-medium cursor-not-allowed">
            <Lock size={11} />
            Coming Soon
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ReportsPageClient() {
  const totalReports = REPORT_GROUPS.reduce((n, g) => n + g.reports.length, 0)

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Reports</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Generate and download practice intelligence reports
          </p>
        </div>
        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold shrink-0">
          {totalReports} reports
        </span>
      </div>

      {/* Report groups */}
      <div className="space-y-8">
        {REPORT_GROUPS.map((group) => (
          <section key={group.label}>
            <div className="flex items-center gap-2 mb-3">
              <group.icon size={13} className="text-slate-400" />
              <p className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">
                {group.label}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {group.reports.map((report) => (
                <ReportCard key={report.id} report={report} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
