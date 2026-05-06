import { db } from '../db'
import {
  capabilities as capsTable,
  subCapabilities as subCapsTable,
  projectCapabilities as projCapsTable,
  teamMemberCapabilities as tmCapsTable,
  capabilityAssets as assetsTable,
  projects as projectsTable,
  teamMembers,
  opportunityTeam as oppTeamTable,
  projectTeamAllocation as projAllocTable,
} from '../db/schema'
import { eq, and, inArray, asc } from 'drizzle-orm'
import { getWonProjectIds, activePipelineCondition } from './_helpers'
import type {
  CapabilityWithMetrics,
  CapabilityDetail,
  SubCapabilityWithStats,
  SubCapabilityDetail,
  TeamMemberCapabilityDetail,
  SubCapabilityGrouped,
  TaggedProject,
  CapabilityAsset,
  AssetType,
  CapabilityRole,
  CapabilityDomain,
  CapabilityMaturity,
  CapabilityMaturitySummary,
  CapabilityOrientation,
  CompetencyLevel,
} from '../types/capabilities'
import type { GeographicMarket } from '../types/pipeline'

// ── Private helpers ────────────────────────────────────────────────────────────

/** Parse the market DB column (stored as JSON array string) → GeographicMarket[] | null */
function parseMarket(raw: string | null | undefined): GeographicMarket[] | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed as GeographicMarket[]
    return [parsed as GeographicMarket]   // legacy: single string stored without JSON
  } catch {
    return [raw as GeographicMarket]      // legacy: raw string, not JSON-encoded
  }
}


/** Parse revenueFixed JSON blob and sum thisYear + future years only.
 *  Applies the forward-looking revenue rule: no past-year revenue in metrics. */
function sumForwardRevenue(revenueFixedJson: string, practiceRevenueSharePct: number): number {
  try {
    const currentYear = new Date().getFullYear()
    const schedule: { year: number; amountUSD: number }[] = JSON.parse(revenueFixedJson)
    const total = schedule
      .filter((e) => e.year >= currentYear)
      .reduce((acc, e) => acc + e.amountUSD, 0)
    return total * (practiceRevenueSharePct / 100)
  } catch {
    return 0
  }
}

/**
 * Build a Map<memberId, Set<projectId>> for platform engagement counts.
 * Batches opportunityTeam + projectTeamAllocation for a set of member IDs.
 * Used internally to derive platformProjectCount without N+1 queries.
 */
async function buildMemberProjectMap(memberIds: string[]): Promise<Map<string, Set<string>>> {
  const map = new Map<string, Set<string>>()
  if (memberIds.length === 0) return map

  // Opportunity team memberships
  const oppRows = (await db
    .select({ teamMemberId: oppTeamTable.teamMemberId, projectId: oppTeamTable.opportunityId })
    .from(oppTeamTable)
    .where(inArray(oppTeamTable.teamMemberId, memberIds))
    )

  for (const r of oppRows) {
    const set = map.get(r.teamMemberId) ?? new Set()
    set.add(r.projectId)
    map.set(r.teamMemberId, set)
  }

  // Project team allocations
  const allocRows = (await db
    .select({ teamMemberId: projAllocTable.teamMemberId, projectId: projAllocTable.projectId })
    .from(projAllocTable)
    .where(inArray(projAllocTable.teamMemberId, memberIds))
    )

  for (const r of allocRows) {
    const set = map.get(r.teamMemberId) ?? new Set()
    set.add(r.projectId)
    map.set(r.teamMemberId, set)
  }

  return map
}

// ── Exported query functions ───────────────────────────────────────────────────

/**
 * All 7 capability areas with computed metrics.
 * Used by: /capabilities index page
 */
