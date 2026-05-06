import { cache } from 'react'
import { db } from '../db'
import { projects as projectsTable } from '../db/schema'
import { eq, and, ne } from 'drizzle-orm'

/**
 * IDs of all Won, non-archived projects — used by roster, detail, and Gantt queries.
 * Wrapped with React cache() so repeated calls within the same RSC render pass share
 * a single DB round-trip instead of re-querying.
 */
export const getWonProjectIds = cache(async (): Promise<string[]> => {
  const rows = await db
    .select({ id: projectsTable.id })
    .from(projectsTable)
    .where(and(eq(projectsTable.stage, 'Project Won'), eq(projectsTable.archived, false)))
  return rows.map((r) => r.id)
})

/** WHERE condition for active (non-exit, non-archived) pipeline opportunities */
export function activePipelineCondition() {
  return and(
    ne(projectsTable.stage, 'Project Won'),
    ne(projectsTable.stage, 'Project Lost'),
    ne(projectsTable.stage, 'RfP Delayed/Cancelled'),
    eq(projectsTable.archived, false)
  )
}
