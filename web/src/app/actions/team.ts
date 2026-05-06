'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { teamMembers, teamMemberFiles, opportunityTeam, teamMemberCapabilities, subCapabilities } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import type { TeamMemberProfileData, TeamMemberFileData } from '@/lib/types/team'
import type { TeamCapabilityEntry, CompetencyLevel } from '@/lib/types/capabilities'

// ── Profile ────────────────────────────────────────────────────────────────────

export async function updateTeamMemberProfile(
  id: string,
  data: TeamMemberProfileData
): Promise<{ error?: string }> {
  try {
    await db.update(teamMembers)
      .set({
        additionalTitle: data.additionalTitle || null,
        bio: data.bio || null,
        email: data.email || null,
        photoUrl: data.photoUrl || null,
        linkedinUrl: data.linkedinUrl || null,
        startDate: data.startDate || null,
        baseMarket: data.baseMarket || null,
      })
      .where(eq(teamMembers.id, id))
      

    revalidatePath('/team')
    revalidatePath(`/team/${id}`)
  } catch (err) {
    console.error('[updateTeamMemberProfile]', err)
    return { error: 'Failed to save profile. Please try again.' }
  }

  return {}
}

// ── Files ──────────────────────────────────────────────────────────────────────

export async function addTeamMemberFile(
  memberId: string,
  data: TeamMemberFileData
): Promise<{ error?: string }> {
  try {
    await db.insert(teamMemberFiles)
      .values({
        id: crypto.randomUUID(),
        memberId,
        label: data.label,
        filePath: data.filePath,
        fileType: data.fileType,
        uploadedAt: new Date().toISOString(),
      })
      

    revalidatePath(`/team/${memberId}`)
  } catch (err) {
    console.error('[addTeamMemberFile]', err)
    return { error: 'Failed to add file. Please try again.' }
  }

  return {}
}

export async function deleteTeamMemberFile(
  fileId: string,
  memberId: string
): Promise<{ error?: string }> {
  try {
    await db.delete(teamMemberFiles).where(eq(teamMemberFiles.id, fileId))
    revalidatePath(`/team/${memberId}`)
  } catch (err) {
    console.error('[deleteTeamMemberFile]', err)
    return { error: 'Failed to delete file. Please try again.' }
  }

  return {}
}

// ── Opportunity team ───────────────────────────────────────────────────────────

export async function addOpportunityTeamMember(data: {
  opportunityId: string
  teamMemberId: string
  roleOnOpportunity: string
  allocationPct?: number | null
  startDate?: string | null
  endDate?: string | null
}): Promise<{ error?: string }> {
  try {
    await db.insert(opportunityTeam)
      .values({
        id: crypto.randomUUID(),
        opportunityId: data.opportunityId,
        teamMemberId: data.teamMemberId,
        roleOnOpportunity: data.roleOnOpportunity,
        allocationPct: data.allocationPct ?? null,
        startDate: data.startDate || null,
        endDate: data.endDate || null,
        createdAt: new Date().toISOString(),
      })
      

    revalidatePath('/team')
    revalidatePath('/pipeline')
    revalidatePath(`/pipeline/${data.opportunityId}`)
  } catch (err) {
    console.error('[addOpportunityTeamMember]', err)
    return { error: 'Failed to add team member. Please try again.' }
  }

  return {}
}

export async function updateOpportunityTeamMember(
  id: string,
  data: {
    roleOnOpportunity: string
    opportunityId: string
    allocationPct?: number | null
    startDate?: string | null
    endDate?: string | null
  }
): Promise<{ error?: string }> {
  try {
    await db.update(opportunityTeam)
      .set({
        roleOnOpportunity: data.roleOnOpportunity,
        allocationPct: data.allocationPct ?? null,
        startDate: data.startDate || null,
        endDate: data.endDate || null,
      })
      .where(eq(opportunityTeam.id, id))
      

    revalidatePath('/team')
    revalidatePath('/pipeline')
    revalidatePath(`/pipeline/${data.opportunityId}`)
  } catch (err) {
    console.error('[updateOpportunityTeamMember]', err)
    return { error: 'Failed to update team member. Please try again.' }
  }

  return {}
}

