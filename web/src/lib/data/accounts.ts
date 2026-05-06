import { db } from '../db'
import { accounts, markets, marketPriorities, accountTeam, accountFocusAreas, stakeholders, accountActions, teamMembers } from '../db/schema'
import { eq, asc } from 'drizzle-orm'
import type { Account, AccountCategory, AccountTier, RightToWin, MarketPriority, PriorityType, TeamRole, TeamMember, AccountDetail, EngagementStatus, ActionType, ActionStatus } from '../types/clients'
import { parseMarket } from './markets'

function parseAccount(raw: typeof accounts.$inferSelect): Account {
  return {
    id: raw.id,
    marketId: raw.marketId,
    name: raw.name,
    category: raw.category as AccountCategory,
    tier: raw.tier as AccountTier,
    rightToWin: raw.rightToWin as RightToWin | null,
    overview: raw.overview ?? '',
    differentiation: raw.differentiation ?? '',
    competitiveNotes: raw.competitiveNotes ?? '',
    revenuePotentialNearUsd: raw.revenuePotentialNearUsd,
    revenuePotential3yrUsd: raw.revenuePotential3yrUsd,
    createdAt: raw.createdAt ?? '',
    updatedAt: raw.updatedAt ?? '',
  }
}

export async function getAccounts(): Promise<Account[]> {
  const rows = (await db.select().from(accounts))
  return rows.map(parseAccount)
}

export async function getAccountsByMarket(marketCode: string): Promise<Account[]> {
  const rows = (await db
    .select({ account: accounts })
    .from(accounts)
    .innerJoin(markets, eq(accounts.marketId, markets.id))
    .where(eq(markets.code, marketCode.toUpperCase()))
    )
  return rows.map((r) => parseAccount(r.account))
}

export async function getAccountById(id: string): Promise<Account | null> {
  const row = (await db.select().from(accounts).where(eq(accounts.id, id)))[0]
  return row ? parseAccount(row) : null
}

export async function getAccountDetail(id: string): Promise<AccountDetail | null> {
  const row = (await db
    .select({ account: accounts, market: markets })
    .from(accounts)
    .innerJoin(markets, eq(accounts.marketId, markets.id))
    .where(eq(accounts.id, id))
    )[0]

  if (!row) return null

  const teamRows = (await db.select().from(accountTeam).where(eq(accountTeam.accountId, id)).orderBy(asc(accountTeam.sortOrder)))
  const focusRows = (await db.select().from(accountFocusAreas).where(eq(accountFocusAreas.accountId, id)).orderBy(asc(accountFocusAreas.sortOrder)))
  const stakeholderRows = (await db.select().from(stakeholders).where(eq(stakeholders.accountId, id)))
  const actionRows = (await db.select().from(accountActions).where(eq(accountActions.accountId, id)).orderBy(asc(accountActions.createdAt)))

  return {
    ...parseAccount(row.account),
    market: parseMarket(row.market),
    team: teamRows.map((r) => ({
      id: r.id,
      accountId: r.accountId,
      personId: r.personId ?? null,
      personName: r.personName,
      role: r.role as 'lead' | 'qb' | 'support',
      title: r.title ?? '',
      sortOrder: r.sortOrder ?? 0,
    })),
    focusAreas: focusRows.map((r) => ({
      id: r.id,
      accountId: r.accountId,
      areaText: r.areaText,
      sortOrder: r.sortOrder ?? 0,
    })),
    stakeholders: stakeholderRows.map((r) => ({
      id: r.id,
      accountId: r.accountId,
      parentId: r.parentId ?? null,
      name: r.name,
      title: r.title ?? '',
      engagementStatus: r.engagementStatus as EngagementStatus,
      areasOfCollaboration: JSON.parse(r.areasOfCollaboration ?? '[]'),
      isPriorityFocus: Boolean(r.isPriorityFocus),
      notes: r.notes ?? '',
    })),
    actions: actionRows.map((r) => ({
      id: r.id,
      accountId: r.accountId,
      description: r.description,
      actionType: r.actionType as ActionType,
      owner: r.owner ?? '',
      targetDate: r.targetDate ?? null,
      status: (r.status ?? 'pending') as ActionStatus,
      createdAt: r.createdAt ?? '',
    })),
  }
}

export async function getMarketPriorities(marketId: string): Promise<MarketPriority[]> {
  const rows = (await db
    .select()
    .from(marketPriorities)
    .where(eq(marketPriorities.marketId, marketId))
    .orderBy(asc(marketPriorities.sortOrder))
    )
  return rows.map((r) => ({
    id: r.id,
    marketId: r.marketId,
    year: r.year,
    priorityType: r.priorityType as PriorityType,
    label: r.label,
    description: r.description ?? '',
    sortOrder: r.sortOrder ?? 0,
  }))
}

export async function getTeamMembers(): Promise<TeamMember[]> {
  const rows = (await db
    .select({ id: teamMembers.id, name: teamMembers.name, level: teamMembers.level, sortOrder: teamMembers.sortOrder })
    .from(teamMembers)
    .orderBy(asc(teamMembers.sortOrder))
    )
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    level: r.level as TeamRole,
    sortOrder: r.sortOrder ?? 0,
  }))
}

