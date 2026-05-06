'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { bdSprints as bdSprintsTable, bdSprintItems as bdSprintItemsTable } from '@/lib/db/schema'
import { eq, and, gt, max, sql } from 'drizzle-orm'
import { computeWeekLabel, getCurrentBdSprint } from '@/lib/data/bd-sprint'
import type { BdSprint } from '@/lib/types/bd-sprint'

// ─── ensureActiveSprint ───────────────────────────────────────────────────────

/** Returns the current active sprint, creating one if none exists. */
export async function ensureActiveSprint(): Promise<BdSprint | { error: string }> {
  try {
    const existing = await getCurrentBdSprint()
    if (existing) return existing

    const { weekLabel, weekStart } = computeWeekLabel()
    const id = crypto.randomUUID()
    await db.insert(bdSprintsTable).values({
      id,
      weekLabel,
      weekStart,
      status: 'active',
    })

    return {
      id,
      weekLabel,
      weekStart,
      status: 'active',
      createdAt: new Date().toISOString(),
      completedAt: null,
    }
  } catch (err) {
    console.error('[ensureActiveSprint]', err)
    return { error: 'Failed to load sprint. Please refresh the page.' }
  }
}

// ─── addToSprint ──────────────────────────────────────────────────────────────

export async function addToSprint(sprintId: string, projectId: string): Promise<{ error?: string }> {
  try {
    const maxRankRow = (await db
      .select({ maxRank: max(bdSprintItemsTable.rank) })
      .from(bdSprintItemsTable)
      .where(eq(bdSprintItemsTable.sprintId, sprintId))
      )[0]

    const nextRank = (maxRankRow?.maxRank ?? 0) + 1

    await db.insert(bdSprintItemsTable).values({
      sprintId,
      projectId,
      rank: nextRank,
      bdAsk: '',
    })

    revalidatePath('/pipeline')
  } catch (err) {
    console.error('[addToSprint]', err)
    return { error: 'Failed to add to sprint. Please try again.' }
  }

  return {}
}

// ─── removeFromSprint ─────────────────────────────────────────────────────────

export async function removeFromSprint(itemId: string): Promise<{ error?: string }> {
  try {
    const item = (await db
      .select({ rank: bdSprintItemsTable.rank, sprintId: bdSprintItemsTable.sprintId })
      .from(bdSprintItemsTable)
      .where(eq(bdSprintItemsTable.id, itemId))
      )[0]

    if (!item) return {}

    await db.transaction(async (tx) => {
      await tx.delete(bdSprintItemsTable).where(eq(bdSprintItemsTable.id, itemId))
      // Close the rank gap
      await tx.update(bdSprintItemsTable)
        .set({ rank: sql`rank - 1` })
        .where(
          and(
            eq(bdSprintItemsTable.sprintId, item.sprintId),
            gt(bdSprintItemsTable.rank, item.rank)
          )
        )
    })

    revalidatePath('/pipeline')
  } catch (err) {
    console.error('[removeFromSprint]', err)
    return { error: 'Failed to remove from sprint. Please try again.' }
  }

  return {}
}

// ─── updateSprintItemRanks ────────────────────────────────────────────────────

/** Called after a completed DnD drag. Receives the full ordered array of item IDs. */
export async function updateSprintItemRanks(sprintId: string, orderedItemIds: string[]): Promise<{ error?: string }> {
  try {
    await db.transaction(async (tx) => {
      for (let index = 0; index < orderedItemIds.length; index++) {
        const id = orderedItemIds[index]
        await tx.update(bdSprintItemsTable)
          .set({ rank: index + 1 })
          .where(
            and(
              eq(bdSprintItemsTable.id, id),
              eq(bdSprintItemsTable.sprintId, sprintId)
            )
          )
      }
    })

    revalidatePath('/pipeline')
  } catch (err) {
    console.error('[updateSprintItemRanks]', err)
    return { error: 'Failed to save order. Please try again.' }
  }

  return {}
}

// ─── updateBdAsk ─────────────────────────────────────────────────────────────

export async function updateBdAsk(itemId: string, bdAsk: string): Promise<{ error?: string }> {
  try {
    await db.update(bdSprintItemsTable)
      .set({ bdAsk })
      .where(eq(bdSprintItemsTable.id, itemId))
      

    revalidatePath('/pipeline')
  } catch (err) {
    console.error('[updateBdAsk]', err)
    return { error: 'Failed to save BD ask. Please try again.' }
  }

  return {}
}

// ─── startNewWeek ─────────────────────────────────────────────────────────────

export async function startNewWeek(currentSprintId: string): Promise<{ error?: string }> {
  try {
    // Advance exactly one week from the current sprint's start date rather than
    // computing from today — prevents creating a sprint for the same week when
    // clicking mid-week after the current sprint was already set to this Monday.
    const currentSprint = (await db
      .select({ weekStart: bdSprintsTable.weekStart })
      .from(bdSprintsTable)
      .where(eq(bdSprintsTable.id, currentSprintId))
      )[0]

    let nextWeekRef: Date
    if (currentSprint?.weekStart) {
      const [y, m, d] = currentSprint.weekStart.split('-').map(Number)
      nextWeekRef = new Date(y, m - 1, d + 7)
    } else {
      nextWeekRef = new Date()
      nextWeekRef.setDate(nextWeekRef.getDate() + 7)
    }

    const { weekLabel, weekStart } = computeWeekLabel(nextWeekRef)

    await db.transaction(async (tx) => {
      // Close current sprint
      await tx.update(bdSprintsTable)
        .set({ status: 'completed', completedAt: new Date().toISOString() })
        .where(eq(bdSprintsTable.id, currentSprintId))

      // Create new active sprint
      await tx.insert(bdSprintsTable).values({
        id: crypto.randomUUID(),
        weekLabel,
        weekStart,
        status: 'active',
      })
    })

    revalidatePath('/pipeline')
  } catch (err) {
    console.error('[startNewWeek]', err)
    return { error: 'Failed to start new week. Please try again.' }
  }

  return {}
}
