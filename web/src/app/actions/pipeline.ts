'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { projects, accounts, opportunityTeam, projectCapabilities } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import type { RevenueYear } from '@/lib/types/pipeline'
import type { PendingTeamEntry } from '@/lib/types/team'
import type { CapabilityTagEntry } from '@/lib/types/capabilities'

// Probability is always locked for exit stages — enforce server-side regardless of what the client sent
const EXIT_STAGE_PROB: Record<string, { pct: number; cat: string }> = {
  'Project Won':           { pct: 100, cat: 'Confirmed Revenue' },
  'Project Lost':          { pct: 0,   cat: 'Low Probability'   },
  'RfP Delayed/Cancelled': { pct: 0,   cat: 'Low Probability'   },
}

function resolveProb(stage: string, pct: number, cat: string): { pct: number; cat: string } {
  return EXIT_STAGE_PROB[stage] ?? { pct, cat }
}

async function resolveAccountId(clientName: string): Promise<string | null> {
  const account = (await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.name, clientName)))[0]
  return account?.id ?? null
}

export interface ProjectFormData {
  name: string
  client: string
  location: string
  stage: string
  estimatedProbabilityPct: number
  probabilityCategory: string
  practiceRevenueSharePct: number
  revenueFixed: RevenueYear[]
  revenueVariableSchedule: RevenueYear[]
  revenueVariableSuccessMetric: string
  likelyCompetitor: string
  assignedBdResource: string
  notes: string
  rfpReleaseDate: string
  rfpSubmissionDate: string
  rfpDocumentLink: string
  proposalCommercialLink: string
  proposalTechnicalLink: string
  pendingBidTeam?:    PendingTeamEntry[]
  pendingCapabilities?: CapabilityTagEntry[]
}

export async function createProject(data: ProjectFormData): Promise<{ error?: string }> {
  const id = crypto.randomUUID()
  const prob = resolveProb(data.stage, data.estimatedProbabilityPct, data.probabilityCategory)

  try {
    await db.insert(projects).values({
      id,
      name: data.name,
      client: data.client,
      location: data.location,
      stage: data.stage,
      archived: false,
      estimatedProbabilityPct: prob.pct,
      probabilityCategory: prob.cat,
      practiceRevenueSharePct: data.practiceRevenueSharePct,
      revenueFixed: JSON.stringify(data.revenueFixed),
      revenueVariableSchedule: JSON.stringify(data.revenueVariableSchedule),
      revenueVariableSuccessMetric: data.revenueVariableSuccessMetric,
      likelyCompetitor: data.likelyCompetitor,
      assignedBdResource: data.assignedBdResource,
      notes: data.notes,
      accountId: await resolveAccountId(data.client),
      rfpReleaseDate: data.rfpReleaseDate || null,
      rfpSubmissionDate: data.rfpSubmissionDate || null,
      rfpDocumentLink: data.rfpDocumentLink || null,
      proposalCommercialLink: data.proposalCommercialLink || null,
      proposalTechnicalLink: data.proposalTechnicalLink || null,
    })

    // Batch-insert bid team members
    if (data.pendingBidTeam?.length) {
      await db.insert(opportunityTeam).values(
        data.pendingBidTeam.map((entry) => ({
          id: crypto.randomUUID(),
          opportunityId: id,
          teamMemberId: entry.teamMemberId,
          roleOnOpportunity: entry.roleOnOpportunity,
          allocationPct: entry.allocationPct ?? undefined,
          startDate: entry.startDate ?? undefined,
          endDate: entry.endDate ?? undefined,
        }))
      )
    }

    // Batch-insert capability tags
    if (data.pendingCapabilities?.length) {
      await db.insert(projectCapabilities).values(
        data.pendingCapabilities.map((tag) => ({
          id: crypto.randomUUID(),
          projectId: id,
          subCapabilityId: tag.subCapabilityId,
          isPrimary: tag.isPrimary,
        }))
      )
    }
  } catch (err) {
    console.error('[createProject]', err)
    return { error: 'Failed to create opportunity. Please try again.' }
  }

  revalidatePath('/pipeline')
  revalidatePath('/capabilities')
  revalidatePath('/dashboard')
  redirect(`/pipeline/${id}`)
}

