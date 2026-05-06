import { db } from '../db'
import { projects as projectsTable, accounts, opportunityTeam, teamMembers } from '../db/schema'
import { eq, inArray, or, and } from 'drizzle-orm'
import { enrichProjects } from '../utils/pipeline-calculations'
import type { RawProject, Project } from '../types/pipeline'

export interface ProjectBidTeamMember {
  teamMemberId: string
  memberName: string
}

/** Maps a projects table row to RawProject — shared by pipeline.ts and projects.ts */
export function rowToRaw(row: typeof projectsTable.$inferSelect): RawProject {
  return {
    id: row.id,
    name: row.name,
    client: row.client,
    location: row.location as RawProject['location'],
    stage: row.stage as RawProject['stage'],
    archived: row.archived,
    estimatedProbabilityPct: row.estimatedProbabilityPct,
    probabilityCategory: row.probabilityCategory as RawProject['probabilityCategory'],
    practiceRevenueSharePct: row.practiceRevenueSharePct,
    variableRevenueConfidencePct: row.variableRevenueConfidencePct ?? 100,
    revenue: {
      fixed: JSON.parse(row.revenueFixed),
      variable: {
        schedule: JSON.parse(row.revenueVariableSchedule),
        successMetric: row.revenueVariableSuccessMetric,
      },
    },
    likelyCompetitor: row.likelyCompetitor,
    assignedBDResource: row.assignedBdResource,
    notes: row.notes ?? '',
    accountId: row.accountId ?? null,
    rfpReleaseDate: row.rfpReleaseDate ?? null,
    rfpSubmissionDate: row.rfpSubmissionDate ?? null,
    expectedStartDate: row.expectedStartDate ?? null,
    expectedDuration: row.expectedDuration ?? null,
    rfpDocumentLink: row.rfpDocumentLink ?? null,
    proposalCommercialLink: row.proposalCommercialLink ?? null,
    proposalTechnicalLink: row.proposalTechnicalLink ?? null,
  }
}

export async function getProjects(): Promise<Project[]> {
  const rows = (await db.select().from(projectsTable))
  return enrichProjects(rows.map(rowToRaw))
}

export async function getProjectById(id: string): Promise<Project | null> {
  const row = (await db.select().from(projectsTable).where(eq(projectsTable.id, id)))[0]
  if (!row) return null
  return enrichProjects([rowToRaw(row)])[0]
}

export async function getClients(): Promise<string[]> {
  const accountRows = (await db.select({ name: accounts.name }).from(accounts))
  const accountNames = new Set(accountRows.map((r) => r.name))

  // Only scan non-archived projects for orphaned free-text client names
  const projectRows = (await db
    .selectDistinct({ client: projectsTable.client })
    .from(projectsTable)
    .where(eq(projectsTable.archived, false))
    )
  const orphanedClients = projectRows.map((r) => r.client).filter((c) => !accountNames.has(c))

  return [...new Set([...accountNames, ...orphanedClients])].sort()
}

export async function getProjectsByAccountId(accountId: string): Promise<Project[]> {
  const account = (await db.select({ name: accounts.name }).from(accounts).where(eq(accounts.id, accountId)))[0]
  const rows = (await db.select().from(projectsTable)
    .where(account
      ? or(eq(projectsTable.accountId, accountId), eq(projectsTable.client, account.name))
      : eq(projectsTable.accountId, accountId)
    )
    )
  return enrichProjects(rows.map(rowToRaw))
}

/** Returns a map of opportunityId → bid team members, for all opportunities at once. */
export async function getOpportunityTeamMap(): Promise<Map<string, ProjectBidTeamMember[]>> {
  const rows = (await db
    .select({
      opportunityId: opportunityTeam.opportunityId,
      teamMemberId: opportunityTeam.teamMemberId,
      memberName: teamMembers.name,
    })
    .from(opportunityTeam)
    .innerJoin(teamMembers, eq(opportunityTeam.teamMemberId, teamMembers.id))
    )

  const map = new Map<string, ProjectBidTeamMember[]>()
  for (const r of rows) {
    const list = map.get(r.opportunityId) ?? []
    list.push({ teamMemberId: r.teamMemberId, memberName: r.memberName })
    map.set(r.opportunityId, list)
  }
  return map
}

export async function getLinkedProjectCount(accountIds: string[]): Promise<number> {
  if (accountIds.length === 0) return 0
  const rows = (await db
    .select({ id: projectsTable.id })
    .from(projectsTable)
    .where(inArray(projectsTable.accountId, accountIds))
    )
  return rows.length
}

export interface AccountWinRate {
  won: number
  decided: number
  winRate: number | null
}

/** Returns win/loss stats per account ID in a single query. */
export async function getWinRatesByAccountIds(
  accountIds: string[]
): Promise<Record<string, AccountWinRate>> {
  if (accountIds.length === 0) return {}
  const rows = (await db
    .select({ accountId: projectsTable.accountId, stage: projectsTable.stage })
    .from(projectsTable)
    .where(inArray(projectsTable.accountId, accountIds))
    )

  const counts: Record<string, { won: number; decided: number }> = {}
  for (const id of accountIds) counts[id] = { won: 0, decided: 0 }

  for (const row of rows) {
    if (!row.accountId || !counts[row.accountId]) continue
    if (row.stage === 'Project Won') {
      counts[row.accountId].won++
      counts[row.accountId].decided++
    } else if (row.stage === 'Project Lost' || row.stage === 'RfP Delayed/Cancelled') {
      counts[row.accountId].decided++
    }
  }

  const result: Record<string, AccountWinRate> = {}
  for (const [id, { won, decided }] of Object.entries(counts)) {
    result[id] = { won, decided, winRate: decided > 0 ? Math.round((won / decided) * 100) : null }
  }
  return result
}