export async function removeOpportunityTeamMember(
  id: string,
  opportunityId: string
): Promise<{ error?: string }> {
  try {
    await db.delete(opportunityTeam).where(eq(opportunityTeam.id, id))
    revalidatePath('/team')
    revalidatePath('/pipeline')
    revalidatePath(`/pipeline/${opportunityId}`)
  } catch (err) {
    console.error('[removeOpportunityTeamMember]', err)
    return { error: 'Failed to remove team member. Please try again.' }
  }

  return {}
}

// ── Capability mappings ─────────────────────────────────────────────────────────

export async function addTeamMemberCapability(
  teamMemberId: string,
  data: TeamCapabilityEntry,
  options?: { capabilitySlug?: string }
): Promise<{ error?: string }> {
  // Validation 1: Champion must have at least one market
  if (data.role === 'champion' && (!data.market || data.market.length === 0)) {
    return { error: 'Champions must be assigned to at least one market.' }
  }

  // Validation 2: Practitioner market → always null
  const market = data.role === 'practitioner' ? null : (data.market && data.market.length > 0 ? JSON.stringify(data.market) : null)

  if (data.role === 'champion') {
    // Fetch sub-capability once for validation + human-readable errors
    const subCap = (await db.select({ name: subCapabilities.name, domain: subCapabilities.domain })
      .from(subCapabilities)
      .where(eq(subCapabilities.id, data.subCapabilityId))
      )[0]
    const subCapName = subCap?.name ?? 'this sub-capability'

    // Validation 3: Max 1 champion per sub-capability per market.
    // All sub-capabilities are now domain-specific — one champion per sub-cap per market.
    if (data.market) {
      for (const m of data.market) {
        const existingInMarket = (await db
          .select({ id: teamMemberCapabilities.id, market: teamMemberCapabilities.market })
          .from(teamMemberCapabilities)
          .where(and(
            eq(teamMemberCapabilities.subCapabilityId, data.subCapabilityId),
            eq(teamMemberCapabilities.role, 'champion'),
          ))
          )
          .filter((r) => {
            try {
              const parsed: string[] = JSON.parse(r.market ?? '[]')
              return parsed.includes(m)
            } catch { return false }
          })

        if (existingInMarket.length > 0) {
          return { error: `A champion for ${subCapName} in ${m} already exists. Only one champion per sub-capability per market is allowed.` }
        }
      }
    }
  }

  try {
    await db.insert(teamMemberCapabilities)
      .values({
        id: crypto.randomUUID(),
        teamMemberId,
        subCapabilityId: data.subCapabilityId,
        role: data.role,
        market,
        competencyLevel: data.competencyLevel ?? null,
        notes: data.notes,
      })
      

    revalidatePath(`/team/${teamMemberId}`)
    revalidatePath('/capabilities')
    if (options?.capabilitySlug) revalidatePath(`/capabilities/${options.capabilitySlug}`)
  } catch (err) {
    console.error('[addTeamMemberCapability]', err)
    return { error: 'Failed to add capability. Please try again.' }
  }

  return {}
}

// TODO: gate this action on editor seniority (ORF level) in a future release
// — only Partners and Principals should be able to set competency levels
export async function updateTeamMemberCapabilityLevel(
  id: string,
  competencyLevel: CompetencyLevel | null,
  teamMemberId: string,
  options?: { capabilitySlug?: string }
): Promise<{ error?: string }> {
  try {
    await db.update(teamMemberCapabilities)
      .set({ competencyLevel })
      .where(eq(teamMemberCapabilities.id, id))
      

    revalidatePath(`/team/${teamMemberId}`)
    revalidatePath('/capabilities')
    if (options?.capabilitySlug) revalidatePath(`/capabilities/${options.capabilitySlug}`)
  } catch (err) {
    console.error('[updateTeamMemberCapabilityLevel]', err)
    return { error: 'Failed to update competency level. Please try again.' }
  }

  return {}
}

export async function removeTeamMemberCapability(
  id: string,
  teamMemberId: string,
  options?: { capabilitySlug?: string }
): Promise<{ error?: string }> {
  try {
    await db.delete(teamMemberCapabilities).where(eq(teamMemberCapabilities.id, id))
    revalidatePath(`/team/${teamMemberId}`)
    revalidatePath('/capabilities')
    if (options?.capabilitySlug) revalidatePath(`/capabilities/${options.capabilitySlug}`)
  } catch (err) {
    console.error('[removeTeamMemberCapability]', err)
    return { error: 'Failed to remove capability. Please try again.' }
  }

  return {}
}