export async function getCapabilities(): Promise<CapabilityWithMetrics[]> {
  // Load all data — postgres-js queries are async; await each chain.
  const caps = (await db.select().from(capsTable).orderBy(asc(capsTable.sortOrder)))
  if (caps.length === 0) return []

  const subs = (await db.select().from(subCapsTable).orderBy(asc(subCapsTable.sortOrder)))
  const subIds = subs.map((s) => s.id)

  // All project capability tags with project stage/archived/revenue info
  const projCapRows = subIds.length
    ? (await db
        .select({
          id:            projCapsTable.id,
          projectId:     projCapsTable.projectId,
          subCapId:      projCapsTable.subCapabilityId,
          isPrimary:     projCapsTable.isPrimary,
          stage:         projectsTable.stage,
          archived:      projectsTable.archived,
          revenueFixed:  projectsTable.revenueFixed,
          practiceSharePct:     projectsTable.practiceRevenueSharePct,
        })
        .from(projCapsTable)
        .innerJoin(projectsTable, eq(projCapsTable.projectId, projectsTable.id))
        .where(inArray(projCapsTable.subCapabilityId, subIds))
        )
    : []

  // All team member capability mappings (only fields needed for index page metrics)
  const tmCapRows = subIds.length
    ? (await db
        .select({ teamMemberId: tmCapsTable.teamMemberId, subCapId: tmCapsTable.subCapabilityId })
        .from(tmCapsTable)
        .where(inArray(tmCapsTable.subCapabilityId, subIds))
        )
    : []

  // Asset counts per capability
  const assetRows = (await db.select({ capId: assetsTable.capabilityId }).from(assetsTable))

  // Build sub-cap lookup by capabilityId
  const subsByCapId = new Map<string, typeof subs>()
  for (const s of subs) {
    const list = subsByCapId.get(s.capabilityId) ?? []
    list.push(s)
    subsByCapId.set(s.capabilityId, list)
  }

  // Project counts per sub-cap
  const projCountBySubId = new Map<string, Set<string>>() // subCapId → Set of projectIds
  for (const r of projCapRows) {
    const set = projCountBySubId.get(r.subCapId) ?? new Set()
    set.add(r.projectId)
    projCountBySubId.set(r.subCapId, set)
  }

  // Member counts per sub-cap
  const memberCountBySubId = new Map<string, Set<string>>() // subCapId → Set of memberIds
  for (const r of tmCapRows) {
    const set = memberCountBySubId.get(r.subCapId) ?? new Set()
    set.add(r.teamMemberId)
    memberCountBySubId.set(r.subCapId, set)
  }

  const EXIT_STAGES = new Set(['Project Won', 'Project Lost', 'RfP Delayed/Cancelled'])

  // Active pipeline count per sub-cap (non-exit, non-archived)
  const activePipelineBySubId = new Map<string, Set<string>>() // subCapId → Set of projectIds
  for (const r of projCapRows) {
    if (!EXIT_STAGES.has(r.stage) && !r.archived) {
      const set = activePipelineBySubId.get(r.subCapId) ?? new Set()
      set.add(r.projectId)
      activePipelineBySubId.set(r.subCapId, set)
    }
  }

  // Won project IDs — needed for revenue calcs below
  const wonIds = new Set(await getWonProjectIds())

  // Revenue per sub-cap from Won projects (forward-looking, deduped per project per sub-cap)
  const revenueBySubId = new Map<string, number>()
  const wonProjSeenBySubId = new Map<string, Set<string>>()
  for (const r of projCapRows) {
    if (wonIds.has(r.projectId)) {
      const seen = wonProjSeenBySubId.get(r.subCapId) ?? new Set()
      if (!seen.has(r.projectId)) {
        seen.add(r.projectId)
        wonProjSeenBySubId.set(r.subCapId, seen)
        revenueBySubId.set(r.subCapId, (revenueBySubId.get(r.subCapId) ?? 0) + sumForwardRevenue(r.revenueFixed, r.practiceSharePct))
      }
    }
  }

  // Asset counts per capability
  const assetCountByCapId = new Map<string, number>()
  for (const r of assetRows) {
    assetCountByCapId.set(r.capId, (assetCountByCapId.get(r.capId) ?? 0) + 1)
  }

  return caps.map((cap) => {
    const capSubs = subsByCapId.get(cap.id) ?? []
    const capSubIds = new Set(capSubs.map((s) => s.id))

    // Project tags for this capability's sub-caps
    const capProjRows = projCapRows.filter((r) => capSubIds.has(r.subCapId))

    // Active pipeline count
    const activePipelineCount = new Set(
      capProjRows
        .filter((r) => !EXIT_STAGES.has(r.stage) && !r.archived)
        .map((r) => r.projectId),
    ).size

    // Trailing revenue from Won projects (forward-looking years only).
    // Deduplicate by projectId first — a project tagged to multiple sub-caps in the same
    // capability area must only contribute its revenue once.
    const wonProjRows = capProjRows.filter((r) => wonIds.has(r.projectId))
    const uniqueWonProjs = new Map<string, typeof wonProjRows[0]>()
    for (const r of wonProjRows) {
      if (!uniqueWonProjs.has(r.projectId)) uniqueWonProjs.set(r.projectId, r)
    }
    const trailingRevenueUSD = [...uniqueWonProjs.values()].reduce(
      (acc, r) => acc + sumForwardRevenue(r.revenueFixed, r.practiceSharePct),
      0,
    )

    // Team depth: distinct members across all sub-caps in this capability
    const teamDepth = new Set(
      tmCapRows.filter((r) => capSubIds.has(r.subCapId)).map((r) => r.teamMemberId),
    ).size

    const subCapabilities: SubCapabilityWithStats[] = capSubs.map((s) => ({
      id:                  s.id,
      capabilityId:        s.capabilityId,
      name:                s.name,
      slug:                s.slug,
      description:         s.description,
      sortOrder:           s.sortOrder,
      domain:              s.domain as CapabilityDomain,
      maturity:            (s.maturity ?? 'core') as CapabilityMaturity,
      projectCount:        projCountBySubId.get(s.id)?.size ?? 0,
      memberCount:         memberCountBySubId.get(s.id)?.size ?? 0,
      activePipelineCount: activePipelineBySubId.get(s.id)?.size ?? 0,
      revenueUSD:          revenueBySubId.get(s.id) ?? 0,
    }))

    const maturities = new Set(subCapabilities.map((s) => s.maturity))
    const maturitySummary: CapabilityMaturitySummary = maturities.size === 1 ? [...maturities][0] : 'mixed'

    return {
      id:                  cap.id,
      name:                cap.name,
      slug:                cap.slug,
      description:         cap.description,
      maturity:            cap.maturity as 'core' | 'incubating',
      iconName:            cap.iconName,
      sortOrder:           cap.sortOrder,
      orientation:         cap.orientation as CapabilityOrientation,
      domainApplicability: cap.domainApplicability as CapabilityDomain,
      leadId:              cap.leadId ?? null,
      createdAt:           cap.createdAt ?? '',
      updatedAt:           cap.updatedAt ?? '',
      subCapabilities,
      activePipelineCount,
      trailingRevenueUSD,
      teamDepth,
      assetCount:          assetCountByCapId.get(cap.id) ?? 0,
      maturitySummary,
    }
  })
}

