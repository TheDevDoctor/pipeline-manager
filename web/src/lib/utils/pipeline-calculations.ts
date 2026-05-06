import type { Project, RawProject, RevenueYear, PipelineKPIs, StageAggregate, ProbabilityAggregate, MarketAggregate, MarketProbabilityAggregate, ProbabilityYearAggregate, ThisVsFutureSplit, ValuationBasis, PipelineStage, GeographicMarket, RegionFilter } from '../types/pipeline'
import { MARKET_META, MARKET_COLORS, GCC_MARKETS, SOUTH_ASIA_MARKETS, ACTIVE_STAGES } from '../constants/pipeline'

export const ANNUAL_REVENUE_TARGET_2026_USD = 12_200_000

export const REGION_TARGETS_2026_USD: Record<RegionFilter, number> = {
  'All Markets': 12_200_000,
  'GCC':         10_000_000,
  'India':        2_200_000,
}

/** Stages included when computing pipeline KPIs — the 4 active stages plus Won */
const KPI_STAGES: PipelineStage[] = [...ACTIVE_STAGES, 'Project Won']

/** All markets in canonical order, derived from region constants */
export const ALL_MARKETS: GeographicMarket[] = [...GCC_MARKETS, ...SOUTH_ASIA_MARKETS]

export function filterProjectsByRegion<T extends Pick<Project, 'location'>>(projects: T[], region: RegionFilter): T[] {
  if (region === 'All Markets') return projects
  const allowed = region === 'GCC' ? GCC_MARKETS : SOUTH_ASIA_MARKETS
  return projects.filter((p) => allowed.includes(p.location))
}

function sumSchedule(schedule: RevenueYear[]): number {
  return schedule.reduce((acc, e) => acc + e.amountUSD, 0)
}

function getYearAmount(schedule: RevenueYear[], year: number): number {
  return schedule.find((e) => e.year === year)?.amountUSD ?? 0
}

function sumFuture(schedule: RevenueYear[], afterYear: number): number {
  return schedule.filter((e) => e.year > afterYear).reduce((acc, e) => acc + e.amountUSD, 0)
}

const currentYear = new Date().getFullYear()

export function enrichProjects(raw: RawProject[]): Project[] {
  return raw.map((p) => {
    // Won projects are always 100% — override whatever is stored
    const effectiveProbPct = p.stage === 'Project Won' ? 100 : p.estimatedProbabilityPct
    const effectiveCategory: RawProject['probabilityCategory'] =
      p.stage === 'Project Won' ? 'Confirmed Revenue' : p.probabilityCategory

    const practice = p.practiceRevenueSharePct / 100
    const prob = effectiveProbPct / 100
    const conf = (p.variableRevenueConfidencePct ?? 100) / 100

    const totalFixedUSD = sumSchedule(p.revenue.fixed)
    const totalVariableUSD = sumSchedule(p.revenue.variable.schedule)
    const totalContractUSD = totalFixedUSD + totalVariableUSD
    const practiceFixedUSD = totalFixedUSD * practice                       // fixed: conf never applies
    const practiceVariableUSD = totalVariableUSD * practice * conf          // variable: × confidence
    const practiceTotalUSD = practiceFixedUSD + practiceVariableUSD

    const thisYearFixedUSD = getYearAmount(p.revenue.fixed, currentYear)
    const thisYearVariableUSD = getYearAmount(p.revenue.variable.schedule, currentYear)
    const thisYearPracticeUSD = (thisYearFixedUSD + thisYearVariableUSD * conf) * practice
    const futureFixedUSD = sumFuture(p.revenue.fixed, currentYear)
    const futureVariableUSD = sumFuture(p.revenue.variable.schedule, currentYear)
    const futurePracticeUSD = (futureFixedUSD + futureVariableUSD * conf) * practice

    const probAdjPracticeTotalUSD = practiceTotalUSD * prob
    const probAdjThisYearUSD = thisYearPracticeUSD * prob
    const probAdjFutureYearUSD = futurePracticeUSD * prob

    return {
      ...p,
      estimatedProbabilityPct: effectiveProbPct,
      probabilityCategory: effectiveCategory,
      totalFixedUSD, totalVariableUSD, totalContractUSD,
      practiceFixedUSD, practiceVariableUSD, practiceTotalUSD,
      thisYearFixedUSD, thisYearVariableUSD, thisYearPracticeUSD,
      futureFixedUSD, futureVariableUSD, futurePracticeUSD,
      probAdjPracticeTotalUSD, probAdjThisYearUSD, probAdjFutureYearUSD,
      // Backwards-compat aliases
      practiceRevenueUSD: practiceTotalUSD,
      practiceRevenueThisYearUSD: thisYearPracticeUSD,
      practiceRevenueFutureYearUSD: futurePracticeUSD,
    }
  })
}

