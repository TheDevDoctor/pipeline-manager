import { addMonths, getDaysInMonth, startOfMonth, endOfMonth, max as dateMax, min as dateMin, differenceInCalendarDays } from 'date-fns'
import type { Project, GeographicMarket, ProbabilityCategory, PipelineStage, RegionFilter } from '../types/pipeline'
import { filterProjectsByRegion, getActiveProjects, REGION_TARGETS_2026_USD, ALL_MARKETS } from './pipeline-calculations'
import { MARKET_META } from '../constants/pipeline'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ScenarioSettings {
  variableRealisationPct: number        // 0–100
  winRateAdjustmentPct: number          // -30 to +30
  marketConditions: Record<GeographicMarket, number>  // multiplier, default 1.0
  timeHorizonMonths: 12 | 24
}

export const DEFAULT_SCENARIO_SETTINGS: ScenarioSettings = {
  variableRealisationPct: 50,
  winRateAdjustmentPct: 0,
  marketConditions: Object.fromEntries(ALL_MARKETS.map(m => [m, 1.0])) as Record<GeographicMarket, number>,
  timeHorizonMonths: 12,
}

export interface ScenarioTotals {
  conservative: number
  base: number
  upside: number
}

export interface QuarterlyBucket {
  label: string          // e.g. "Q1 2026"
  year: number
  quarter: 1 | 2 | 3 | 4
  conservative: number
  base: number
  upside: number
  cumulative: number    // running total of base
}

export interface TopOpportunity {
  id: string
  name: string
  client: string
  location: GeographicMarket
  stage: PipelineStage
  probabilityCategory: ProbabilityCategory
  estimatedProbabilityPct: number
  baseRevenue: number
  upsideRevenue: number
  atRiskRevenue: number   // upside - base
}

export interface WaterfallStep {
  label: string
  base: number    // transparent spacer (cumulative before this bar)
  delta: number   // visible bar height
  total: number   // cumulative after this bar
  isNegative: boolean
}

export interface ScenarioResult extends ScenarioTotals {
  byMarket: Record<GeographicMarket, ScenarioTotals>
  byProbability: Record<ProbabilityCategory, ScenarioTotals>
  quarterly: QuarterlyBucket[]
  topOpportunities: TopOpportunity[]
}