/**
 * Full detail for a single capability area, by slug.
 * Used by: /capabilities/[slug] detail page
 */
export async function getCapabilityBySlug(slug: string): Promise<CapabilityDetail | null> {
  const cap = (await db.select().from(capsTable).where(eq(capsTable.slug, slug)))[0]
  if (!cap) return null

  const subs = (await db
    .select()
    .from(subCapsTable)
    .where(eq(subCapsTable.capabilityId, cap.id))
    .orderBy(asc(subCapsTable.sortOrder))
    )

  const subIds = subs.map((s) => s.id)

  // Tagged projects (with project detail)
  const projCapRows = subIds.length
    ? (await db
        .select({
          pcId:         projCapsTable.id,
          projectId:    projCapsTable.projectId,
          subCapId:     projCapsTable.subCapabilityId,
          isPrimary:    projCapsTable.isPrimary,
          projectName:  projectsTable.name,
          client:       projectsTable.client,
          location:     projectsTable.location,
          stage:        projectsTable.stage,
          archived:     projectsTable.archived,
          revenueFixed: projectsTable.revenueFixed,
          practiceSharePct:    projectsTable.practiceRevenueSharePct,
        })
        .from(projCapsTable)
        .innerJoin(projectsTable, eq(projCapsTable.projectId, projectsTable.id))
        .where(and(inArray(projCapsTable.subCapabilityId, subIds), eq(projectsTable.archived, false)))
        )
    : []

  // Team member capability mappings
  const tmCapRows = subIds.length
    ? (await db
        .select({
          id:              tmCapsTable.id,
          memberId:        tmCapsTable.teamMemberId,
          subCapId:        tmCapsTable.subCapabilityId,
          role:            tmCapsTable.role,
          market:          tmCapsTable.market,
          competencyLevel: tmCapsTable.competencyLevel,
          notes:           tmCapsTable.notes,
          memberName:      teamMembers.name,
        })
        .from(tmCapsTable)
        .innerJoin(teamMembers, eq(tmCapsTable.teamMemberId, teamMembers.id))
        .where(inArray(tmCapsTable.subCapabilityId, subIds))
        )
    : []

  // Assets
  const assetRows = (await db
    .select()
    .from(assetsTable)
    .where(eq(assetsTable.capabilityId, cap.id))
    .orderBy(asc(assetsTable.createdAt))
    )

  // All team members (for the add-team-member form on the capability page)
  const allTeamMemberRows = (await db
    .select({ id: teamMembers.id, name: teamMembers.name })
    .from(teamMembers)
    .orderBy(asc(teamMembers.sortOrder))
    )

  // Sub-cap name lookup
  const subNameMap = new Map(subs.map((s) => [s.id, s.name]))

  // Project counts per sub-cap
  const projCountBySubId = new Map<string, Set<string>>()
  for (const r of projCapRows) {
    const set = projCountBySubId.get(r.subCapId) ?? new Set()
    set.add(r.projectId)
    projCountBySubId.set(r.subCapId, set)
  }

  // Member counts per sub-cap
  const memberCountBySubId = new Map<string, Set<string>>()
  for (const r of tmCapRows) {
    const set = memberCountBySubId.get(r.subCapId) ?? new Set()
    set.add(r.memberId)
    memberCountBySubId.set(r.subCapId, set)
  }

  // ── platformProjectCount derivation (batched, no N+1) ──────────────────────
  // Build Set<projectId> per sub-cap from projCapRows
  const projsBySubCapId = new Map<string, Set<string>>()
  for (const r of projCapRows) {
    const set = projsBySubCapId.get(r.subCapId) ?? new Set()
    set.add(r.projectId)
    projsBySubCapId.set(r.subCapId, set)
  }

  // Batch load member → project sets (opportunityTeam + projectTeamAllocation)
  const memberIds = [...new Set(tmCapRows.map((r) => r.memberId))]
  const memberProjectMap = await buildMemberProjectMap(memberIds)

  const EXIT_STAGES = new Set(['Project Won', 'Project Lost', 'RfP Delayed/Cancelled'])
  const wonIds = new Set(await getWonProjectIds())

  // Derived metrics
  const activePipelineCount = new Set(
    projCapRows.filter((r) => !EXIT_STAGES.has(r.stage)).map((r) => r.projectId),
  ).size

  // Deduplicate by projectId to avoid double-counting multi-tagged won projects
  const wonProjRowsDetail = projCapRows.filter((r) => wonIds.has(r.projectId))
  const uniqueWonProjsDetail = new Map<string, typeof wonProjRowsDetail[0]>()
  for (const r of wonProjRowsDetail) {
    if (!uniqueWonProjsDetail.has(r.projectId)) uniqueWonProjsDetail.set(r.projectId, r)
  }
  const trailingRevenueUSD = [...uniqueWonProjsDetail.values()]
    .reduce((acc, r) => acc + sumForwardRevenue(r.revenueFixed, r.practiceSharePct), 0)

  const teamDepth = new Set(tmCapRows.map((r) => r.memberId)).size

  // Pipeline by stage (active only)
  const pipelineByStage: Record<string, number> = {}
  for (const r of projCapRows) {
    if (!EXIT_STAGES.has(r.stage)) {
      pipelineByStage[r.stage] = (pipelineByStage[r.stage] ?? 0) + 1
    }
  }

  // Win rate: submitted = Proposal Submitted | Invited to Pitch | Won | Lost
  // (excludes RfP Delayed/Cancelled — the proposal was never submitted)
  const SUBMITTED_STAGES = new Set(['Proposal Submitted', 'Invited to Pitch', 'Project Won', 'Project Lost'])
  const submittedProjects = new Set(
    projCapRows.filter((r) => SUBMITTED_STAGES.has(r.stage)).map((r) => r.projectId),
  )
  const wonProjects = new Set(
    projCapRows.filter((r) => r.stage === 'Project Won').map((r) => r.projectId),
  )
  const winRate =
    submittedProjects.size >= 5
      ? { submitted: submittedProjects.size, won: wonProjects.size }
      : null

  // Market coverage from won + active tagged projects
  const marketCountMap = new Map<string, number>()
  for (const r of projCapRows) {
    if (!EXIT_STAGES.has(r.stage) || r.stage === 'Project Won') {
      marketCountMap.set(r.location, (marketCountMap.get(r.location) ?? 0) + 1)
    }
  }
  const marketCoverage = [...marketCountMap.entries()]
    .map(([market, projectCount]) => ({ market, projectCount }))
    .sort((a, b) => b.projectCount - a.projectCount)

  // Sub-cap domain lookup (for team mapping enrichment)
  const subDomainMap = new Map(subs.map((s) => [s.id, s.domain as CapabilityDomain]))

  // Revenue per sub-cap from Won projects (within this capability's detail load)
  const revenueBySubIdDetail = new Map<string, number>()
  for (const s of subs) {
    const wonRevenue = [...new Map(
      projCapRows.filter((r) => r.subCapId === s.id && wonIds.has(r.projectId)).map((r) => [r.projectId, r])
    ).values()].reduce((acc, r) => acc + sumForwardRevenue(r.revenueFixed, r.practiceSharePct), 0)
    revenueBySubIdDetail.set(s.id, wonRevenue)
  }

  const subCapabilities: SubCapabilityWithStats[] = subs.map((s) => ({
    id:                  s.id,
    capabilityId:        s.capabilityId,
    name:                s.name,
    slug:                s.slug,
    description:         s.description,
    sortOrder:           s.sortOrder,
    domain:              s.domain as CapabilityDomain,
    maturity:            (s.maturity ?? 'core') as CapabilityMaturity,
    projectCount:        projCountBySubId.get(s.id)?.size ?? 0,
    memberCount:         memberCountBySubId.get(s.id)?.size ?? 0,
    activePipelineCount: new Set(
      projCapRows.filter((r) => r.subCapId === s.id && !EXIT_STAGES.has(r.stage)).map((r) => r.projectId)
    ).size,
    revenueUSD:          revenueBySubIdDetail.get(s.id) ?? 0,
  }))

  const detailMaturities = new Set(subCapabilities.map((s) => s.maturity))
  const detailMaturitySummary: CapabilityMaturitySummary = detailMaturities.size === 1 ? [...detailMaturities][0] : 'mixed'

  // Build tagged project list keyed by (projectId, subCapId) so that a project
  // tagged with multiple sub-caps appears once per pairing — this keeps the
  // sub-capability dropdown counts consistent with the projectCount badge.
  const taggedProjectMap = new Map<string, TaggedProject>()
  for (const r of projCapRows) {
    taggedProjectMap.set(`${r.projectId}-${r.subCapId}`, {
      projectId:         r.projectId,
      projectName:       r.projectName,
      client:            r.client,
      location:          r.location,
      stage:             r.stage,
      isPrimary:         r.isPrimary,
      subCapabilityId:   r.subCapId,
      subCapabilityName: subNameMap.get(r.subCapId) ?? '',
    })
  }

  // Build team mappings with platformProjectCount, sorted champions first
  const COMPETENCY_LEVEL_RANK: Record<string, number> = {
    expert: 4, advanced: 3, proficient: 2, emerging: 1,
  }

  const teamMappings: TeamMemberCapabilityDetail[] = tmCapRows
    .map((r) => {
      const subCapProjectIds = projsBySubCapId.get(r.subCapId) ?? new Set()
      const memberProjectIds = memberProjectMap.get(r.memberId) ?? new Set()
      const platformProjectCount = [...subCapProjectIds].filter((id) => memberProjectIds.has(id)).length

      return {
        id:                   r.id,
        teamMemberId:         r.memberId,
        memberName:           r.memberName,
        subCapabilityId:      r.subCapId,
        role:                 r.role as CapabilityRole,
        market:               parseMarket(r.market),
        competencyLevel:      (r.competencyLevel ?? null) as CompetencyLevel | null,
        notes:                r.notes,
        subCapabilityName:    subNameMap.get(r.subCapId) ?? '',
        subCapabilityDomain:  subDomainMap.get(r.subCapId) ?? 'healthcare',
        capabilityId:         cap.id,
        capabilityName:       cap.name,
        capabilitySlug:       cap.slug,
        platformProjectCount,
      }
    })
    // Sort: champions first, then practitioners; within each group by competencyLevel desc
    .sort((a, b) => {
      if (a.role !== b.role) return a.role === 'champion' ? -1 : 1
      const rankA = a.competencyLevel ? (COMPETENCY_LEVEL_RANK[a.competencyLevel] ?? 0) : 0
      const rankB = b.competencyLevel ? (COMPETENCY_LEVEL_RANK[b.competencyLevel] ?? 0) : 0
      return rankB - rankA
    })

  const assets: CapabilityAsset[] = assetRows.map((a) => ({
    id:              a.id,
    capabilityId:    a.capabilityId,
    subCapabilityId: a.subCapabilityId ?? null,
    name:            a.name,
    type:            a.type as AssetType,
    description:     a.description,
    filePath:        a.filePath,
    uploadedById:    a.uploadedById ?? null,
    createdAt:       a.createdAt ?? '',
    updatedAt:       a.updatedAt ?? '',
  }))

  return {
    id:                  cap.id,
    name:                cap.name,
    slug:                cap.slug,
    description:         cap.description,
    maturity:            cap.maturity as 'core' | 'incubating',
    iconName:            cap.iconName,
    sortOrder:           cap.sortOrder,
    orientation:         (cap.orientation ?? 'vertical') as CapabilityOrientation,
    domainApplicability: cap.domainApplicability as CapabilityDomain,
    leadId:              cap.leadId ?? null,
    createdAt:           cap.createdAt ?? '',
    updatedAt:           cap.updatedAt ?? '',
    subCapabilities,
    activePipelineCount,
    trailingRevenueUSD,
    teamDepth,
    assetCount:          assets.length,
    maturitySummary:     detailMaturitySummary,
    assets,
    teamMappings,
    taggedProjects:      [...taggedProjectMap.values()],
    pipelineByStage,
    winRate,
    marketCoverage,
    allTeamMembers:      allTeamMemberRows,
  }
}

