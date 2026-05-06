import { db } from '../db'
import {
  teamMembers,
  teamMemberFiles,
  opportunityTeam,
  projects as projectsTable,
  projectDelivery,
  projectTeamAllocation,
  marketTeam,
  markets,
  accounts,
  accountTeam,
} from '../db/schema'
import { eq, asc, inArray, and } from 'drizzle-orm'
import { getWonProjectIds, activePipelineCondition } from './_helpers'
import { PROB_CONFIG } from '../constants/pipeline'
import type { ProbabilityCategory } from '../types/pipeline'
import type { TeamRole } from '../types/clients'
import type {
  TeamMemberWithWorkload,
  TeamMemberDetail,
  TeamMemberFile,
  TeamMemberMarket,
  TeamMemberProjectSummary,
  TeamMemberOpportunitySummary,
  TeamMemberAccountFormation,
  WonProjectSummary,
  GanttRow,
  GanttAssignment,
  OpportunityTeamMember,
  OpportunityTeamRole,
  UtilisationStatus,
} from '../types/team'
import { deriveUtilisationStatus } from '../types/team'

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Parse "3 months" → add months to a start date → ISO date string */
function deriveEndDate(startDate: string, duration: string): string {
  try {
    const d = new Date(startDate)
    const lower = duration.toLowerCase()
    const num = parseInt(lower, 10)
    if (lower.includes('year')) {
      d.setFullYear(d.getFullYear() + num)
    } else if (lower.includes('month')) {
      d.setMonth(d.getMonth() + num)
    } else if (lower.includes('week')) {
      d.setDate(d.getDate() + num * 7)
    } else {
      d.setMonth(d.getMonth() + 6) // fallback: 6 months
    }
    return d.toISOString().slice(0, 10)
  } catch {
    return startDate
  }
}

function shortLabel(name: string, maxLen = 30): string {
  return name.length > maxLen ? name.slice(0, maxLen - 1) + '…' : name
}

// ── Main roster function ───────────────────────────────────────────────────────

