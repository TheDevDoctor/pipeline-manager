import { db } from '../db'
import { projects as projectsTable, projectDelivery, projectTeamAllocation, teamMembers } from '../db/schema'
import { eq, and, inArray, sql } from 'drizzle-orm'
import { enrichProjects } from '../utils/pipeline-calculations'
import { rowToRaw } from './pipeline'
import type { ActiveProject, ProjectDelivery, ProjectTeamAllocation, ProjectsKPIs, DeliveryStatus, RAGStatus } from '../types/projects'
import type { TeamMember } from '../types/clients'

function rowToDelivery(row: typeof projectDelivery.$inferSelect): ProjectDelivery {
  return {
    id: row.id,
    projectId: row.projectId,
    internalCode: row.internalCode,
    deliveryStatus: row.deliveryStatus as DeliveryStatus,
    ragStatus: row.ragStatus as RAGStatus,
    startDate: row.startDate ?? null,
    endDate: row.endDate ?? null,
    projectManagerId: row.projectManagerId ?? null,
    clientDeliveryContact: row.clientDeliveryContact,
    revenueInvoicedToDateUSD: row.revenueInvoicedToDateUSD,
    wonDate: row.wonDate ?? null,
    deliveryNotes: row.deliveryNotes,
    createdAt: row.createdAt ?? '',
    updatedAt: row.updatedAt ?? '',
  }
}

const DEFAULT_DELIVERY = (projectId: string): ProjectDelivery => ({
  id: '',
  projectId,
  internalCode: '',
  deliveryStatus: 'Not Started',
  ragStatus: 'Green',
  startDate: null,
  endDate: null,
  projectManagerId: null,
  clientDeliveryContact: '',
  revenueInvoicedToDateUSD: 0,
  wonDate: null,
  deliveryNotes: '',
  createdAt: '',
  updatedAt: '',
})

function rowToMember(row: typeof teamMembers.$inferSelect): TeamMember {
  return {
    id: row.id,
    name: row.name,
    level: row.level as TeamMember['level'],
    sortOrder: row.sortOrder ?? 0,
  }
}

// ── Public API ─────────────────────────────────────────────────────────────────

export async function getActiveProjects(): Promise<ActiveProject[]> {
  const rows = db
    .select()
    .from(projectsTable)
    .where(and(eq(projectsTable.stage, 'Project Won'), eq(projectsTable.archived, false)))
    .all()

  if (rows.length === 0) return []

  const enriched = enrichProjects(rows.map(rowToRaw))
  const ids = enriched.map((p) => p.id)

  // Fetch delivery rows
  const deliveryRows = db
    .select()
    .from(projectDelivery)
    .where(inArray(projectDelivery.projectId, ids))
    .all()
  const deliveryMap = new Map(deliveryRows.map((r) => [r.projectId, rowToDelivery(r)]))

  // Fetch all team allocations + member join
  const allocationRows = db
    .select({
      id: projectTeamAllocation.id,
      projectId: projectTeamAllocation.projectId,
      teamMemberId: projectTeamAllocation.teamMemberId,
      allocationPct: projectTeamAllocation.allocationPct,
      roleOnProject: projectTeamAllocation.roleOnProject,
      startDate: projectTeamAllocation.startDate,
      endDate: projectTeamAllocation.endDate,
      createdAt: projectTeamAllocation.createdAt,
      memberName: teamMembers.name,
      memberLevel: teamMembers.level,
    })
    .from(projectTeamAllocation)
    .innerJoin(teamMembers, eq(projectTeamAllocation.teamMemberId, teamMembers.id))
    .where(inArray(projectTeamAllocation.projectId, ids))
    .all()

  const allocationMap = new Map<string, ProjectTeamAllocation[]>()
  for (const r of allocationRows) {
    const list = allocationMap.get(r.projectId) ?? []
    list.push({
      id: r.id,
      projectId: r.projectId,
      teamMemberId: r.teamMemberId,
      memberName: r.memberName,
      memberLevel: r.memberLevel,
      allocationPct: r.allocationPct,
      roleOnProject: r.roleOnProject,
      startDate: r.startDate ?? null,
      endDate: r.endDate ?? null,
      createdAt: r.createdAt ?? '',
    })
    allocationMap.set(r.projectId, list)
  }

  // Fetch only the columns needed for PM lookup
  const allMembers = db
    .select({ id: teamMembers.id, name: teamMembers.name, level: teamMembers.level, sortOrder: teamMembers.sortOrder })
    .from(teamMembers)
    .all()
  const memberMap = new Map(allMembers.map((m) => [m.id, rowToMember(m)]))

  return enriched.map((p) => {
    const delivery = deliveryMap.get(p.id) ?? DEFAULT_DELIVERY(p.id)
    const pm = delivery.projectManagerId ? (memberMap.get(delivery.projectManagerId) ?? null) : null
    return {
      ...p,
      delivery,
      team: allocationMap.get(p.id) ?? [],
      projectManager: pm,
    }
  })
}