/**
 * Full detail for a single sub-capability, by its slug.
 * Used by: /capabilities/[slug]/[subSlug] detail page
 */
export async function getSubCapabilityBySlug(subSlug: string): Promise<SubCapabilityDetail | null> {
  const sub = (await db
    .select()
    .from(subCapsTable)
    .where(eq(subCapsTable.slug, subSlug))
    )[0]
  if (!sub) return null

  const cap = (await db.select().from(capsTable).where(eq(capsTable.id, sub.capabilityId)))[0]
  if (!cap) return null

  // Tagged projects (non-archived)
  const projCapRows = (await db
    .select({
      projectId:    projCapsTable.projectId,
      isPrimary:    projCapsTable.isPrimary,
      projectName:  projectsTable.name,
      client:       projectsTable.client,
      location:     projectsTable.location,
      stage:        projectsTable.stage,
      archived:     projectsTable.archived,
      revenueFixed: projectsTable.revenueFixed,
      practiceSharePct:    projectsTable.practiceRevenueSharePct,
    })
    .from(projCapsTable)
    .innerJoin(projectsTable, eq(projCapsTable.projectId, projectsTable.id))
    .where(and(eq(projCapsTable.subCapabilityId, sub.id), eq(projectsTable.archived, false)))
    )

  // Team member mappings
  const tmCapRows = (await db
    .select({
      id:              tmCapsTable.id,
      memberId:        tmCapsTable.teamMemberId,
      role:            tmCapsTable.role,
      market:          tmCapsTable.market,
      competencyLevel: tmCapsTable.competencyLevel,
      notes:           tmCapsTable.notes,
      memberName:      teamMembers.name,
    })
    .from(tmCapsTable)
    .innerJoin(teamMembers, eq(tmCapsTable.teamMemberId, teamMembers.id))
    .where(eq(tmCapsTable.subCapabilityId, sub.id))
    )

  // All team members (for add-member dropdown)
  const allTeamMemberRows = (await db
    .select({ id: teamMembers.id, name: teamMembers.name })
    .from(teamMembers)
    .orderBy(asc(teamMembers.sortOrder))
    )

  const EXIT_STAGES_SUB = new Set(['Project Won', 'Project Lost', 'RfP Delayed/Cancelled'])

  const activePipelineCount = new Set(
    projCapRows.filter((r) => !EXIT_STAGES_SUB.has(r.stage)).map((r) => r.projectId),
  ).size

  // Market coverage derived from champion market JSON arrays
  const marketCountMap = new Map<string, number>()
  for (const r of tmCapRows) {
    if (r.role === 'champion') {
      const markets = parseMarket(r.market) ?? []
      for (const m of markets) {
        marketCountMap.set(m, (marketCountMap.get(m) ?? 0) + 1)
      }
    }
  }
  const marketCoverage = [...marketCountMap.entries()]
    .map(([market, count]) => ({ market, count }))
    .sort((a, b) => b.count - a.count)

  // platformProjectCount per team member
  const memberIds = [...new Set(tmCapRows.map((r) => r.memberId))]
  const memberProjectMap = await buildMemberProjectMap(memberIds)
  const subCapProjectIds = new Set(projCapRows.map((r) => r.projectId))

  const COMPETENCY_LEVEL_RANK: Record<string, number> = {
    expert: 4, advanced: 3, proficient: 2, emerging: 1,
  }

  const teamMappings: TeamMemberCapabilityDetail[] = tmCapRows
    .map((r) => {
      const memberProjectIds = memberProjectMap.get(r.memberId) ?? new Set()
      const platformProjectCount = [...subCapProjectIds].filter((id) => memberProjectIds.has(id)).length
      return {
        id:                  r.id,
        teamMemberId:        r.memberId,
        memberName:          r.memberName,
        subCapabilityId:     sub.id,
        role:                r.role as CapabilityRole,
        market:              parseMarket(r.market),
        competencyLevel:     (r.competencyLevel ?? null) as CompetencyLevel | null,
        notes:               r.notes,
        subCapabilityName:   sub.name,
        subCapabilityDomain: sub.domain as CapabilityDomain,
        capabilityId:        cap.id,
        capabilityName:      cap.name,
        capabilitySlug:      cap.slug,
        platformProjectCount,
      }
    })
    .sort((a, b) => {
      if (a.role !== b.role) return a.role === 'champion' ? -1 : 1
      const rankA = a.competencyLevel ? (COMPETENCY_LEVEL_RANK[a.competencyLevel] ?? 0) : 0
      const rankB = b.competencyLevel ? (COMPETENCY_LEVEL_RANK[b.competencyLevel] ?? 0) : 0
      return rankB - rankA
    })

  const taggedProjects: TaggedProject[] = projCapRows.map((r) => ({
    projectId:         r.projectId,
    projectName:       r.projectName,
    client:            r.client,
    location:          r.location,
    stage:             r.stage,
    isPrimary:         r.isPrimary,
    subCapabilityId:   sub.id,
    subCapabilityName: sub.name,
  }))

  // Revenue from Won projects tagged to this sub-cap (forward-looking, deduped by projectId)
  const wonRevenue = [...new Map(
    projCapRows.filter((r) => r.stage === 'Project Won').map((r) => [r.projectId, r])
  ).values()].reduce((acc, r) => acc + sumForwardRevenue(r.revenueFixed ?? '', r.practiceSharePct ?? 100), 0)

  return {
    id:                  sub.id,
    capabilityId:        sub.capabilityId,
    name:                sub.name,
    slug:                sub.slug,
    description:         sub.description,
    sortOrder:           sub.sortOrder,
    domain:              sub.domain as CapabilityDomain,
    maturity:            (sub.maturity ?? 'core') as CapabilityMaturity,
    capabilityName:      cap.name,
    capabilitySlug:      cap.slug,
    capabilityIcon:      cap.iconName,
    capabilityMaturity:  cap.maturity as CapabilityMaturity,
    teamMappings,
    taggedProjects,
    marketCoverage,
    allTeamMembers:      allTeamMemberRows,
    activePipelineCount,
    revenueUSD:          wonRevenue,
  }
}

