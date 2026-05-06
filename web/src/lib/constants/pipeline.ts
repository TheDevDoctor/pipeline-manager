import type { PipelineStage, ProbabilityCategory, GeographicMarket } from '../types/pipeline'

// ─── Region groupings ─────────────────────────────────────────────────────────

export const GCC_MARKETS: GeographicMarket[] = [
  'Saudi Arabia', 'United Arab Emirates', 'Qatar', 'Kuwait', 'Bahrain', 'Oman',
]

export const SOUTH_ASIA_MARKETS: GeographicMarket[] = ['India']

// ─── Pipeline stages ──────────────────────────────────────────────────────────

/** The four active pipeline stages shown in the progress bar */
export const ACTIVE_STAGES: PipelineStage[] = [
  'Exploratory Discussions',
  'Proposal Under Development',
  'Proposal Submitted',
  'Invited to Pitch',
]

/** All seven pipeline stages including outcomes */
export const ALL_STAGES: PipelineStage[] = [
  'Exploratory Discussions',
  'Proposal Under Development',
  'Proposal Submitted',
  'Invited to Pitch',
  'Project Won',
  'Project Lost',
  'RfP Delayed/Cancelled',
]

/** Sort order for pipeline stages (used for table sorting) */
export const STAGE_ORDER: Record<PipelineStage, number> = {
  'Exploratory Discussions':    0,
  'Proposal Under Development': 1,
  'Proposal Submitted':         2,
  'Invited to Pitch':           3,
  'Project Won':                4,
  'RfP Delayed/Cancelled':      5,
  'Project Lost':               6,
}

/** Short display labels for active stages (progress bars, stage cells) */
export const ACTIVE_STAGE_SHORT: Record<string, string> = {
  'Exploratory Discussions':    'Exploratory',
  'Proposal Under Development': 'Under Development',
  'Proposal Submitted':         'Submitted',
  'Invited to Pitch':           'Invited to Pitch',
}

/** Probability is locked to this value when in an exit stage */
export const EXIT_STAGE_PROB: Record<string, number> = {
  'Project Won':           100,
  'Project Lost':          0,
  'RfP Delayed/Cancelled': 0,
}

// ─── Market metadata ──────────────────────────────────────────────────────────

/** ISO 3166-1 alpha-2 code and 3-letter display code for each geographic market */
export const MARKET_META: Record<GeographicMarket, { iso: string; code: string }> = {
  'Saudi Arabia':         { iso: 'SA', code: 'KSA' },
  'United Arab Emirates': { iso: 'AE', code: 'UAE' },
  'Qatar':                { iso: 'QA', code: 'QAT' },
  'Kuwait':               { iso: 'KW', code: 'KWT' },
  'Bahrain':              { iso: 'BH', code: 'BHR' },
  'Oman':                 { iso: 'OM', code: 'OMN' },
  'India':                { iso: 'IN', code: 'IND' },
}

/** Reverse lookup: 3-letter display code → ISO 3166-1 alpha-2 */
export const CODE_TO_ISO: Record<string, string> = Object.fromEntries(
  Object.values(MARKET_META).map(({ code, iso }) => [code, iso])
)

/** Chart colours for each geographic market — single source of truth for all charts */
export const MARKET_COLORS: Record<GeographicMarket, string> = {
  'Saudi Arabia':         '#6366f1',
  'United Arab Emirates': '#8b5cf6',
  'Qatar':                '#0ea5e9',
  'Kuwait':               '#14b8a6',
  'Bahrain':              '#f97316',
  'Oman':                 '#84cc16',
  'India':                '#ec4899',
}

// ─── Probability config ───────────────────────────────────────────────────────

/** Unified probability category styling — single source of truth for all components */
export const PROB_CONFIG: Record<ProbabilityCategory, {
  label:       string
  textColor:   string
  bgColor:     string
  barColor:    string
  ringColor:   string
  borderColor: string
}> = {
  'Confirmed Revenue':    { label: 'Confirmed', textColor: 'text-emerald-700', bgColor: 'bg-emerald-50', barColor: 'bg-emerald-500', ringColor: 'ring-emerald-200', borderColor: 'border-emerald-200' },
  'High Probability':     { label: 'High',      textColor: 'text-blue-700',    bgColor: 'bg-blue-50',    barColor: 'bg-blue-500',    ringColor: 'ring-blue-200',    borderColor: 'border-blue-200'    },
  'Moderate Probability': { label: 'Moderate',  textColor: 'text-amber-700',   bgColor: 'bg-amber-50',   barColor: 'bg-amber-400',   ringColor: 'ring-amber-200',   borderColor: 'border-amber-200'   },
  'Low Probability':      { label: 'Low',       textColor: 'text-rose-700',    bgColor: 'bg-rose-50',    barColor: 'bg-rose-400',    ringColor: 'ring-rose-200',    borderColor: 'border-rose-200'    },
}
