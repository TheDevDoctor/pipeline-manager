import type { GeographicMarket } from './pipeline'

// ── Enum types ─────────────────────────────────────────────────────────────────

export type CapabilityMaturity    = 'core' | 'incubating'
export type CapabilityDomain      = 'healthcare' | 'life_sciences'
export type CapabilityOrientation = 'vertical' | 'horizontal'

export type CapabilityRole  = 'champion' | 'practitioner'
export type CompetencyLevel = 'emerging' | 'proficient' | 'advanced' | 'expert'
// Note: market field uses GeographicMarket from ./pipeline (re-exported for convenience)
export type { GeographicMarket }

export type AssetType =
  | 'methodology'
  | 'proposal_template'
  | 'case_study'
  | 'thought_leadership'
  | 'benchmark_data'
  | 'model'
  | 'training_material'

// ── Base DB row shapes ─────────────────────────────────────────────────────────

export interface Capability {
  id:                   string
  name:                 string
  slug:                 string
  description:          string
  maturity:             CapabilityMaturity
  iconName:             string
  sortOrder:            number
  orientation:          CapabilityOrientation
  domainApplicability:  CapabilityDomain
  leadId:               string | null
  createdAt:            string
  updatedAt:            string
}

export interface SubCapability {
  id:           string
  capabilityId: string
  name:         string
  slug:         string
  description:  string
  sortOrder:    number
  domain:       CapabilityDomain
  maturity:     CapabilityMaturity
}

export interface CapabilityAsset {
  id:              string
  capabilityId:    string
  subCapabilityId: string | null
  name:            string
  type:            AssetType
  description:     string
  filePath:        string
  uploadedById:    string | null
  createdAt:       string
  updatedAt:       string
}

export interface TeamMemberCapability {
  id:              string
  teamMemberId:    string
  subCapabilityId: string
  role:            CapabilityRole
  market:          GeographicMarket[] | null   // null for practitioners; array for champions (stored as JSON in DB)
  competencyLevel: CompetencyLevel | null
  notes:           string
}

export interface ProjectCapability {
  id:              string
  projectId:       string
  subCapabilityId: string
  isPrimary:       boolean
}

// ── Enriched / aggregated shapes ───────────────────────────────────────────────

export interface SubCapabilityWithStats extends SubCapability {
  projectCount:        number   // total tagged projects (all stages)
  memberCount:         number   // distinct team members mapped
  activePipelineCount: number   // non-exit, non-archived opportunities tagged
  revenueUSD:          number   // forward-looking revenue from Won projects tagged to this sub-cap
}

/** Capability maturity summary derived from sub-capabilities */
export type CapabilityMaturitySummary = 'core' | 'incubating' | 'mixed'

export interface CapabilityWithMetrics extends Capability {
  subCapabilities:     SubCapabilityWithStats[]
  activePipelineCount: number                   // active (non-exit, non-archived) opportunities tagged
  trailingRevenueUSD:  number                   // Practice revenue from won projects, thisYear + future years only
  teamDepth:           number                   // distinct members mapped to any sub-cap in this area
  assetCount:          number
  maturitySummary:     CapabilityMaturitySummary // derived from sub-capability maturities
}

export interface TeamMemberCapabilityDetail extends TeamMemberCapability {
  memberName:           string
  subCapabilityName:    string
  subCapabilityDomain:  CapabilityDomain
  capabilityId:         string
  capabilityName:       string
  capabilitySlug:       string
  platformProjectCount: number   // projects tracked in platform where member worked on this sub-cap
}

export interface TaggedProject {
  projectId:         string
  projectName:       string
  client:            string
  location:          string
  stage:             string
  isPrimary:         boolean
  subCapabilityId:   string
  subCapabilityName: string
}

export interface CapabilityDetail extends CapabilityWithMetrics {
  assets:           CapabilityAsset[]
  teamMappings:     TeamMemberCapabilityDetail[]
  taggedProjects:   TaggedProject[]
  pipelineByStage:  Record<string, number>          // stage → count, active only
  winRate:          { submitted: number; won: number } | null  // null = <5 data points
  marketCoverage:   { market: string; projectCount: number }[]
  allTeamMembers:   { id: string; name: string }[]  // for team member select on capability page
}

export interface SubCapabilityDetail extends SubCapability {
  capabilityName:      string
  capabilitySlug:      string
  capabilityIcon:      string
  capabilityMaturity:  CapabilityMaturity    // parent capability maturity (for context)
  teamMappings:        TeamMemberCapabilityDetail[]
  taggedProjects:      TaggedProject[]
  marketCoverage:      { market: string; count: number }[]  // derived from champion markets for this sub-cap
  allTeamMembers:      { id: string; name: string }[]
  activePipelineCount: number
  revenueUSD:          number
}

// ── Dropdown / form shapes ─────────────────────────────────────────────────────

export interface SubCapabilityGrouped {
  capability: Pick<Capability, 'id' | 'name' | 'slug' | 'iconName' | 'domainApplicability'>
  subs:       SubCapability[]
}

export interface CapabilityTagEntry {
  subCapabilityId: string
  isPrimary:       boolean
}

export interface TeamCapabilityEntry {
  subCapabilityId: string
  role:            CapabilityRole
  market:          GeographicMarket[] | null   // null for practitioners; array for champions
  competencyLevel: CompetencyLevel | null
  notes:           string
}