/**
 * Capabilities for a specific team member, grouped with parent capability context.
 * Used by: /team/[id] detail page and edit page
 */
export async function getTeamMemberCapabilities(teamMemberId: string): Promise<TeamMemberCapabilityDetail[]> {
  const rows = (await db
    .select({
      id:              tmCapsTable.id,
      subCapId:        tmCapsTable.subCapabilityId,
      role:            tmCapsTable.role,
      market:          tmCapsTable.market,
      competencyLevel: tmCapsTable.competencyLevel,
      notes:           tmCapsTable.notes,
      subCapName:      subCapsTable.name,
      subCapDomain:    subCapsTable.domain,
      capId:           subCapsTable.capabilityId,
    })
    .from(tmCapsTable)
    .innerJoin(subCapsTable, eq(tmCapsTable.subCapabilityId, subCapsTable.id))
    .where(eq(tmCapsTable.teamMemberId, teamMemberId))
    )

  if (rows.length === 0) return []

  const capIds = [...new Set(rows.map((r) => r.capId))]
  const capRows = (await db
    .select({ id: capsTable.id, name: capsTable.name, slug: capsTable.slug })
    .from(capsTable)
    .where(inArray(capsTable.id, capIds))
    )
  const capMap = new Map(capRows.map((c) => [c.id, c]))

  // Fetch the member's own name once
  const memberRow = (await db
    .select({ name: teamMembers.name })
    .from(teamMembers)
    .where(eq(teamMembers.id, teamMemberId))
    )[0]
  const memberName = memberRow?.name ?? ''

  // ── platformProjectCount derivation (batched, no N+1) ──────────────────────
  const subCapIds = [...new Set(rows.map((r) => r.subCapId))]

  // Projects tagged to each sub-cap
  const projCapRows = subCapIds.length
    ? (await db
        .select({ subCapId: projCapsTable.subCapabilityId, projectId: projCapsTable.projectId })
        .from(projCapsTable)
        .where(inArray(projCapsTable.subCapabilityId, subCapIds))
        )
    : []

  const projsBySubCapId = new Map<string, Set<string>>()
  for (const r of projCapRows) {
    const set = projsBySubCapId.get(r.subCapId) ?? new Set()
    set.add(r.projectId)
    projsBySubCapId.set(r.subCapId, set)
  }

  // This member's project IDs from opportunityTeam + projectTeamAllocation
  const memberProjectMap = await buildMemberProjectMap([teamMemberId])
  const memberProjectIds = memberProjectMap.get(teamMemberId) ?? new Set<string>()

  return rows.map((r) => {
    const cap = capMap.get(r.capId)
    const subCapProjectIds = projsBySubCapId.get(r.subCapId) ?? new Set()
    const platformProjectCount = [...subCapProjectIds].filter((id) => memberProjectIds.has(id)).length

    return {
      id:                   r.id,
      teamMemberId,
      memberName,
      subCapabilityId:      r.subCapId,
      role:                 r.role as CapabilityRole,
      market:               parseMarket(r.market),
      competencyLevel:      (r.competencyLevel ?? null) as CompetencyLevel | null,
      notes:                r.notes,
      subCapabilityName:    r.subCapName,
      subCapabilityDomain:  r.subCapDomain as CapabilityDomain,
      capabilityId:         r.capId,
      capabilityName:       cap?.name ?? '',
      capabilitySlug:       cap?.slug ?? '',
      platformProjectCount,
    }
  })
}

