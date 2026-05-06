'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { accounts, accountTeam, accountFocusAreas, stakeholders, accountActions, markets, teamMembers } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

// ── Shared revalidation ──────────────────────────────────────────────────────

function revalidateClients() {
  revalidatePath('/clients', 'layout')
}

// ── Account ──────────────────────────────────────────────────────────────────

export interface AccountEditData {
  category: string
  tier: string
  rightToWin: string | null
  overview: string
  differentiation: string
  competitiveNotes: string
  revenuePotentialNearUsd: number | null
  revenuePotential3yrUsd: number | null
}

export async function updateAccount(id: string, data: AccountEditData): Promise<{ error?: string }> {
  try {
    db.update(accounts).set({
      category: data.category,
      tier: data.tier,
      rightToWin: data.rightToWin || null,
      overview: data.overview,
      differentiation: data.differentiation,
      competitiveNotes: data.competitiveNotes,
      revenuePotentialNearUsd: data.revenuePotentialNearUsd,
      revenuePotential3yrUsd: data.revenuePotential3yrUsd,
      updatedAt: new Date().toISOString(),
    }).where(eq(accounts.id, id)).run()
    revalidateClients()
  } catch (err) {
    console.error('[updateAccount]', err)
    return { error: 'Failed to save account. Please try again.' }
  }

  return {}
}

// ── Focus Areas ───────────────────────────────────────────────────────────────

export async function updateFocusAreas(accountId: string, areas: string[]): Promise<{ error?: string }> {
  try {
    db.delete(accountFocusAreas).where(eq(accountFocusAreas.accountId, accountId)).run()
    const validAreas = areas
      .map((areaText, i) => ({ areaText: areaText.trim(), sortOrder: i }))
      .filter((a) => a.areaText)
    if (validAreas.length > 0) {
      db.insert(accountFocusAreas).values(
        validAreas.map((a) => ({
          id: crypto.randomUUID(),
          accountId,
          areaText: a.areaText,
          sortOrder: a.sortOrder,
        }))
      ).run()
    }
    revalidateClients()
  } catch (err) {
    console.error('[updateFocusAreas]', err)
    return { error: 'Failed to save focus areas. Please try again.' }
  }

  return {}
}

// ── Flying Formation ─────────────────────────────────────────────────────────

export interface FormationMemberData {
  accountId: string
  personId: string | null
  personName: string
  role: string
  title: string
  sortOrder: number
}

export async function saveFormationMember(id: string | null, data: FormationMemberData): Promise<{ error?: string }> {
  try {
    if (id) {
      db.update(accountTeam).set({
        personId: data.personId,
        personName: data.personName,
        role: data.role,
        title: data.title,
        sortOrder: data.sortOrder,
      }).where(eq(accountTeam.id, id)).run()
    } else {
      db.insert(accountTeam).values({
        id: crypto.randomUUID(),
        accountId: data.accountId,
        personId: data.personId,
        personName: data.personName,
        role: data.role,
        title: data.title,
        sortOrder: data.sortOrder,
      }).run()
    }
    revalidateClients()
  } catch (err) {
    console.error('[saveFormationMember]', err)
    return { error: 'Failed to save team member. Please try again.' }
  }

  return {}
}

export async function getTeamMembersForAction(): Promise<{ id: string; name: string; level: string }[]> {
  return db.select({ id: teamMembers.id, name: teamMembers.name, level: teamMembers.level })
    .from(teamMembers)
    .orderBy(teamMembers.sortOrder)
    .all()
}

export async function deleteFormationMember(id: string): Promise<{ error?: string }> {
  try {
    db.delete(accountTeam).where(eq(accountTeam.id, id)).run()
    revalidateClients()
  } catch (err) {
    console.error('[deleteFormationMember]', err)
    return { error: 'Failed to remove team member. Please try again.' }
  }

  return {}
}

// ── Stakeholders ─────────────────────────────────────────────────────────────

export interface StakeholderData {
  accountId: string
  name: string
  title: string
  engagementStatus: string
  areasOfCollaboration: string[]
  isPriorityFocus: boolean
}

