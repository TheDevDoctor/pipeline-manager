export type AccountTier = 'active' | 'in_pursuit' | 'target' | 'watch_list'
export type AccountCategory = 'provider' | 'pharma' | 'regulator' | 'payor' | 'investor' | 'innovation' | 'other'
export type RightToWin = 'high' | 'medium' | 'low'
export type EngagementStatus = 'not_engaged' | 'exploring' | 'engaged' | 'invested' | 'sold'
export type ActionType = 'commercial' | 'investment' | 'relationship'
export type ActionStatus = 'pending' | 'in_progress' | 'completed'
export type TeamRole = 'partner' | 'principal' | 'director' | 'em' | 'sc' | 'associate'

export interface TeamMember {
  id: string
  name: string
  level: TeamRole
  sortOrder: number
  additionalTitle?: string | null
  bio?: string | null
  email?: string | null
  photoUrl?: string | null
  linkedinUrl?: string | null
  startDate?: string | null
  baseMarket?: string | null
}
export type PriorityType = 'active' | 'target' | 'new_segment'

export interface Market {
  id: string
  code: string
  name: string
  flagEmoji: string
  strategyTrends: string[]
  consultingImplications: string[]
  year: number | null
  updatedAt: string | null
}

export interface Account {
  id: string
  marketId: string
  name: string
  category: AccountCategory
  tier: AccountTier
  rightToWin: RightToWin | null
  overview: string
  differentiation: string
  competitiveNotes: string
  revenuePotentialNearUsd: number | null
  revenuePotential3yrUsd: number | null
  createdAt: string
  updatedAt: string
}

export interface AccountTeamMember {
  id: string
  accountId: string
  personId: string | null
  personName: string
  role: 'lead' | 'qb' | 'support'
  title: string
  sortOrder: number
}

export interface AccountFocusArea {
  id: string
  accountId: string
  areaText: string
  sortOrder: number
}

export interface Stakeholder {
  id: string
  accountId: string
  parentId: string | null
  name: string
  title: string
  engagementStatus: EngagementStatus
  areasOfCollaboration: string[]
  isPriorityFocus: boolean
  notes: string
}

export interface AccountAction {
  id: string
  accountId: string
  description: string
  actionType: ActionType
  owner: string
  targetDate: string | null
  status: ActionStatus
  createdAt: string
}

export interface MarketPriority {
  id: string
  marketId: string
  year: number
  priorityType: PriorityType
  label: string
  description: string
  sortOrder: number
}

// Enriched types for use in components
export interface AccountWithMarket extends Account {
  market: Market
}

export interface AccountDetail extends Account {
  market: Market
  team: AccountTeamMember[]
  focusAreas: AccountFocusArea[]
  stakeholders: Stakeholder[]
  actions: AccountAction[]
}