/**
 * Capability tags for a specific project (for opportunity detail page badges).
 * Used by: /pipeline/[id] detail page
 */
export async function getProjectCapabilities(projectId: string): Promise<{
  subCapabilityId:   string
  subCapabilityName: string
  capabilityId:      string
  capabilityName:    string
  capabilitySlug:    string
  isPrimary:         boolean
}[]> {
  const rows = (await db
    .select({
      subCapId:    projCapsTable.subCapabilityId,
      isPrimary:   projCapsTable.isPrimary,
      subCapName:  subCapsTable.name,
      capId:       subCapsTable.capabilityId,
    })
    .from(projCapsTable)
    .innerJoin(subCapsTable, eq(projCapsTable.subCapabilityId, subCapsTable.id))
    .where(eq(projCapsTable.projectId, projectId))
    )

  if (rows.length === 0) return []

  const capIds = [...new Set(rows.map((r) => r.capId))]
  const capRows = (await db
    .select({ id: capsTable.id, name: capsTable.name, slug: capsTable.slug })
    .from(capsTable)
    .where(inArray(capsTable.id, capIds))
    )
  const capMap = new Map(capRows.map((c) => [c.id, c]))

  return rows
    .sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0))
    .map((r) => {
      const cap = capMap.get(r.capId)
      return {
        subCapabilityId:   r.subCapId,
        subCapabilityName: r.subCapName,
        capabilityId:      r.capId,
        capabilityName:    cap?.name ?? '',
        capabilitySlug:    cap?.slug ?? '',
        isPrimary:         r.isPrimary,
      }
    })
}