export async function getTeamRosterWithWorkload(): Promise<TeamMemberWithWorkload[]> {
  // All team members
  const memberRows = (await db.select().from(teamMembers).orderBy(asc(teamMembers.sortOrder)))

  if (memberRows.length === 0) return []

  const memberIds = memberRows.map((m) => m.id)

  // Active project allocations — only Won projects not archived
  const wonProjectIds = await getWonProjectIds()

  const allocationRows =
    wonProjectIds.length > 0
      ? (await db
          .select({
            id: projectTeamAllocation.id,
            teamMemberId: projectTeamAllocation.teamMemberId,
            projectId: projectTeamAllocation.projectId,
            allocationPct: projectTeamAllocation.allocationPct,
            roleOnProject: projectTeamAllocation.roleOnProject,
            startDate: projectTeamAllocation.startDate,
            endDate: projectTeamAllocation.endDate,
            projectName: projectsTable.name,
            client: projectsTable.client,
          })
          .from(projectTeamAllocation)
          .innerJoin(projectsTable, eq(projectTeamAllocation.projectId, projectsTable.id))
          .where(inArray(projectTeamAllocation.projectId, wonProjectIds))
          )
      : []

  // RAG status per project
  const deliveryRows =
    wonProjectIds.length > 0
      ? (await db
          .select({
            projectId: projectDelivery.projectId,
            ragStatus: projectDelivery.ragStatus,
          })
          .from(projectDelivery)
          .where(inArray(projectDelivery.projectId, wonProjectIds))
          )
      : []
  const ragMap = new Map(deliveryRows.map((r) => [r.projectId, r.ragStatus]))

  // Pipeline opportunity team memberships
  const oppTeamRows = (await db
    .select({
      id: opportunityTeam.id,
      teamMemberId: opportunityTeam.teamMemberId,
      opportunityId: opportunityTeam.opportunityId,
      roleOnOpportunity: opportunityTeam.roleOnOpportunity,
      allocationPct: opportunityTeam.allocationPct,
      startDate: opportunityTeam.startDate,
      endDate: opportunityTeam.endDate,
      projectName: projectsTable.name,
      client: projectsTable.client,
      location: projectsTable.location,
      stage: projectsTable.stage,
      probabilityCategory: projectsTable.probabilityCategory,
    })
    .from(opportunityTeam)
    .innerJoin(projectsTable, eq(opportunityTeam.opportunityId, projectsTable.id))
    .where(activePipelineCondition())
    )

  // Market assignments
  const marketRows = (await db
    .select({
      personId: marketTeam.personId,
      code: markets.code,
    })
    .from(marketTeam)
    .innerJoin(markets, eq(marketTeam.marketId, markets.id))
    )

  // Build per-member maps
  const allocationMap = new Map<string, typeof allocationRows>()
  for (const r of allocationRows) {
    const list = allocationMap.get(r.teamMemberId) ?? []
    list.push(r)
    allocationMap.set(r.teamMemberId, list)
  }

  const oppTeamMap = new Map<string, typeof oppTeamRows>()
  for (const r of oppTeamRows) {
    const list = oppTeamMap.get(r.teamMemberId) ?? []
    list.push(r)
    oppTeamMap.set(r.teamMemberId, list)
  }

  const marketMap = new Map<string, string[]>()
  for (const r of marketRows) {
    if (!r.personId) continue
    const list = marketMap.get(r.personId) ?? []
    list.push(r.code)
    marketMap.set(r.personId, list)
  }

  const todayStr = new Date().toISOString().slice(0, 10) // YYYY-MM-DD

  return memberRows.map((m) => {
    const myAllocations = allocationMap.get(m.id) ?? []
    const myOpps = oppTeamMap.get(m.id) ?? []

    // Only sum allocations active today (date-bounded rows; null dates = always active)
    const totalAllocationPct =
      myAllocations
        .filter(a => (!a.startDate || a.startDate <= todayStr) && (!a.endDate || a.endDate >= todayStr))
        .reduce((s, a) => s + a.allocationPct, 0) +
      myOpps
        .filter(o => (!o.startDate || o.startDate <= todayStr) && (!o.endDate || o.endDate >= todayStr))
        .reduce((s, o) => s + (o.allocationPct ?? 0), 0)

    const activeProjects: TeamMemberProjectSummary[] = myAllocations.map((a) => ({
      projectId: a.projectId,
      projectName: a.projectName,
      client: a.client,
      allocationPct: a.allocationPct,
      roleOnProject: a.roleOnProject,
      startDate: a.startDate ?? null,
      endDate: a.endDate ?? null,
      ragStatus: (ragMap.get(a.projectId) ?? 'Green') as TeamMemberProjectSummary['ragStatus'],
    }))

    const activeOpportunities: TeamMemberOpportunitySummary[] = myOpps.map((o) => ({
      opportunityId: o.opportunityId,
      opportunityName: o.projectName,
      client: o.client,
      location: o.location,
      stage: o.stage,
      probabilityCategory: o.probabilityCategory,
      roleOnOpportunity: o.roleOnOpportunity,
    }))

    return {
      id: m.id,
      name: m.name,
      level: m.level as TeamRole,
      sortOrder: m.sortOrder ?? 0,
      additionalTitle: m.additionalTitle ?? null,
      bio: m.bio ?? null,
      email: m.email ?? null,
      photoUrl: m.photoUrl ?? null,
      linkedinUrl: m.linkedinUrl ?? null,
      startDate: m.startDate ?? null,
      baseMarket: m.baseMarket ?? null,
      activeProjects,
      activeOpportunities,
      totalAllocationPct,
      utilisationStatus: deriveUtilisationStatus(totalAllocationPct),
      activeMarkets: marketMap.get(m.id) ?? [],
    }
  })
}

// ── Member detail ──────────────────────────────────────────────────────────────

