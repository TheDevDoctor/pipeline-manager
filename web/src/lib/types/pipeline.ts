export type PipelineStage =
  | 'Exploratory Discussions'
  | 'Proposal Under Development'
  | 'Proposal Submitted'
  | 'Invited to Pitch'
  | 'Project Won'
  | 'Project Lost'
  | 'RfP Delayed/Cancelled'

export type ProbabilityCategory =
  | 'Confirmed Revenue'
  | 'High Probability'
  | 'Moderate Probability'
  | 'Low Probability'

export type GeographicMarket =
  | 'Saudi Arabia'
  | 'United Arab Emirates'
  | 'Qatar'
  | 'Kuwait'
  | 'Bahrain'
  | 'Oman'
  | 'India'

export type ValuationBasis = 'Total Value' | 'Probability Adjusted'

export type RegionFilter = 'All Markets' | 'GCC' | 'India'

// Revenue structure — amounts are total contract value; practice portion = amount × practiceRevenueSharePct/100
export interface RevenueYear {
  year: number
  amountUSD: number
}

export interface VariableRevenue {
  // amountUSD per year = maximum possible variable payment in that year (not an expected value)
  schedule: RevenueYear[]
  successMetric: string
}

export interface ProjectRevenue {
  fixed: RevenueYear[]
  variable: VariableRevenue
}

export interface RawProject {
  id: string
  name: string
  client: string
  location: GeographicMarket
  stage: PipelineStage
  archived: boolean
  estimatedProbabilityPct: number
  probabilityCategory: ProbabilityCategory
  practiceRevenueSharePct: number      // % of total contract value that is practice's portion
  variableRevenueConfidencePct: number  // % of max variable revenue expected to be collected (0–100, default 100)
  revenue: ProjectRevenue
  likelyCompetitor: string
  assignedBDResource: string
  notes: string
  accountId?: string | null
  expectedStartDate?: string | null
  expectedDuration?: string | null
  rfpReleaseDate?: string | null
  rfpSubmissionDate?: string | null
  rfpDocumentLink?: string | null
  proposalCommercialLink?: string | null
  proposalTechnicalLink?: string | null
}

export interface Project extends RawProject {
  // Fixed revenue
  totalFixedUSD: number
  practiceFixedUSD: number
  thisYearFixedUSD: number
  futureFixedUSD: number
  // Variable revenue (maximum possible)
  totalVariableUSD: number
  practiceVariableUSD: number
  thisYearVariableUSD: number
  futureVariableUSD: number
  // Combined totals
  totalContractUSD: number
  practiceTotalUSD: number
  thisYearPracticeUSD: number
  futurePracticeUSD: number
  // Probability-adjusted
  probAdjPracticeTotalUSD: number
  probAdjThisYearUSD: number
  probAdjFutureYearUSD: number
  // Backwards-compat aliases (used by existing chart/aggregation code)
  practiceRevenueUSD: number           // = practiceTotalUSD
  practiceRevenueThisYearUSD: number   // = thisYearPracticeUSD
  practiceRevenueFutureYearUSD: number // = futurePracticeUSD
}

export interface PipelineKPIs {
  totalPipeline: number
  activeProjectCount: number
  confirmedRevenue: { amount: number; count: number }
  highProbability: { amount: number; count: number }
  moderateProbability: { amount: number; count: number }
  lowProbability: { amount: number; count: number }
  annualTarget: number
  targetProgress: number
}

export interface StageAggregate {
  stage: PipelineStage
  count: number
  revenueUSD: number
}

export interface ProbabilityAggregate {
  category: ProbabilityCategory
  count: number
  revenueUSD: number
  color: string
}

export interface MarketAggregate {
  market: GeographicMarket
  count: number
  revenueUSD: number
  color: string
}

export interface ThisVsFutureSplit {
  thisYear: number
  futureYear: number
  thisYearPct: number
  futureYearPct: number
}

export interface MarketProbabilityAggregate {
  market: GeographicMarket
  iso: string
  code: string
  color: string
  count: number
  total: number
  confirmed: number
  high: number
  moderate: number
  low: number
  wonCount: number
  decidedCount: number
  winRate: number | null
}

export interface ProbabilityYearAggregate {
  category: ProbabilityCategory
  color: string
  count: number
  thisYear: number
  future: number
  total: number
}