export async function getProjectWithDelivery(id: string): Promise<ActiveProject | null> {
  const row = db
    .select()
    .from(projectsTable)
    .where(and(eq(projectsTable.id, id), eq(projectsTable.stage, 'Project Won')))
    .get()
  if (!row) return null

  const enriched = enrichProjects([rowToRaw(row)])[0]

  const deliveryRow = db
    .select()
    .from(projectDelivery)
    .where(eq(projectDelivery.projectId, id))
    .get()
  const delivery = deliveryRow ? rowToDelivery(deliveryRow) : DEFAULT_DELIVERY(id)

  const allocationRows = db
    .select({
      id: projectTeamAllocation.id,
      projectId: projectTeamAllocation.projectId,
      teamMemberId: projectTeamAllocation.teamMemberId,
      allocationPct: projectTeamAllocation.allocationPct,
      roleOnProject: projectTeamAllocation.roleOnProject,
      startDate: projectTeamAllocation.startDate,
      endDate: projectTeamAllocation.endDate,
      createdAt: projectTeamAllocation.createdAt,
      memberName: teamMembers.name,
      memberLevel: teamMembers.level,
    })
    .from(projectTeamAllocation)
    .innerJoin(teamMembers, eq(projectTeamAllocation.teamMemberId, teamMembers.id))
    .where(eq(projectTeamAllocation.projectId, id))
    .all()

  const team: ProjectTeamAllocation[] = allocationRows.map((r) => ({
    id: r.id,
    projectId: r.projectId,
    teamMemberId: r.teamMemberId,
    memberName: r.memberName,
    memberLevel: r.memberLevel,
    allocationPct: r.allocationPct,
    roleOnProject: r.roleOnProject,
    startDate: r.startDate ?? null,
    endDate: r.endDate ?? null,
    createdAt: r.createdAt ?? '',
  }))

  // Resolve PM from already-loaded team allocations; only fall back to DB if not allocated
  let pm: TeamMember | null = null
  if (delivery.projectManagerId) {
    const fromTeam = team.find((t) => t.teamMemberId === delivery.projectManagerId)
    if (fromTeam) {
      pm = { id: fromTeam.teamMemberId, name: fromTeam.memberName, level: fromTeam.memberLevel as TeamMember['level'], sortOrder: 0 }
    } else {
      const pmRow = db.select().from(teamMembers).where(eq(teamMembers.id, delivery.projectManagerId)).get()
      pm = pmRow ? rowToMember(pmRow) : null
    }
  }

  return { ...enriched, delivery, team, projectManager: pm }
}

export async function getInProgressCount(): Promise<number> {
  const result = db
    .select({ count: sql<number>`count(*)` })
    .from(projectDelivery)
    .where(eq(projectDelivery.deliveryStatus, 'In Progress'))
    .get()
  return result?.count ?? 0
}

export async function getProjectsKPIs(): Promise<ProjectsKPIs> {
  const activeProjects = await getActiveProjects()

  const activeCount = activeProjects.filter(
    (p) => p.delivery.deliveryStatus === 'In Progress'
  ).length

  const totalConfirmedRevenueUSD = activeProjects.reduce((s, p) => s + p.practiceTotalUSD, 0)

  const revenueInvoicedToDateUSD = activeProjects.reduce(
    (s, p) => s + p.delivery.revenueInvoicedToDateUSD,
    0
  )

  // Distinct team members across In Progress projects — derived from already-loaded data
  const teamMembersEngaged = new Set(
    activeProjects
      .filter((p) => p.delivery.deliveryStatus === 'In Progress')
      .flatMap((p) => p.team.map((t) => t.teamMemberId))
  ).size

  return { activeCount, totalConfirmedRevenueUSD, revenueInvoicedToDateUSD, teamMembersEngaged }
}

// For the member picker — total allocation per person across all active projects
export async function getMemberAllocations(): Promise<Map<string, number>> {
  const ids = db
    .select({ id: projectsTable.id })
    .from(projectsTable)
    .where(and(eq(projectsTable.stage, 'Project Won'), eq(projectsTable.archived, false)))
    .all()
    .map((r) => r.id)

  if (ids.length === 0) return new Map()

  const rows = db
    .select({
      teamMemberId: projectTeamAllocation.teamMemberId,
      total: sql<number>`sum(allocation_pct)`,
    })
    .from(projectTeamAllocation)
    .where(inArray(projectTeamAllocation.projectId, ids))
    .groupBy(projectTeamAllocation.teamMemberId)
    .all()

  return new Map(rows.map((r) => [r.teamMemberId, r.total]))
}