export async function getTeamMemberById(id: string): Promise<TeamMemberDetail | null> {
  const m = (await db.select().from(teamMembers).where(eq(teamMembers.id, id)))[0]
  if (!m) return null

  // Active project allocations
  const wonIds = await getWonProjectIds()

  const allocations =
    wonIds.length > 0
      ? (await db
          .select({
            id: projectTeamAllocation.id,
            projectId: projectTeamAllocation.projectId,
            allocationPct: projectTeamAllocation.allocationPct,
            roleOnProject: projectTeamAllocation.roleOnProject,
            startDate: projectTeamAllocation.startDate,
            endDate: projectTeamAllocation.endDate,
            projectName: projectsTable.name,
            client: projectsTable.client,
            ragStatus: projectDelivery.ragStatus,
          })
          .from(projectTeamAllocation)
          .innerJoin(projectsTable, eq(projectTeamAllocation.projectId, projectsTable.id))
          .leftJoin(projectDelivery, eq(projectDelivery.projectId, projectsTable.id))
          .where(
            and(
              eq(projectTeamAllocation.teamMemberId, id),
              inArray(projectTeamAllocation.projectId, wonIds)
            )
          )
          )
      : []

  // Active pipeline opportunities
  const opps = (await db
    .select({
      id: opportunityTeam.id,
      opportunityId: opportunityTeam.opportunityId,
      roleOnOpportunity: opportunityTeam.roleOnOpportunity,
      allocationPct: opportunityTeam.allocationPct,
      startDate: opportunityTeam.startDate,
      endDate: opportunityTeam.endDate,
      projectName: projectsTable.name,
      client: projectsTable.client,
      location: projectsTable.location,
      stage: projectsTable.stage,
      probabilityCategory: projectsTable.probabilityCategory,
    })
    .from(opportunityTeam)
    .innerJoin(projectsTable, eq(opportunityTeam.opportunityId, projectsTable.id))
    .where(and(eq(opportunityTeam.teamMemberId, id), activePipelineCondition()))
    )

  // Won project history
  const wonHistory = (await db
    .select({
      id: opportunityTeam.id,
      opportunityId: opportunityTeam.opportunityId,
      roleOnOpportunity: opportunityTeam.roleOnOpportunity,
      projectName: projectsTable.name,
      client: projectsTable.client,
      location: projectsTable.location,
      wonDate: projectDelivery.wonDate,
    })
    .from(opportunityTeam)
    .innerJoin(projectsTable, eq(opportunityTeam.opportunityId, projectsTable.id))
    .leftJoin(projectDelivery, eq(projectDelivery.projectId, projectsTable.id))
    .where(
      and(
        eq(opportunityTeam.teamMemberId, id),
        eq(projectsTable.stage, 'Project Won')
      )
    )
    )

  // Markets
  const marketRows = (await db
    .select({
      marketId: marketTeam.marketId,
      role: marketTeam.role,
      code: markets.code,
      name: markets.name,
      flagEmoji: markets.flagEmoji,
    })
    .from(marketTeam)
    .innerJoin(markets, eq(marketTeam.marketId, markets.id))
    .where(eq(marketTeam.personId, id))
    )

  // Files
  const fileRows = (await db
    .select()
    .from(teamMemberFiles)
    .where(eq(teamMemberFiles.memberId, id))
    .orderBy(asc(teamMemberFiles.uploadedAt))
    )

  // Account formations
  const formationRows = (await db
    .select({
      accountId: accountTeam.accountId,
      role: accountTeam.role,
      title: accountTeam.title,
      accountName: accounts.name,
    })
    .from(accountTeam)
    .innerJoin(accounts, eq(accountTeam.accountId, accounts.id))
    .where(eq(accountTeam.personId, id))
    )

  const todayStr = new Date().toISOString().slice(0, 10)
  const totalAllocationPct =
    allocations
      .filter(a => (!a.startDate || a.startDate <= todayStr) && (!a.endDate || a.endDate >= todayStr))
      .reduce((s, a) => s + a.allocationPct, 0) +
    opps
      .filter(o => (!o.startDate || o.startDate <= todayStr) && (!o.endDate || o.endDate >= todayStr))
      .reduce((s, o) => s + (o.allocationPct ?? 0), 0)

  return {
    id: m.id,
    name: m.name,
    level: m.level as TeamRole,
    sortOrder: m.sortOrder ?? 0,
    additionalTitle: m.additionalTitle ?? null,
    bio: m.bio ?? null,
    email: m.email ?? null,
    photoUrl: m.photoUrl ?? null,
    linkedinUrl: m.linkedinUrl ?? null,
    startDate: m.startDate ?? null,
    baseMarket: m.baseMarket ?? null,
    activeProjects: allocations.map((a) => ({
      projectId: a.projectId,
      projectName: a.projectName,
      client: a.client,
      allocationPct: a.allocationPct,
      roleOnProject: a.roleOnProject,
      startDate: a.startDate ?? null,
      endDate: a.endDate ?? null,
      ragStatus: (a.ragStatus ?? 'Green') as TeamMemberProjectSummary['ragStatus'],
    })),
    activeOpportunities: opps.map((o) => ({
      opportunityId: o.opportunityId,
      opportunityName: o.projectName,
      client: o.client,
      location: o.location,
      stage: o.stage,
      probabilityCategory: o.probabilityCategory,
      roleOnOpportunity: o.roleOnOpportunity,
    })),
    wonProjects: wonHistory.map((w) => ({
      projectId: w.opportunityId,
      projectName: w.projectName,
      client: w.client,
      location: w.location,
      wonDate: w.wonDate ?? null,
      roleOnOpportunity: w.roleOnOpportunity ?? null,
    })),
    markets: marketRows.map((r) => ({
      marketId: r.marketId,
      marketCode: r.code,
      marketName: r.name,
      flagEmoji: r.flagEmoji,
      role: r.role,
    })),
    files: fileRows.map((f) => ({
      id: f.id,
      memberId: f.memberId,
      label: f.label,
      filePath: f.filePath,
      fileType: f.fileType as TeamMemberFile['fileType'],
      uploadedAt: f.uploadedAt ?? '',
    })),
    accountFormations: formationRows.map((r) => ({
      accountId: r.accountId,
      accountName: r.accountName,
      role: r.role,
      title: r.title ?? '',
    })),
    totalAllocationPct,
    utilisationStatus: deriveUtilisationStatus(totalAllocationPct),
  }
}