/**
 * Aggregate capability stats for the KPI bar — deduplicated across all capability areas.
 * Used by: /capabilities index page KPI bar
 */
export async function getCapabilityAggregateStats(): Promise<{
  mappedOppCount:     number   // distinct active pipeline opps with ≥1 capability tag
  mappedProjectCount: number   // distinct won projects with ≥1 capability tag
}> {
  const EXIT_STAGES = new Set(['Project Won', 'Project Lost', 'RfP Delayed/Cancelled'])

  const rows = (await db
    .select({
      projectId: projCapsTable.projectId,
      stage:     projectsTable.stage,
      archived:  projectsTable.archived,
    })
    .from(projCapsTable)
    .innerJoin(projectsTable, eq(projCapsTable.projectId, projectsTable.id))
    .where(eq(projectsTable.archived, false))
    )

  const oppIds     = new Set<string>()
  const projectIds = new Set<string>()

  for (const r of rows) {
    if (!EXIT_STAGES.has(r.stage)) oppIds.add(r.projectId)
    if (r.stage === 'Project Won')  projectIds.add(r.projectId)
  }

  return { mappedOppCount: oppIds.size, mappedProjectCount: projectIds.size }
}

/**
 * All sub-capabilities grouped by parent capability area, ordered by sortOrder.
 * Used by: CapabilityMultiSelect (pipeline form, team member capability editor)
 */
export async function getSubCapabilitiesGrouped(): Promise<SubCapabilityGrouped[]> {
  const caps = (await db
    .select({ id: capsTable.id, name: capsTable.name, slug: capsTable.slug, iconName: capsTable.iconName, domainApplicability: capsTable.domainApplicability })
    .from(capsTable)
    .orderBy(asc(capsTable.sortOrder))
    )

  if (caps.length === 0) return []

  const subs = (await db.select().from(subCapsTable).orderBy(asc(subCapsTable.sortOrder)))

  const subsByCapId = new Map<string, typeof subs>()
  for (const s of subs) {
    const list = subsByCapId.get(s.capabilityId) ?? []
    list.push(s)
    subsByCapId.set(s.capabilityId, list)
  }

  return caps.map((cap) => ({
    capability: { ...cap, domainApplicability: cap.domainApplicability as CapabilityDomain },
    subs: (subsByCapId.get(cap.id) ?? []).map((s) => ({
      id:           s.id,
      capabilityId: s.capabilityId,
      name:         s.name,
      slug:         s.slug,
      description:  s.description,
      sortOrder:    s.sortOrder,
      domain:       s.domain as CapabilityDomain,
      maturity:     s.maturity as CapabilityMaturity,
    })),
  }))
}
