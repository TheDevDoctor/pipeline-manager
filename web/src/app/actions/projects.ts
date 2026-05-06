'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { projects, projectDelivery, projectTeamAllocation } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

// ── Won transition ────────────────────────────────────────────────────────────

export async function markProjectWon(
  projectId: string,
  data: {
    wonDate?: string
    internalCode?: string
    startDate?: string
    projectManagerId?: string
  }
): Promise<{ error?: string }> {
  try {
    // Update pipeline stage
    db.update(projects)
      .set({ stage: 'Project Won', updatedAt: new Date().toISOString() })
      .where(eq(projects.id, projectId))
      .run()

    // Create delivery row — skip if one already exists (idempotent)
    const existing = db.select({ id: projectDelivery.id })
      .from(projectDelivery)
      .where(eq(projectDelivery.projectId, projectId))
      .get()

    if (!existing) {
      db.insert(projectDelivery).values({
        id: crypto.randomUUID(),
        projectId,
        internalCode: data.internalCode ?? '',
        deliveryStatus: 'Not Started',
        ragStatus: 'Green',
        startDate: data.startDate ?? null,
        projectManagerId: data.projectManagerId ?? null,
        wonDate: data.wonDate ?? null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }).run()
    }
  } catch (err) {
    console.error('[markProjectWon]', err)
    return { error: 'Failed to mark project as won. Please try again.' }
  }

  revalidatePath('/pipeline')
  revalidatePath('/projects')
  revalidatePath('/dashboard')
  redirect(`/projects/${projectId}`)
}

// ── Delivery information ──────────────────────────────────────────────────────

export interface DeliveryFormData {
  internalCode: string
  deliveryStatus: string
  ragStatus: string
  startDate: string
  endDate: string
  projectManagerId: string
  clientDeliveryContact?: string
  revenueInvoicedToDateUSD: number
  wonDate: string
  deliveryNotes: string
}

export async function upsertProjectDelivery(
  projectId: string,
  data: DeliveryFormData
): Promise<{ error?: string }> {
  try {
    const existing = db.select({ id: projectDelivery.id })
      .from(projectDelivery)
      .where(eq(projectDelivery.projectId, projectId))
      .get()

    const now = new Date().toISOString()

    if (existing) {
      db.update(projectDelivery)
        .set({
          internalCode: data.internalCode,
          deliveryStatus: data.deliveryStatus,
          ragStatus: data.ragStatus,
          startDate: data.startDate || null,
          endDate: data.endDate || null,
          projectManagerId: data.projectManagerId || null,
          clientDeliveryContact: data.clientDeliveryContact,
          revenueInvoicedToDateUSD: data.revenueInvoicedToDateUSD,
          wonDate: data.wonDate || null,
          deliveryNotes: data.deliveryNotes,
          updatedAt: now,
        })
        .where(eq(projectDelivery.projectId, projectId))
        .run()
    } else {
      db.insert(projectDelivery).values({
        id: crypto.randomUUID(),
        projectId,
        internalCode: data.internalCode,
        deliveryStatus: data.deliveryStatus,
        ragStatus: data.ragStatus,
        startDate: data.startDate || null,
        endDate: data.endDate || null,
        projectManagerId: data.projectManagerId || null,
        clientDeliveryContact: data.clientDeliveryContact,
        revenueInvoicedToDateUSD: data.revenueInvoicedToDateUSD,
        wonDate: data.wonDate || null,
        deliveryNotes: data.deliveryNotes,
        createdAt: now,
        updatedAt: now,
      }).run()
    }

    revalidatePath('/projects')
    revalidatePath(`/projects/${projectId}`)
  } catch (err) {
    console.error('[upsertProjectDelivery]', err)
    return { error: 'Failed to save delivery information. Please try again.' }
  }

  return {}
}

// ── Variable revenue confidence ───────────────────────────────────────────────

export async function updateVariableConfidence(projectId: string, pct: number): Promise<{ error?: string }> {
  try {
    const clamped = Math.min(100, Math.max(0, Math.round(pct)))
    db.update(projects)
      .set({ variableRevenueConfidencePct: clamped, updatedAt: new Date().toISOString() })
      .where(eq(projects.id, projectId))
      .run()

    revalidatePath('/projects')
    revalidatePath(`/projects/${projectId}`)
    revalidatePath('/dashboard')
    revalidatePath('/pipeline')
  } catch (err) {
    console.error('[updateVariableConfidence]', err)
    return { error: 'Failed to update confidence. Please try again.' }
  }

  return {}
}

// ── Team allocation ───────────────────────────────────────────────────────────

export async function addTeamAllocation(
  projectId: string,
  data: {
    teamMemberId: string
    allocationPct: number
    roleOnProject: string
    startDate?: string
    endDate?: string
  }
): Promise<{ error?: string }> {
  try {
    db.insert(projectTeamAllocation).values({
      id: crypto.randomUUID(),
      projectId,
      teamMemberId: data.teamMemberId,
      allocationPct: data.allocationPct,
      roleOnProject: data.roleOnProject,
      startDate: data.startDate ?? null,
      endDate: data.endDate ?? null,
      createdAt: new Date().toISOString(),
    }).run()

    revalidatePath('/projects')
    revalidatePath(`/projects/${projectId}`)
  } catch (err) {
    console.error('[addTeamAllocation]', err)
    return { error: 'Failed to add team member. Please try again.' }
  }

  return {}
}

export async function updateTeamAllocation(
  id: string,
  projectId: string,
  data: {
    allocationPct?: number
    roleOnProject?: string
    startDate?: string
    endDate?: string
  }
): Promise<{ error?: string }> {
  try {
    db.update(projectTeamAllocation)
      .set({
        ...(data.allocationPct !== undefined && { allocationPct: data.allocationPct }),
        ...(data.roleOnProject !== undefined && { roleOnProject: data.roleOnProject }),
        ...(data.startDate !== undefined && { startDate: data.startDate || null }),
        ...(data.endDate !== undefined && { endDate: data.endDate || null }),
      })
      .where(eq(projectTeamAllocation.id, id))
      .run()

    revalidatePath('/projects')
    revalidatePath(`/projects/${projectId}`)
  } catch (err) {
    console.error('[updateTeamAllocation]', err)
    return { error: 'Failed to update allocation. Please try again.' }
  }

  return {}
}

export async function removeTeamAllocation(id: string, projectId: string): Promise<{ error?: string }> {
  try {
    db.delete(projectTeamAllocation).where(eq(projectTeamAllocation.id, id)).run()

    revalidatePath('/projects')
    revalidatePath(`/projects/${projectId}`)
  } catch (err) {
    console.error('[removeTeamAllocation]', err)
    return { error: 'Failed to remove team member. Please try again.' }
  }

  return {}
}