// ── Files ──────────────────────────────────────────────────────────────────────

export async function getTeamMemberFiles(memberId: string): Promise<TeamMemberFile[]> {
  const rows = (await db
    .select()
    .from(teamMemberFiles)
    .where(eq(teamMemberFiles.memberId, memberId))
    .orderBy(asc(teamMemberFiles.uploadedAt))
    )
  return rows.map((f) => ({
    id: f.id,
    memberId: f.memberId,
    label: f.label,
    filePath: f.filePath,
    fileType: f.fileType as TeamMemberFile['fileType'],
    uploadedAt: f.uploadedAt ?? '',
  }))
}

// ── Opportunity team ───────────────────────────────────────────────────────────

export async function getOpportunityTeam(opportunityId: string): Promise<OpportunityTeamMember[]> {
  const rows = (await db
    .select({
      id: opportunityTeam.id,
      opportunityId: opportunityTeam.opportunityId,
      teamMemberId: opportunityTeam.teamMemberId,
      roleOnOpportunity: opportunityTeam.roleOnOpportunity,
      allocationPct: opportunityTeam.allocationPct,
      startDate: opportunityTeam.startDate,
      endDate: opportunityTeam.endDate,
      createdAt: opportunityTeam.createdAt,
      memberName: teamMembers.name,
      memberLevel: teamMembers.level,
    })
    .from(opportunityTeam)
    .innerJoin(teamMembers, eq(opportunityTeam.teamMemberId, teamMembers.id))
    .where(eq(opportunityTeam.opportunityId, opportunityId))
    .orderBy(asc(opportunityTeam.createdAt))
    )

  return rows.map((r) => ({
    id: r.id,
    opportunityId: r.opportunityId,
    teamMemberId: r.teamMemberId,
    memberName: r.memberName,
    memberLevel: r.memberLevel as TeamRole,
    roleOnOpportunity: r.roleOnOpportunity as OpportunityTeamRole,
    allocationPct: r.allocationPct ?? null,
    startDate: r.startDate ?? null,
    endDate: r.endDate ?? null,
    createdAt: r.createdAt ?? '',
  }))
}

// ── Gantt data ─────────────────────────────────────────────────────────────────