export async function updateProject(id: string, data: ProjectFormData): Promise<{ error?: string }> {
  const prob = resolveProb(data.stage, data.estimatedProbabilityPct, data.probabilityCategory)

  try {
    await db.update(projects).set({
      name: data.name,
      client: data.client,
      location: data.location,
      stage: data.stage,
      estimatedProbabilityPct: prob.pct,
      probabilityCategory: prob.cat,
      practiceRevenueSharePct: data.practiceRevenueSharePct,
      revenueFixed: JSON.stringify(data.revenueFixed),
      revenueVariableSchedule: JSON.stringify(data.revenueVariableSchedule),
      revenueVariableSuccessMetric: data.revenueVariableSuccessMetric,
      likelyCompetitor: data.likelyCompetitor,
      assignedBdResource: data.assignedBdResource,
      notes: data.notes,
      accountId: await resolveAccountId(data.client),
      rfpReleaseDate: data.rfpReleaseDate || null,
      rfpSubmissionDate: data.rfpSubmissionDate || null,
      rfpDocumentLink: data.rfpDocumentLink || null,
      proposalCommercialLink: data.proposalCommercialLink || null,
      proposalTechnicalLink: data.proposalTechnicalLink || null,
      updatedAt: new Date().toISOString(),
    }).where(eq(projects.id, id))

    // Delete-and-reinsert capability tags (safe — no FK children on projectCapabilities)
    await db.delete(projectCapabilities).where(eq(projectCapabilities.projectId, id))
    if (data.pendingCapabilities?.length) {
      await db.insert(projectCapabilities).values(
        data.pendingCapabilities.map((tag) => ({
          id: crypto.randomUUID(),
          projectId: id,
          subCapabilityId: tag.subCapabilityId,
          isPrimary: tag.isPrimary,
        }))
      )
    }
  } catch (err) {
    console.error('[updateProject]', err)
    return { error: 'Failed to save changes. Please try again.' }
  }

  revalidatePath('/pipeline')
  revalidatePath(`/pipeline/${id}`)
  revalidatePath('/capabilities')
  revalidatePath('/dashboard')
  redirect(`/pipeline/${id}`)
}

export async function updateProjectFromProjectView(id: string, data: ProjectFormData): Promise<{ error?: string }> {
  const prob = resolveProb(data.stage, data.estimatedProbabilityPct, data.probabilityCategory)

  try {
    await db.update(projects).set({
      name: data.name,
      client: data.client,
      location: data.location,
      stage: data.stage,
      estimatedProbabilityPct: prob.pct,
      probabilityCategory: prob.cat,
      practiceRevenueSharePct: data.practiceRevenueSharePct,
      revenueFixed: JSON.stringify(data.revenueFixed),
      revenueVariableSchedule: JSON.stringify(data.revenueVariableSchedule),
      revenueVariableSuccessMetric: data.revenueVariableSuccessMetric,
      likelyCompetitor: data.likelyCompetitor,
      assignedBdResource: data.assignedBdResource,
      notes: data.notes,
      accountId: await resolveAccountId(data.client),
      rfpReleaseDate: data.rfpReleaseDate || null,
      rfpSubmissionDate: data.rfpSubmissionDate || null,
      rfpDocumentLink: data.rfpDocumentLink || null,
      proposalCommercialLink: data.proposalCommercialLink || null,
      proposalTechnicalLink: data.proposalTechnicalLink || null,
      updatedAt: new Date().toISOString(),
    }).where(eq(projects.id, id))

    // Delete-and-reinsert capability tags
    await db.delete(projectCapabilities).where(eq(projectCapabilities.projectId, id))
    if (data.pendingCapabilities?.length) {
      await db.insert(projectCapabilities).values(
        data.pendingCapabilities.map((tag) => ({
          id: crypto.randomUUID(),
          projectId: id,
          subCapabilityId: tag.subCapabilityId,
          isPrimary: tag.isPrimary,
        }))
      )
    }
  } catch (err) {
    console.error('[updateProjectFromProjectView]', err)
    return { error: 'Failed to save changes. Please try again.' }
  }

  revalidatePath('/pipeline')
  revalidatePath(`/pipeline/${id}`)
  revalidatePath('/projects')
  revalidatePath(`/projects/${id}`)
  revalidatePath('/capabilities')
  revalidatePath('/dashboard')
  redirect(`/projects/${id}`)
}

export async function archiveProject(id: string): Promise<{ error?: string }> {
  try {
    await db.update(projects).set({
      archived: true,
      updatedAt: new Date().toISOString(),
    }).where(eq(projects.id, id))
  } catch (err) {
    console.error('[archiveProject]', err)
    return { error: 'Failed to archive opportunity. Please try again.' }
  }

  revalidatePath('/pipeline')
  revalidatePath('/dashboard')
  redirect('/pipeline')
}

export async function unarchiveProject(id: string): Promise<{ error?: string }> {
  try {
    await db.update(projects).set({
      archived: false,
      updatedAt: new Date().toISOString(),
    }).where(eq(projects.id, id))

    revalidatePath('/pipeline')
    revalidatePath(`/pipeline/${id}`)
    revalidatePath('/dashboard')
  } catch (err) {
    console.error('[unarchiveProject]', err)
    return { error: 'Failed to unarchive opportunity. Please try again.' }
  }

  return {}
}