export function getActiveProjects(projects: Project[]): Project[] {
  return projects.filter((p) => KPI_STAGES.includes(p.stage) && !p.archived)
}

function getRevenue(p: Project, basis: ValuationBasis): number {
  // Always use forward-looking revenue only (current year + future) — past years are excluded
  return basis === 'Probability Adjusted'
    ? p.probAdjThisYearUSD + p.probAdjFutureYearUSD
    : p.thisYearPracticeUSD + p.futurePracticeUSD
}

export function getPipelineKPIs(projects: Project[], basis: ValuationBasis, target = ANNUAL_REVENUE_TARGET_2026_USD): PipelineKPIs {
  const active = getActiveProjects(projects)
  const confirmed = active.filter((p) => p.probabilityCategory === 'Confirmed Revenue')
  const high = active.filter((p) => p.probabilityCategory === 'High Probability')
  const moderate = active.filter((p) => p.probabilityCategory === 'Moderate Probability')
  const low = active.filter((p) => p.probabilityCategory === 'Low Probability')

  const sum = (arr: Project[]) => arr.reduce((acc, p) => acc + getRevenue(p, basis), 0)
  const totalPipeline = sum(active)
  const ytdConfirmed = confirmed.reduce((acc, p) => acc + p.practiceRevenueThisYearUSD, 0)

  return {
    totalPipeline,
    activeProjectCount: active.length,
    confirmedRevenue: { amount: sum(confirmed), count: confirmed.length },
    highProbability: { amount: sum(high), count: high.length },
    moderateProbability: { amount: sum(moderate), count: moderate.length },
    lowProbability: { amount: sum(low), count: low.length },
    annualTarget: target,
    targetProgress: ytdConfirmed / target,
  }
}

export function aggregateByStage(projects: Project[], basis: ValuationBasis): StageAggregate[] {
  const active = getActiveProjects(projects)
  return KPI_STAGES.map((stage) => {
    const ps = active.filter((p) => p.stage === stage)
    return {
      stage,
      count: ps.length,
      revenueUSD: ps.reduce((acc, p) => acc + getRevenue(p, basis), 0),
    }
  }).filter((a) => a.count > 0)
}

export function aggregateByProbability(projects: Project[], basis: ValuationBasis): ProbabilityAggregate[] {
  const active = getActiveProjects(projects)
  const categories = [
    { category: 'Confirmed Revenue' as const, color: '#10b981' },
    { category: 'High Probability' as const, color: '#3b82f6' },
    { category: 'Moderate Probability' as const, color: '#f59e0b' },
    { category: 'Low Probability' as const, color: '#f43f5e' },
  ]
  return categories.map(({ category, color }) => {
    const ps = active.filter((p) => p.probabilityCategory === category)
    return { category, count: ps.length, revenueUSD: ps.reduce((acc, p) => acc + getRevenue(p, basis), 0), color }
  })
}


export function aggregateByMarket(projects: Project[], basis: ValuationBasis): MarketAggregate[] {
  const active = getActiveProjects(projects)
  return ALL_MARKETS.map((market) => {
    const ps = active.filter((p) => p.location === market)
    return {
      market,
      count: ps.length,
      revenueUSD: ps.reduce((acc, p) => acc + getRevenue(p, basis), 0),
      color: MARKET_COLORS[market] ?? '#94a3b8',
    }
  })
}