export async function saveStakeholder(id: string | null, data: StakeholderData): Promise<{ error?: string }> {
  try {
    if (id) {
      db.update(stakeholders).set({
        name: data.name,
        title: data.title,
        engagementStatus: data.engagementStatus,
        areasOfCollaboration: JSON.stringify(data.areasOfCollaboration),
        isPriorityFocus: data.isPriorityFocus ? 1 : 0,
      }).where(eq(stakeholders.id, id)).run()
    } else {
      db.insert(stakeholders).values({
        id: crypto.randomUUID(),
        accountId: data.accountId,
        parentId: null,
        name: data.name,
        title: data.title,
        engagementStatus: data.engagementStatus,
        areasOfCollaboration: JSON.stringify(data.areasOfCollaboration),
        isPriorityFocus: data.isPriorityFocus ? 1 : 0,
        notes: '',
      }).run()
    }
    revalidateClients()
  } catch (err) {
    console.error('[saveStakeholder]', err)
    return { error: 'Failed to save stakeholder. Please try again.' }
  }

  return {}
}

export async function updateStakeholderEngagement(
  id: string,
  engagementStatus: string,
  isPriorityFocus: boolean
): Promise<{ error?: string }> {
  try {
    db.update(stakeholders).set({
      engagementStatus,
      isPriorityFocus: isPriorityFocus ? 1 : 0,
    }).where(eq(stakeholders.id, id)).run()
    revalidateClients()
  } catch (err) {
    console.error('[updateStakeholderEngagement]', err)
    return { error: 'Failed to update stakeholder. Please try again.' }
  }

  return {}
}

export async function deleteStakeholder(id: string): Promise<{ error?: string }> {
  try {
    db.delete(stakeholders).where(eq(stakeholders.id, id)).run()
    revalidateClients()
  } catch (err) {
    console.error('[deleteStakeholder]', err)
    return { error: 'Failed to delete stakeholder. Please try again.' }
  }

  return {}
}

// ── Account Actions ──────────────────────────────────────────────────────────

export interface ActionData {
  accountId: string
  description: string
  actionType: string
  owner: string
  targetDate: string | null
  status?: string // optional — defaults to 'pending' on insert
}

export async function saveAction(id: string | null, data: ActionData): Promise<{ error?: string }> {
  try {
    if (id) {
      db.update(accountActions).set({
        description: data.description,
        actionType: data.actionType,
        owner: data.owner,
        targetDate: data.targetDate || null,
        status: data.status ?? 'pending',
      }).where(eq(accountActions.id, id)).run()
    } else {
      db.insert(accountActions).values({
        id: crypto.randomUUID(),
        accountId: data.accountId,
        description: data.description,
        actionType: data.actionType,
        owner: data.owner,
        targetDate: data.targetDate || null,
        status: 'pending',
        createdAt: new Date().toISOString(),
      }).run()
    }
    revalidateClients()
  } catch (err) {
    console.error('[saveAction]', err)
    return { error: 'Failed to save action. Please try again.' }
  }

  return {}
}

export async function updateActionStatus(id: string, status: string): Promise<{ error?: string }> {
  try {
    db.update(accountActions).set({ status }).where(eq(accountActions.id, id)).run()
    revalidateClients()
  } catch (err) {
    console.error('[updateActionStatus]', err)
    return { error: 'Failed to update action status. Please try again.' }
  }

  return {}
}

export async function deleteAction(id: string): Promise<{ error?: string }> {
  try {
    db.delete(accountActions).where(eq(accountActions.id, id)).run()
    revalidateClients()
  } catch (err) {
    console.error('[deleteAction]', err)
    return { error: 'Failed to delete action. Please try again.' }
  }

  return {}
}

// ── Market Strategy ──────────────────────────────────────────────────────────

export async function updateMarketStrategy(
  marketId: string,
  data: { strategyTrends: string[]; consultingImplications: string[] }
): Promise<{ error?: string }> {
  try {
    db.update(markets).set({
      strategyTrends: JSON.stringify(data.strategyTrends.filter((t) => t.trim())),
      consultingImplications: JSON.stringify(data.consultingImplications.filter((c) => c.trim())),
      updatedAt: new Date().toISOString(),
    }).where(eq(markets.id, marketId)).run()
    revalidateClients()
  } catch (err) {
    console.error('[updateMarketStrategy]', err)
    return { error: 'Failed to save market strategy. Please try again.' }
  }

  return {}
}