export async function getGanttData(): Promise<GanttRow[]> {
  const memberRows = (await db.select().from(teamMembers).orderBy(asc(teamMembers.sortOrder)))
  if (memberRows.length === 0) return []

  // Active delivery projects
  const wonProjectIds = await getWonProjectIds()

  const deliveryAllocations =
    wonProjectIds.length > 0
      ? (await db
          .select({
            teamMemberId: projectTeamAllocation.teamMemberId,
            projectId: projectTeamAllocation.projectId,
            allocationPct: projectTeamAllocation.allocationPct,
            startDate: projectTeamAllocation.startDate,
            endDate: projectTeamAllocation.endDate,
            projectName: projectsTable.name,
            client: projectsTable.client,
            deliveryStartDate: projectDelivery.startDate,
            deliveryEndDate: projectDelivery.endDate,
            ragStatus: projectDelivery.ragStatus,
          })
          .from(projectTeamAllocation)
          .innerJoin(projectsTable, eq(projectTeamAllocation.projectId, projectsTable.id))
          .leftJoin(projectDelivery, eq(projectDelivery.projectId, projectsTable.id))
          .where(inArray(projectTeamAllocation.projectId, wonProjectIds))
          )
      : []

  // Active pipeline with dates
  const pipelineTeam = (await db
    .select({
      teamMemberId: opportunityTeam.teamMemberId,
      opportunityId: opportunityTeam.opportunityId,
      roleOnOpportunity: opportunityTeam.roleOnOpportunity,
      allocationPct: opportunityTeam.allocationPct,
      staffingStartDate: opportunityTeam.startDate,
      staffingEndDate: opportunityTeam.endDate,
      projectName: projectsTable.name,
      client: projectsTable.client,
      stage: projectsTable.stage,
      probabilityCategory: projectsTable.probabilityCategory,
      expectedStartDate: projectsTable.expectedStartDate,
      expectedDuration: projectsTable.expectedDuration,
    })
    .from(opportunityTeam)
    .innerJoin(projectsTable, eq(opportunityTeam.opportunityId, projectsTable.id))
    .where(activePipelineCondition())
    )

  // Group by member
  const deliveryMap = new Map<string, typeof deliveryAllocations>()
  for (const r of deliveryAllocations) {
    const list = deliveryMap.get(r.teamMemberId) ?? []
    list.push(r)
    deliveryMap.set(r.teamMemberId, list)
  }

  const pipelineMap = new Map<string, typeof pipelineTeam>()
  for (const r of pipelineTeam) {
    const list = pipelineMap.get(r.teamMemberId) ?? []
    list.push(r)
    pipelineMap.set(r.teamMemberId, list)
  }

  return memberRows.map((m) => {
    const assignments: GanttAssignment[] = []

    // Delivery project bars
    for (const a of deliveryMap.get(m.id) ?? []) {
      const start = a.startDate ?? a.deliveryStartDate
      const end = a.endDate ?? a.deliveryEndDate
      if (!start) continue // skip if no date info
      assignments.push({
        id: `project-${a.projectId}-${m.id}`,
        type: 'project',
        label: shortLabel(a.client),
        startDate: start,
        endDate: end ?? start, // fallback: single-day point
        allocationPct: a.allocationPct,
        href: `/projects/${a.projectId}`,
        tooltipDetail: `${a.client} — ${a.projectName}`,
      })
    }

    // Pipeline opportunity bars — use individual staffing dates when set, fall back to project-level dates
    for (const o of pipelineMap.get(m.id) ?? []) {
      const startDate = o.staffingStartDate ?? o.expectedStartDate
      if (!startDate) continue
      const endDate = o.staffingEndDate
        ?? (o.expectedDuration ? deriveEndDate(startDate, o.expectedDuration) : startDate)
      assignments.push({
        id: `opp-${o.opportunityId}-${m.id}`,
        type: 'pipeline',
        label: shortLabel(o.client),
        startDate,
        endDate,
        allocationPct: o.allocationPct ?? undefined,
        probabilityCategory: PROB_CONFIG[o.probabilityCategory as ProbabilityCategory]?.label ?? 'Low',
        href: `/pipeline/${o.opportunityId}`,
        tooltipDetail: `${o.client} — ${o.projectName}`,
      })
    }

    return {
      memberId: m.id,
      memberName: m.name,
      memberLevel: m.level as TeamRole,
      assignments,
    }
  })
}
