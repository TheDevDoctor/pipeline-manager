import type { AccountTier, AccountCategory } from '../types/clients'

// ─── Tier Lanes (used for the 4-lane board layout) ───────────────────────────

export const TIERS: {
  value: AccountTier
  label: string
  laneStyle: string
  labelStyle: string
  chipStyle: string
}[] = [
  {
    value: 'active',
    label: 'Active',
    laneStyle: 'border-l-4 border-emerald-500',
    labelStyle: 'text-emerald-700 font-semibold text-sm',
    chipStyle: 'bg-emerald-100 text-emerald-700',
  },
  {
    value: 'in_pursuit',
    label: 'In Pursuit',
    laneStyle: 'border-l-4 border-blue-500',
    labelStyle: 'text-blue-700 font-semibold text-sm',
    chipStyle: 'bg-blue-100 text-blue-700',
  },
  {
    value: 'target',
    label: 'Target',
    laneStyle: 'border-l-4 border-violet-500',
    labelStyle: 'text-violet-700 font-semibold text-sm',
    chipStyle: 'bg-violet-100 text-violet-700',
  },
  {
    value: 'watch_list',
    label: 'Watch List',
    laneStyle: 'border-l-4 border-slate-400',
    labelStyle: 'text-slate-600 font-semibold text-sm',
    chipStyle: 'bg-slate-100 text-slate-600',
  },
]

// Badge-only view of tier (derived from TIERS — no separate declaration needed)
export const TIER_BADGE_CONFIG: Record<AccountTier, { label: string; className: string }> =
  Object.fromEntries(TIERS.map((t) => [t.value, { label: t.label, className: t.chipStyle }])) as Record<
    AccountTier,
    { label: string; className: string }
  >

// ─── Category Badges ─────────────────────────────────────────────────────────

export const CATEGORY_CONFIG: Record<AccountCategory, { label: string; className: string }> = {
  provider:   { label: 'Provider',   className: 'bg-blue-50 text-blue-700' },
  pharma:     { label: 'Pharma',     className: 'bg-rose-50 text-rose-700' },
  regulator:  { label: 'Regulator',  className: 'bg-purple-50 text-purple-700' },
  payor:      { label: 'Payor',      className: 'bg-amber-50 text-amber-700' },
  investor:   { label: 'Investor',   className: 'bg-emerald-50 text-emerald-700' },
  innovation: { label: 'Innovation', className: 'bg-cyan-50 text-cyan-700' },
  other:      { label: 'Other',      className: 'bg-slate-50 text-slate-600' },
}

// ─── Role Labels ──────────────────────────────────────────────────────────────

/** Market team roles (partner / principal / director / em / sc / associate) */
export const MARKET_TEAM_ROLE_LABELS: Record<string, string> = {
  partner:   'Partner',
  principal: 'Principal',
  director:  'Director',
  em:        'Engagement Manager',
  sc:        'Senior Consultant',
  associate: 'Associate',
}

/** Account flying formation roles (lead / qb / support) */
export const FORMATION_ROLE_LABELS: Record<string, string> = {
  lead:    'Lead',
  qb:      'Quarterback',
  support: 'Support',
}
