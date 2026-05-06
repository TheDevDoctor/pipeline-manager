import type { TeamRole } from './clients'
import type { RAGStatus } from './projects'
export type { TeamMember } from './clients'

// ── Utilisation status ────────────────────────────────────────────────────────

export type UtilisationStatus = 'available' | 'partial' | 'full' | 'over'

export function deriveUtilisationStatus(totalAllocationPct: number): UtilisationStatus {
  if (totalAllocationPct < 30) return 'available'
  if (totalAllocationPct < 90) return 'partial'
  if (totalAllocationPct <= 100) return 'full'
  return 'over'
}

// ── Roster ────────────────────────────────────────────────────────────────────

export interface TeamMemberProjectSummary {
  projectId: string
  projectName: string
  client: string
  allocationPct: number
  roleOnProject: string
  startDate: string | null
  endDate: string | null
  ragStatus: RAGStatus
}

export interface TeamMemberOpportunitySummary {
  opportunityId: string
  opportunityName: string
  client: string
  location: string
  stage: string
  probabilityCategory: string
  roleOnOpportunity: string
}

export interface TeamMemberWithWorkload {
  id: string
  name: string
  level: TeamRole
  sortOrder: number
  additionalTitle: string | null
  bio: string | null
  email: string | null
  photoUrl: string | null
  linkedinUrl: string | null
  startDate: string | null
  baseMarket: string | null
  // Derived workload
  activeProjects: TeamMemberProjectSummary[]
  activeOpportunities: TeamMemberOpportunitySummary[]
  totalAllocationPct: number
  utilisationStatus: UtilisationStatus
  activeMarkets: string[] // market codes
}

// ── Detail page ───────────────────────────────────────────────────────────────

export interface TeamMemberMarket {
  marketId: string
  marketCode: string
  marketName: string
  flagEmoji: string
  role: string
}

export interface TeamMemberFile {
  id: string
  memberId: string
  label: string
  filePath: string
  fileType: 'cv' | 'bio' | 'capability_statement' | 'certification' | 'other'
  uploadedAt: string
}

export interface TeamMemberAccountFormation {
  accountId: string
  accountName: string
  role: string
  title: string
}

export interface WonProjectSummary {
  projectId: string
  projectName: string
  client: string
  location: string
  wonDate: string | null
  roleOnOpportunity: string | null
}

export interface TeamMemberDetail {
  id: string
  name: string
  level: TeamRole
  sortOrder: number
  additionalTitle: string | null
  bio: string | null
  email: string | null
  photoUrl: string | null
  linkedinUrl: string | null
  startDate: string | null
  baseMarket: string | null
  // Relations
  activeProjects: TeamMemberProjectSummary[]
  activeOpportunities: TeamMemberOpportunitySummary[]
  wonProjects: WonProjectSummary[]
  markets: TeamMemberMarket[]
  files: TeamMemberFile[]
  accountFormations: TeamMemberAccountFormation[]
  // Derived
  totalAllocationPct: number
  utilisationStatus: UtilisationStatus
}

// ── Gantt ─────────────────────────────────────────────────────────────────────

export type GanttAssignmentType = 'pipeline' | 'project'

export interface GanttAssignment {
  id: string
  type: GanttAssignmentType
  label: string // short client/project name for display inside bar
  startDate: string // ISO date
  endDate: string // ISO date; pipeline: derived from expectedStartDate + expectedDuration
  allocationPct?: number // % allocation; present on both project and pipeline assignments when set
  probabilityCategory?: string // pipeline only: 'Confirmed' | 'High' | 'Moderate' | 'Low'
  href: string // deep-link URL
  tooltipDetail: string // client + stage/status for tooltip
}

export interface GanttRow {
  memberId: string
  memberName: string
  memberLevel: TeamRole
  assignments: GanttAssignment[]
}

// ── Opportunity team ──────────────────────────────────────────────────────────

export type OpportunityTeamRole = 'Lead Partner' | 'Subject Matter Expert' | 'Proposal Lead' | 'Support'

/**
 * In-memory entry used when assembling a bid team before the opportunity exists
 * (i.e. during the "new opportunity" create flow).
 * tempId is a client-generated key used for React rendering and removal only.
 */
export interface PendingTeamEntry {
  tempId: string
  teamMemberId: string
  memberName: string
  memberLevel: string
  roleOnOpportunity: string
  allocationPct: number | null
  startDate: string | null
  endDate: string | null
}

export const OPPORTUNITY_TEAM_ROLES: OpportunityTeamRole[] = [
  'Lead Partner',
  'Subject Matter Expert',
  'Proposal Lead',
  'Support',
]

export interface OpportunityTeamMember {
  id: string
  opportunityId: string
  teamMemberId: string
  memberName: string
  memberLevel: TeamRole
  roleOnOpportunity: OpportunityTeamRole
  allocationPct: number | null
  startDate: string | null
  endDate: string | null
  createdAt: string
}

// ── Form data shapes ──────────────────────────────────────────────────────────

export interface TeamMemberProfileData {
  additionalTitle: string
  bio: string
  email: string
  photoUrl: string
  linkedinUrl: string
  startDate: string
  baseMarket: string
}

export interface TeamMemberFileData {
  label: string
  filePath: string
  fileType: TeamMemberFile['fileType']
}
