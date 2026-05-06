'use client'

import { useMemo } from 'react'
import { useFilter } from '@/lib/context/FilterContext'
import {
  getPipelineKPIs,
  aggregateByStage,
  aggregateMarketByProbability,
  aggregateProbabilityByYear,
  getActiveProjects,
  filterProjectsByRegion,
  REGION_TARGETS_2026_USD,
} from '@/lib/utils/pipeline-calculations'
import { KpiTile } from '@/components/dashboard/KpiTile'
import { RevenueTargetCard } from '@/components/dashboard/RevenueTargetCard'
import { StageBreakdown } from '@/components/dashboard/StageBreakdown'
import { MarketBreakdown } from '@/components/dashboard/MarketBreakdown'
import { RevenueTimingCard } from '@/components/dashboard/RevenueTimingCard'
import type { Project, ProbabilityYearAggregate } from '@/lib/types/pipeline'

interface DashboardClientProps {
  projects: Project[]
}

export function DashboardClient({ projects }: DashboardClientProps) {
  const { basis, region } = useFilter()

  const regionProjects = useMemo(
    () => filterProjectsByRegion(projects, region),
    [projects, region]
  )

  const target = REGION_TARGETS_2026_USD[region]

  const kpis      = useMemo(() => getPipelineKPIs(regionProjects, basis, target),        [regionProjects, basis, target])
  const stage     = useMemo(() => aggregateByStage(regionProjects, basis),               [regionProjects, basis])
  const marketProb = useMemo(() => aggregateMarketByProbability(regionProjects, basis),  [regionProjects, basis])
  const probYear  = useMemo(() => aggregateProbabilityByYear(regionProjects, basis),     [regionProjects, basis])

  const ytdConfirmed = useMemo(
    () =>
      getActiveProjects(regionProjects)
        .filter((p) => p.probabilityCategory === 'Confirmed Revenue')
        .reduce((acc, p) => acc + p.practiceRevenueThisYearUSD, 0),
    [regionProjects]
  )

  // Look up thisYear/future per category for KPI tile mini bars
  const py = (cat: ProbabilityYearAggregate['category']) => probYear.find((p) => p.category === cat)

  return (
    <div className="space-y-5 max-w-[1400px]">

      {/* Revenue Target Hero — full width */}
      <RevenueTargetCard probYear={probYear} ytdConfirmed={ytdConfirmed} target={target} />

      {/* KPI row — 4 probability categories with mini year-split bars */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile
          label="Confirmed Revenue"
          value={kpis.confirmedRevenue.amount}
          accentColor="#10b981"
          subLabel={`${kpis.confirmedRevenue.count} projects`}
          thisYear={py('Confirmed Revenue')?.thisYear}
          future={py('Confirmed Revenue')?.future}
        />
        <KpiTile
          label="High Probability"
          value={kpis.highProbability.amount}
          accentColor="#3b82f6"
          subLabel={`${kpis.highProbability.count} projects`}
          thisYear={py('High Probability')?.thisYear}
          future={py('High Probability')?.future}
        />
        <KpiTile
          label="Moderate Probability"
          value={kpis.moderateProbability.amount}
          accentColor="#f59e0b"
          subLabel={`${kpis.moderateProbability.count} projects`}
          thisYear={py('Moderate Probability')?.thisYear}
          future={py('Moderate Probability')?.future}
        />
        <KpiTile
          label="Low Probability"
          value={kpis.lowProbability.amount}
          accentColor="#f43f5e"
          subLabel={`${kpis.lowProbability.count} projects`}
          thisYear={py('Low Probability')?.thisYear}
          future={py('Low Probability')?.future}
        />
      </div>

      {/* Row 3: Stage (left) + Revenue Timing (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <StageBreakdown data={stage} />
        <RevenueTimingCard data={probYear} />
      </div>

      {/* Row 4: Market breakdown — full width stacked bars */}
      <MarketBreakdown data={marketProb} />

    </div>
  )
}