export function getThisVsFutureSplit(projects: Project[], basis: ValuationBasis): ThisVsFutureSplit {
  const active = getActiveProjects(projects)
  let thisYear: number, futureYear: number
  if (basis === 'Probability Adjusted') {
    thisYear = active.reduce((acc, p) => acc + p.probAdjThisYearUSD, 0)
    futureYear = active.reduce((acc, p) => acc + p.probAdjFutureYearUSD, 0)
  } else {
    thisYear = active.reduce((acc, p) => acc + p.practiceRevenueThisYearUSD, 0)
    futureYear = active.reduce((acc, p) => acc + p.practiceRevenueFutureYearUSD, 0)
  }
  const total = thisYear + futureYear
  return {
    thisYear,
    futureYear,
    thisYearPct: total > 0 ? (thisYear / total) * 100 : 0,
    futureYearPct: total > 0 ? (futureYear / total) * 100 : 0,
  }
}

export function aggregateMarketByProbability(
  projects: Project[], basis: ValuationBasis
): MarketProbabilityAggregate[] {
  const active = getActiveProjects(projects)
  return ALL_MARKETS.map((market) => {
    const ps = active.filter((p) => p.location === market)
    const confirmed = ps.filter((p) => p.probabilityCategory === 'Confirmed Revenue').reduce((acc, p) => acc + getRevenue(p, basis), 0)
    const high = ps.filter((p) => p.probabilityCategory === 'High Probability').reduce((acc, p) => acc + getRevenue(p, basis), 0)
    const moderate = ps.filter((p) => p.probabilityCategory === 'Moderate Probability').reduce((acc, p) => acc + getRevenue(p, basis), 0)
    const low = ps.filter((p) => p.probabilityCategory === 'Low Probability').reduce((acc, p) => acc + getRevenue(p, basis), 0)

    // Win rate from ALL projects for this market (including archived historical)
    const allMarketPs = projects.filter((p) => p.location === market)
    const wonCount = allMarketPs.filter((p) => p.stage === 'Project Won').length
    const decidedCount = allMarketPs.filter((p) =>
      p.stage === 'Project Won' || p.stage === 'Project Lost' || p.stage === 'RfP Delayed/Cancelled'
    ).length
    const winRate = decidedCount > 0 ? Math.round((wonCount / decidedCount) * 100) : null

    return {
      market,
      ...MARKET_META[market],
      color: MARKET_COLORS[market] ?? '#94a3b8',
      count: ps.length,
      total: confirmed + high + moderate + low,
      confirmed, high, moderate, low,
      wonCount, decidedCount, winRate,
    }
  })
}

export function aggregateProbabilityByYear(
  projects: Project[], basis: ValuationBasis
): ProbabilityYearAggregate[] {
  const active = getActiveProjects(projects)
  const categories = [
    { category: 'Confirmed Revenue' as const, color: '#10b981' },
    { category: 'High Probability' as const, color: '#3b82f6' },
    { category: 'Moderate Probability' as const, color: '#f59e0b' },
    { category: 'Low Probability' as const, color: '#f43f5e' },
  ]
  return categories.map(({ category, color }) => {
    const ps = active.filter((p) => p.probabilityCategory === category)
    let thisYear: number, future: number
    if (basis === 'Probability Adjusted') {
      thisYear = ps.reduce((acc, p) => acc + p.probAdjThisYearUSD, 0)
      future = ps.reduce((acc, p) => acc + p.probAdjFutureYearUSD, 0)
    } else {
      thisYear = ps.reduce((acc, p) => acc + p.practiceRevenueThisYearUSD, 0)
      future = ps.reduce((acc, p) => acc + p.practiceRevenueFutureYearUSD, 0)
    }
    return { category, color, count: ps.length, thisYear, future, total: thisYear + future }
  })
}
