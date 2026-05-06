import { db } from '../db'
import { bdSprints as bdSprintsTable, bdSprintItems as bdSprintItemsTable, projects as projectsTable } from '../db/schema'
import { eq, desc, and, inArray } from 'drizzle-orm'
import { rowToRaw } from './pipeline'
import type { BdSprint, BdSprintItemWithProject } from '../types/bd-sprint'
import type { RawProject } from '../types/pipeline'

// ─── Week label helpers ───────────────────────────────────────────────────────

/** Returns the ISO date string (YYYY-MM-DD) for the upcoming Monday from a given date.
 *  If today is Monday, returns today's date. */
function getUpcomingMonday(from: Date): Date {
  const d = new Date(from)
  const day = d.getDay() // 0 = Sun, 1 = Mon …
  const daysUntilMonday = day === 0 ? 1 : day === 1 ? 0 : 8 - day
  d.setDate(d.getDate() + daysUntilMonday)
  d.setHours(0, 0, 0, 0)
  return d
}

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function formatWeekLabel(monday: Date): string {
  return `Week of ${monday.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`
}

export function computeWeekLabel(from: Date = new Date()): { weekLabel: string; weekStart: string } {
  const monday = getUpcomingMonday(from)
  return {
    weekLabel: formatWeekLabel(monday),
    weekStart: toISODate(monday),
  }
}

// ─── Queries ──────────────────────────────────────────────────────────────────

function rowToSprint(row: typeof bdSprintsTable.$inferSelect): BdSprint {
  return {
    id:           row.id,
    weekLabel:    row.weekLabel,
    weekStart:    row.weekStart,
    status:       row.status as BdSprint['status'],
    createdAt:    row.createdAt ?? '',
    completedAt:  row.completedAt ?? null,
  }
}

export async function getCurrentBdSprint(): Promise<BdSprint | null> {
  const row = (await db.select().from(bdSprintsTable).where(eq(bdSprintsTable.status, 'active')))[0]
  return row ? rowToSprint(row) : null
}

export async function getSprintItems(sprintId: string): Promise<BdSprintItemWithProject[]> {
  const rows = (await db
    .select({
      id:          bdSprintItemsTable.id,
      sprintId:    bdSprintItemsTable.sprintId,
      projectId:   bdSprintItemsTable.projectId,
      rank:        bdSprintItemsTable.rank,
      bdAsk:       bdSprintItemsTable.bdAsk,
      addedAt:     bdSprintItemsTable.addedAt,
      projectName: projectsTable.name,
      client:      projectsTable.client,
      location:    projectsTable.location,
      stage:       projectsTable.stage,
    })
    .from(bdSprintItemsTable)
    .innerJoin(projectsTable, eq(bdSprintItemsTable.projectId, projectsTable.id))
    .where(eq(bdSprintItemsTable.sprintId, sprintId))
    .orderBy(bdSprintItemsTable.rank)
    )

  return rows.map(r => ({
    id:          r.id,
    sprintId:    r.sprintId,
    projectId:   r.projectId,
    rank:        r.rank,
    bdAsk:       r.bdAsk,
    addedAt:     r.addedAt ?? '',
    projectName: r.projectName,
    client:      r.client,
    location:    r.location,
    stage:       r.stage,
  }))
}

const SPRINT_ELIGIBLE_STAGES = ['Exploratory Discussions', 'Proposal Under Development']

export async function getSprintEligibleOpportunities(): Promise<RawProject[]> {
  const rows = (await db
    .select()
    .from(projectsTable)
    .where(
      and(
        eq(projectsTable.archived, false),
        inArray(projectsTable.stage, SPRINT_ELIGIBLE_STAGES)
      )
    )
    )

  return rows.map(rowToRaw)
}

/** Used by the PDF route — returns the most-recently completed sprint with its items, or null. */
export async function getMostRecentCompletedSprint(): Promise<(BdSprint & { items: BdSprintItemWithProject[] }) | null> {
  const row = (await db
    .select()
    .from(bdSprintsTable)
    .where(eq(bdSprintsTable.status, 'completed'))
    .orderBy(desc(bdSprintsTable.completedAt))
    )[0]
  if (!row) return null
  const sprint = rowToSprint(row)
  const items = await getSprintItems(sprint.id)
  return { ...sprint, items }
}