export interface ScenarioSnapshot {
  id: string
  name: string
  createdAt: string
  settings: ScenarioSettings
  results: ScenarioTotals
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

/** Derive Practice-portion fixed/variable revenue per project (not on Project type) */
function getPracticeRevenueParts(p: Project, include24: boolean) {
  const practice = p.practiceRevenueSharePct / 100
  return {
    practiceFix: p.thisYearFixedUSD * practice + (include24 ? p.futureFixedUSD * practice : 0),
    practiceVar: p.thisYearVariableUSD * practice + (include24 ? p.futureVariableUSD * practice : 0),
  }
}

function projectRevenue(
  p: Project,
  scenario: 'conservative' | 'base' | 'upside',
  settings: ScenarioSettings,
): number {
  const include24 = settings.timeHorizonMonths === 24
  const { practiceFix, practiceVar } = getPracticeRevenueParts(p, include24)
  const marketMult = settings.marketConditions[p.location] ?? 1.0

  if (scenario === 'conservative') {
    if (p.probabilityCategory !== 'Confirmed Revenue') return 0
    return practiceFix  // Pure floor: no market multiplier, no variable, Confirmed Revenue only
  }

  if (scenario === 'base') {
    const adjustedProb = clamp(p.estimatedProbabilityPct + settings.winRateAdjustmentPct, 0, 100) / 100
    const varPct = settings.variableRealisationPct / 100
    return (practiceFix + varPct * practiceVar) * adjustedProb * marketMult
  }

  // upside
  const adjustedProb = clamp(p.estimatedProbabilityPct * 1.15, 0, 100) / 100
  return (practiceFix + practiceVar) * adjustedProb * marketMult
}

// ─── Date parsing for quarterly allocation ────────────────────────────────────

/** Parse "N months", "N year(s)", "N weeks" → number of months, or null */
function parseDurationMonths(duration: string | null | undefined): number | null {
  if (!duration) return null
  const s = duration.trim().toLowerCase()
  const monthMatch = s.match(/^(\d+(?:\.\d+)?)\s*months?$/)
  if (monthMatch) return Math.round(parseFloat(monthMatch[1]))
  const yearMatch = s.match(/^(\d+(?:\.\d+)?)\s*years?$/)
  if (yearMatch) return Math.round(parseFloat(yearMatch[1]) * 12)
  const weekMatch = s.match(/^(\d+(?:\.\d+)?)\s*weeks?$/)
  if (weekMatch) return Math.round((parseFloat(weekMatch[1]) * 7) / 30.44)
  return null
}

interface ProjectDates {
  start: Date
  end: Date
}

function resolveProjectDates(
  p: Project,
  deliveryDates: Record<string, { startDate: string; endDate: string }>,
): ProjectDates | null {
  // Won projects: prefer actual delivery dates
  const delivery = deliveryDates[p.id]
  if (delivery?.startDate && delivery?.endDate) {
    return { start: new Date(delivery.startDate), end: new Date(delivery.endDate) }
  }
  // Pipeline projects: expectedStartDate + parsed expectedDuration
  if (!p.expectedStartDate) return null
  const durationMonths = parseDurationMonths(p.expectedDuration)
  if (durationMonths === null) return null
  const start = new Date(p.expectedStartDate)
  const end = addMonths(start, durationMonths)
  return { start, end }
}

/** Days of overlap between two date ranges [aStart, aEnd] and [bStart, bEnd] */
function overlapDays(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): number {
  const overlapStart = dateMax([aStart, bStart])
  const overlapEnd = dateMin([aEnd, bEnd])
  if (overlapEnd <= overlapStart) return 0
  return differenceInCalendarDays(overlapEnd, overlapStart)
}

function quarterBounds(year: number, quarter: 1 | 2 | 3 | 4): { start: Date; end: Date } {
  const startMonth = (quarter - 1) * 3  // 0-indexed month
  const start = new Date(year, startMonth, 1)
  const endMonthDate = new Date(year, startMonth + 3, 0)  // last day of quarter
  return { start, end: endMonthDate }
}

// ─── Main calculation ─────────────────────────────────────────────────────────

export function calculateScenarios(
  projects: Project[],
  settings: ScenarioSettings,
  region: RegionFilter,
  deliveryDates: Record<string, { startDate: string; endDate: string }>,
): ScenarioResult {
  const regionProjects = filterProjectsByRegion(projects, region)
  const active = getActiveProjects(regionProjects)
  const include24 = settings.timeHorizonMonths === 24

  // ── Scenario totals
  let conservative = 0
  let base = 0
  let upside = 0
  for (const p of active) {
    conservative += projectRevenue(p, 'conservative', settings)
    base += projectRevenue(p, 'base', settings)
    upside += projectRevenue(p, 'upside', settings)
  }

  // ── By market
  const byMarket = {} as Record<GeographicMarket, ScenarioTotals>
  for (const market of ALL_MARKETS) {
    const ps = active.filter(p => p.location === market)
    byMarket[market] = {
      conservative: ps.reduce((acc, p) => acc + projectRevenue(p, 'conservative', settings), 0),
      base: ps.reduce((acc, p) => acc + projectRevenue(p, 'base', settings), 0),
      upside: ps.reduce((acc, p) => acc + projectRevenue(p, 'upside', settings), 0),
    }
  }

  // ── By probability category
  const probCategories: ProbabilityCategory[] = [
    'Confirmed Revenue', 'High Probability', 'Moderate Probability', 'Low Probability',
  ]
  const byProbability = {} as Record<ProbabilityCategory, ScenarioTotals>
  for (const cat of probCategories) {
    const ps = active.filter(p => p.probabilityCategory === cat)
    byProbability[cat] = {
      conservative: ps.reduce((acc, p) => acc + projectRevenue(p, 'conservative', settings), 0),
      base: ps.reduce((acc, p) => acc + projectRevenue(p, 'base', settings), 0),
      upside: ps.reduce((acc, p) => acc + projectRevenue(p, 'upside', settings), 0),
    }
  }

  // ── Quarterly buckets
  const currentYear = new Date().getFullYear()
  const years = include24 ? [currentYear, currentYear + 1] : [currentYear]
  const quarterBuckets: Omit<QuarterlyBucket, 'cumulative'>[] = []

  for (const year of years) {
    for (const quarter of [1, 2, 3, 4] as const) {
      const { start: qStart, end: qEnd } = quarterBounds(year, quarter)
      let qConservative = 0
      let qBase = 0
      let qUpside = 0

      for (const p of active) {
        const dates = resolveProjectDates(p, deliveryDates)
        if (!dates) continue  // skip: no resolvable dates

        const practice = p.practiceRevenueSharePct / 100
        // Year-specific revenue bucket
        const yearFixedRaw = year === currentYear ? p.thisYearFixedUSD : p.futureFixedUSD
        const yearVariableRaw = year === currentYear ? p.thisYearVariableUSD : p.futureVariableUSD
        const yearFixedPractice = yearFixedRaw * practice
        const yearVariablePractice = yearVariableRaw * practice

        // Days the project runs in this entire year
        const yearStart = new Date(year, 0, 1)
        const yearEnd = new Date(year, 11, 31)
        const projectDaysInYear = overlapDays(dates.start, dates.end, yearStart, yearEnd)
        if (projectDaysInYear === 0) continue

        // Days the project runs in this specific quarter
        const projectDaysInQuarter = overlapDays(dates.start, dates.end, qStart, qEnd)
        if (projectDaysInQuarter === 0) continue

        const fraction = projectDaysInQuarter / projectDaysInYear

        // Floor: only Confirmed Revenue, fixed only, no market multiplier
        if (p.probabilityCategory === 'Confirmed Revenue') {
          qConservative += yearFixedPractice * fraction
        }

        // Base
        const adjustedProbBase = clamp(p.estimatedProbabilityPct + settings.winRateAdjustmentPct, 0, 100) / 100
        const varPct = settings.variableRealisationPct / 100
        const mMult = settings.marketConditions[p.location] ?? 1.0
        qBase += (yearFixedPractice + varPct * yearVariablePractice) * adjustedProbBase * mMult * fraction

        // Upside
        const adjustedProbUp = clamp(p.estimatedProbabilityPct * 1.15, 0, 100) / 100
        qUpside += (yearFixedPractice + yearVariablePractice) * adjustedProbUp * mMult * fraction
      }

      quarterBuckets.push({
        label: `Q${quarter} ${year}`,
        year,
        quarter,
        conservative: qConservative,
        base: qBase,
        upside: qUpside,
      })
    }
  }

  // Add cumulative base
  let cumulativeBase = 0
  const quarterly: QuarterlyBucket[] = quarterBuckets.map(q => {
    cumulativeBase += q.base
    return { ...q, cumulative: cumulativeBase }
  })

  // ── Top opportunities (by base revenue, top 10)
  const topOpportunities: TopOpportunity[] = active
    .map(p => ({
      id: p.id,
      name: p.name,
      client: p.client,
      location: p.location,
      stage: p.stage,
      probabilityCategory: p.probabilityCategory,
      estimatedProbabilityPct: p.estimatedProbabilityPct,
      baseRevenue: projectRevenue(p, 'base', settings),
      upsideRevenue: projectRevenue(p, 'upside', settings),
      atRiskRevenue: projectRevenue(p, 'upside', settings) - projectRevenue(p, 'base', settings),
    }))
    .sort((a, b) => b.baseRevenue - a.baseRevenue)
    .slice(0, 10)

  return { conservative, base, upside, byMarket, byProbability, quarterly, topOpportunities }
}

// ─── Waterfall calculation ────────────────────────────────────────────────────

export function calculateWaterfall(
  projects: Project[],
  settings: ScenarioSettings,
  region: RegionFilter,
  deliveryDates: Record<string, { startDate: string; endDate: string }>,
): WaterfallStep[] {
  // Baseline: default win rate + default market conditions, but current variable%
  const baseline = calculateScenarios(projects, DEFAULT_SCENARIO_SETTINGS, region, deliveryDates)
  const current = calculateScenarios(projects, settings, region, deliveryDates)

  // Intermediate: with variable change only
  const withVar = calculateScenarios(
    projects,
    { ...DEFAULT_SCENARIO_SETTINGS, variableRealisationPct: settings.variableRealisationPct, timeHorizonMonths: settings.timeHorizonMonths },
    region, deliveryDates,
  )

  // Intermediate: with var + win rate
  const withVarAndWR = calculateScenarios(
    projects,
    { ...DEFAULT_SCENARIO_SETTINGS, variableRealisationPct: settings.variableRealisationPct, winRateAdjustmentPct: settings.winRateAdjustmentPct, timeHorizonMonths: settings.timeHorizonMonths },
    region, deliveryDates,
  )

  const steps: WaterfallStep[] = []
  let running = 0

  // Step 1: Baseline (total bar from 0)
  steps.push({ label: 'Base (defaults)', base: 0, delta: baseline.base, total: baseline.base, isNegative: false })
  running = baseline.base

  // Step 2: Variable realisation impact
  const varDelta = withVar.base - baseline.base
  steps.push({ label: 'Variable Rev.', base: running, delta: Math.abs(varDelta), total: running + varDelta, isNegative: varDelta < 0 })
  running += varDelta

  // Step 3: Win rate impact
  const wrDelta = withVarAndWR.base - withVar.base
  steps.push({ label: 'Win Rate', base: wrDelta < 0 ? running + wrDelta : running, delta: Math.abs(wrDelta), total: running + wrDelta, isNegative: wrDelta < 0 })
  running += wrDelta

  // Step 4: Market conditions impact
  const mktDelta = current.base - withVarAndWR.base
  steps.push({ label: 'Market Cond.', base: mktDelta < 0 ? running + mktDelta : running, delta: Math.abs(mktDelta), total: running + mktDelta, isNegative: mktDelta < 0 })
  running += mktDelta

  // Step 5: Final total (total bar from 0)
  steps.push({ label: 'Adjusted Total', base: 0, delta: current.base, total: current.base, isNegative: false })

  return steps
}

// ─── URL serialization ────────────────────────────────────────────────────────

export function settingsToParams(s: ScenarioSettings): URLSearchParams {
  const params = new URLSearchParams()
  params.set('var', String(s.variableRealisationPct))
  params.set('wr', String(s.winRateAdjustmentPct))
  params.set('th', String(s.timeHorizonMonths))
  const mcParts = ALL_MARKETS
    .filter(m => s.marketConditions[m] !== 1.0)
    .map(m => `${MARKET_META[m].code}:${s.marketConditions[m]}`)
  if (mcParts.length > 0) params.set('mc', mcParts.join(','))
  return params
}

export function paramsToSettings(
  params: URLSearchParams | Record<string, string>,
  fallback: ScenarioSettings = DEFAULT_SCENARIO_SETTINGS,
): ScenarioSettings {
  const get = (k: string) => (params instanceof URLSearchParams ? params.get(k) : params[k]) ?? null

  const varPct = get('var')
  const wrPct = get('wr')
  const th = get('th')
  const mc = get('mc')

  const marketConditions = { ...fallback.marketConditions }
  if (mc) {
    // Build reverse lookup: code → market name
    const codeToMarket = Object.fromEntries(
      ALL_MARKETS.map(m => [MARKET_META[m].code, m])
    ) as Record<string, GeographicMarket>
    for (const part of mc.split(',')) {
      const [code, val] = part.split(':')
      const market = codeToMarket[code]
      if (market && val) marketConditions[market] = parseFloat(val)
    }
  }

  return {
    variableRealisationPct: varPct !== null ? clamp(parseInt(varPct, 10), 0, 100) : fallback.variableRealisationPct,
    winRateAdjustmentPct: wrPct !== null ? clamp(parseInt(wrPct, 10), -30, 30) : fallback.winRateAdjustmentPct,
    timeHorizonMonths: th === '24' ? 24 : fallback.timeHorizonMonths,
    marketConditions,
  }
}

export function isNonDefault(settings: ScenarioSettings): boolean {
  return (
    settings.variableRealisationPct !== DEFAULT_SCENARIO_SETTINGS.variableRealisationPct ||
    settings.winRateAdjustmentPct !== DEFAULT_SCENARIO_SETTINGS.winRateAdjustmentPct ||
    settings.timeHorizonMonths !== DEFAULT_SCENARIO_SETTINGS.timeHorizonMonths ||
    ALL_MARKETS.some(m => settings.marketConditions[m] !== 1.0)
  )
}
