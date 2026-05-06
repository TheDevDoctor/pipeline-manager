import type { Project } from './pipeline'
import type { TeamMember } from './clients'

export type DeliveryStatus = 'Not Started' | 'In Progress' | 'On Hold' | 'Completed'
export type RAGStatus = 'Green' | 'Amber' | 'Red'

export interface ProjectDelivery {
  id: string
  projectId: string
  internalCode: string
  deliveryStatus: DeliveryStatus
  ragStatus: RAGStatus
  startDate: string | null
  endDate: string | null
  projectManagerId: string | null
  clientDeliveryContact: string
  revenueInvoicedToDateUSD: number
  wonDate: string | null
  deliveryNotes: string
  createdAt: string
  updatedAt: string
}

export interface ProjectTeamAllocation {
  id: string
  projectId: string
  teamMemberId: string
  memberName: string
  memberLevel: string
  allocationPct: number
  roleOnProject: string
  startDate: string | null
  endDate: string | null
  createdAt: string
}

// Composite type — pipeline record + delivery extension + team
export interface ActiveProject extends Project {
  delivery: ProjectDelivery
  team: ProjectTeamAllocation[]
  projectManager: TeamMember | null
}

export interface ProjectsKPIs {
  activeCount: number
  totalConfirmedRevenueUSD: number
  revenueInvoicedToDateUSD: number
  teamMembersEngaged: number
}
