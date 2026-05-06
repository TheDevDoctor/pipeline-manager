import { db } from '../db'
import {
  projects,
  opportunityTeam,
  projectDelivery,
  projectTeamAllocation,
  teamMembers,
  accounts,
  accountTeam,
  accountFocusAreas,
  stakeholders,
  capabilities,
  subCapabilities,
  teamMemberCapabilities,
  projectCapabilities,
  markets,
} from '../db/schema'
import { eq, and, inArray } from 'drizzle-orm'

// ── Types ─────────────────────────────────────────────────────────────────────

export type IssueSeverity = 'critical' | 'warning' | 'info'
export type IssueEntityType = 'pipeline' | 'project' | 'team' | 'client' | 'capability'

export interface DataQualityIssue {
  entityType: IssueEntityType
  entityId: string
  entityName: string
  issue: string
  detail: string
  severity: IssueSeverity
  responsiblePerson: string
  responsiblePersonId?: string
  editUrl: string
}

export interface DataQualityReport {
  generatedAt: string
  issues: DataQualityIssue[]
}

// ── Constants ─────────────────────────────────────────────────────────────────

const ACTIVE_STAGES = [
  'Exploratory Discussions',
  'Proposal Under Development',
  'Proposal Submitted',
  'Invited to Pitch',
]

const LATER_ACTIVE_STAGES = ['Proposal Submitted', 'Invited to Pitch']
const PROPOSAL_REQUIRED_STAGES = ['Proposal Submitted', 'Invited to Pitch', 'Project Won', 'Project Lost', 'RfP Delayed/Cancelled']

// ── Helpers ───────────────────────────────────────────────────────────────────

interface Responsible {
  name: string
  id?: string
}

function resolveResponsible(
  candidates: (Responsible | null | undefined)[],
  fallback: string
): Responsible {
  for (const c of candidates) {
    if (c?.name?.trim()) return c
  }
  return { name: fallback }
}

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

// ── Main check function ───────────────────────────────────────────────────────

export async function runDataQualityChecks(): Promise<DataQualityReport> {
  const issues: DataQualityIssue[] = []

  // ── Load all data ────────────────────────────────────────────────────────
  // Only load the stages we actually check — active pipeline + won projects
  const relevantStages = [...ACTIVE_STAGES, 'Project Won']
  const allProjects = (await db
    .select()
    .from(projects)
    .where(and(eq(projects.archived, false), inArray(projects.stage, relevantStages)))
    )
  const allTeamMembers = (await db.select().from(teamMembers))
  const allOpportunityTeam = (await db.select().from(opportunityTeam))
  const allDelivery = (await db.select().from(projectDelivery))
  const allAllocations = (await db.select().from(projectTeamAllocation))
  const allAccounts = (await db.select().from(accounts))
  const allAccountTeamRows = (await db.select().from(accountTeam))
  const allFocusAreas = (await db.select().from(accountFocusAreas))
  const allStakeholders = (await db.select().from(stakeholders))
  const allCapabilities = (await db.select().from(capabilities))
  const allSubCaps = (await db.select().from(subCapabilities))
  const allMemberCaps = (await db.select().from(teamMemberCapabilities))
  const allProjectCaps = (await db.select().from(projectCapabilities))
  const allMarkets = (await db.select().from(markets))

  // ── Build lookup maps ────────────────────────────────────────────────────
  const teamMemberMap = new Map(allTeamMembers.map((m) => [m.id, m]))
  const marketCodeMap = new Map(allMarkets.map((m) => [m.id, m.code.toLowerCase()]))

  const opportunityTeamByProject = new Map<string, typeof allOpportunityTeam>()
  for (const ot of allOpportunityTeam) {
    const existing = opportunityTeamByProject.get(ot.opportunityId) ?? []
    existing.push(ot)
    opportunityTeamByProject.set(ot.opportunityId, existing)
  }

  const deliveryByProject = new Map(allDelivery.map((d) => [d.projectId, d]))

  const allocationsByProject = new Map<string, typeof allAllocations>()
  for (const a of allAllocations) {
    const existing = allocationsByProject.get(a.projectId) ?? []
    existing.push(a)
    allocationsByProject.set(a.projectId, existing)
  }

  const accountTeamByAccount = new Map<string, typeof allAccountTeamRows>()
  for (const at of allAccountTeamRows) {
    const existing = accountTeamByAccount.get(at.accountId) ?? []
    existing.push(at)
    accountTeamByAccount.set(at.accountId, existing)
  }

  const focusAreaCountByAccount = new Map<string, number>()
  for (const fa of allFocusAreas) {
    focusAreaCountByAccount.set(fa.accountId, (focusAreaCountByAccount.get(fa.accountId) ?? 0) + 1)
  }

  const stakeholderCountByAccount = new Map<string, number>()
  for (const s of allStakeholders) {
    stakeholderCountByAccount.set(s.accountId, (stakeholderCountByAccount.get(s.accountId) ?? 0) + 1)
  }

  const capCountByMember = new Map<string, number>()
  for (const mc of allMemberCaps) {
    capCountByMember.set(mc.teamMemberId, (capCountByMember.get(mc.teamMemberId) ?? 0) + 1)
  }

  const capCountByProject = new Map<string, number>()
  for (const pc of allProjectCaps) {
    capCountByProject.set(pc.projectId, (capCountByProject.get(pc.projectId) ?? 0) + 1)
  }

  const memberCountBySubCap = new Map<string, number>()
  for (const mc of allMemberCaps) {
    memberCountBySubCap.set(mc.subCapabilityId, (memberCountBySubCap.get(mc.subCapabilityId) ?? 0) + 1)
  }

  const capabilityMap = new Map(allCapabilities.map((c) => [c.id, c]))

  // ── Pipeline Opportunities ────────────────────────────────────────────────

  const activePipeline = allProjects.filter((p) => ACTIVE_STAGES.includes(p.stage))

  for (const opp of activePipeline) {
    const bidTeam = opportunityTeamByProject.get(opp.id) ?? []
    const leadPartnerEntry = bidTeam.find((bt) => bt.roleOnOpportunity === 'Lead Partner')
    const leadPartnerMember = leadPartnerEntry
      ? teamMemberMap.get(leadPartnerEntry.teamMemberId)
      : null

    const leadPartnerResponsible: Responsible | null = leadPartnerMember
      ? { name: leadPartnerMember.name, id: leadPartnerMember.id }
      : null
    const assignedBdResponsible: Responsible | null = opp.assignedBdResource?.trim()
      ? { name: opp.assignedBdResource }
      : null

    const isLaterStage = LATER_ACTIVE_STAGES.includes(opp.stage)
    const editUrl = `/pipeline/${opp.id}/edit`

    // No revenue data
    const fixedData = parseJson<Array<{ amountUSD: number }>>(opp.revenueFixed, [])
    const variableData = parseJson<Array<{ amountUSD: number }>>(opp.revenueVariableSchedule, [])
    const hasRevenue =
      fixedData.some((r) => r.amountUSD > 0) || variableData.some((r) => r.amountUSD > 0)

    if (!hasRevenue) {
      const r = resolveResponsible([leadPartnerResponsible, assignedBdResponsible], 'Practice Leadership')
      issues.push({
        entityType: 'pipeline',
        entityId: opp.id,
        entityName: opp.name,
        issue: 'No revenue data',
        detail: `Stage: ${opp.stage} — revenue must be entered to appear in pipeline forecasts`,
        severity: 'critical',
        responsiblePerson: r.name,
        responsiblePersonId: r.id,
        editUrl,
      })
    }

    // No bid team
    if (bidTeam.length === 0) {
      const r = isLaterStage
        ? { name: 'Practice Leadership' }
        : resolveResponsible([assignedBdResponsible], 'Practice Leadership')
      issues.push({
        entityType: 'pipeline',
        entityId: opp.id,
        entityName: opp.name,
        issue: 'No bid team assigned',
        detail: isLaterStage
          ? `Stage: ${opp.stage} — bid team must be confirmed by this stage`
          : `Stage: ${opp.stage}`,
        severity: isLaterStage ? 'critical' : 'warning',
        responsiblePerson: r.name,
        responsiblePersonId: r.id,
        editUrl,
      })
    }

    // No Lead Partner on team (later stages, team exists)
    if (bidTeam.length > 0 && !leadPartnerEntry && isLaterStage) {
      issues.push({
        entityType: 'pipeline',
        entityId: opp.id,
        entityName: opp.name,
        issue: 'No Lead Partner on bid team',
        detail: `Stage: ${opp.stage} — assign a Lead Partner role to clarify ownership`,
        severity: 'warning',
        responsiblePerson: 'Practice Leadership',
        editUrl,
      })
    }

    // No capability tags
    if ((capCountByProject.get(opp.id) ?? 0) === 0) {
      const r = resolveResponsible(
        [leadPartnerResponsible, assignedBdResponsible],
        'Practice Leadership'
      )
      issues.push({
        entityType: 'pipeline',
        entityId: opp.id,
        entityName: opp.name,
        issue: 'No capability tags',
        detail: 'Tag at least one service line to enable capability reporting',
        severity: 'warning',
        responsiblePerson: r.name,
        responsiblePersonId: r.id,
        editUrl,
      })
    }

    // Missing expected start date (later stages)
    if (isLaterStage && !opp.expectedStartDate) {
      const r = resolveResponsible([leadPartnerResponsible], 'Practice Leadership')
      issues.push({
        entityType: 'pipeline',
        entityId: opp.id,
        entityName: opp.name,
        issue: 'Missing expected start date',
        detail: `Stage: ${opp.stage} — required for delivery planning and Gantt visibility`,
        severity: 'warning',
        responsiblePerson: r.name,
        responsiblePersonId: r.id,
        editUrl,
      })
    }

    // Missing RfP submission date (later stages, info)
    if (isLaterStage && !opp.rfpSubmissionDate) {
      const r = resolveResponsible([leadPartnerResponsible], 'Practice Leadership')
      issues.push({
        entityType: 'pipeline',
        entityId: opp.id,
        entityName: opp.name,
        issue: 'Missing RfP submission date',
        detail: `Stage: ${opp.stage} — useful for tracking bid timelines`,
        severity: 'info',
        responsiblePerson: r.name,
        responsiblePersonId: r.id,
        editUrl,
      })
    }

    // No account link
    if (!opp.accountId) {
      const r = resolveResponsible([assignedBdResponsible], 'Practice Leadership')
      issues.push({
        entityType: 'pipeline',
        entityId: opp.id,
        entityName: opp.name,
        issue: 'Not linked to an account record',
        detail: 'Link to an account to enable client relationship tracking',
        severity: 'info',
        responsiblePerson: r.name,
        responsiblePersonId: r.id,
        editUrl,
      })
    }

    // Missing RfP document link (non-Exploratory stages)
    if (opp.stage !== 'Exploratory Discussions' && !opp.rfpDocumentLink) {
      const r = resolveResponsible([leadPartnerResponsible, assignedBdResponsible], 'Practice Leadership')
      issues.push({
        entityType: 'pipeline',
        entityId: opp.id,
        entityName: opp.name,
        issue: 'Missing RfP document link',
        detail: `Stage: ${opp.stage} — add the SharePoint link to the RfP document`,
        severity: 'critical',
        responsiblePerson: r.name,
        responsiblePersonId: r.id,
        editUrl,
      })
    }

    // Missing proposal documents (Proposal Submitted onwards)
    if (PROPOSAL_REQUIRED_STAGES.includes(opp.stage)) {
      if (!opp.proposalCommercialLink) {
        const r = resolveResponsible([leadPartnerResponsible, assignedBdResponsible], 'Practice Leadership')
        issues.push({
          entityType: 'pipeline',
          entityId: opp.id,
          entityName: opp.name,
          issue: 'Missing commercial proposal link',
          detail: `Stage: ${opp.stage} — add the SharePoint link to the commercial proposal document`,
          severity: 'critical',
          responsiblePerson: r.name,
          responsiblePersonId: r.id,
          editUrl,
        })
      }
      if (!opp.proposalTechnicalLink) {
        const r = resolveResponsible([leadPartnerResponsible, assignedBdResponsible], 'Practice Leadership')
        issues.push({
          entityType: 'pipeline',
          entityId: opp.id,
          entityName: opp.name,
          issue: 'Missing technical proposal link',
          detail: `Stage: ${opp.stage} — add the SharePoint link to the technical proposal document`,
          severity: 'critical',
          responsiblePerson: r.name,
          responsiblePersonId: r.id,
          editUrl,
        })
      }
    }
  }

  // ── Won Projects ──────────────────────────────────────────────────────────

  const wonProjects = allProjects.filter((p) => p.stage === 'Project Won')

  for (const proj of wonProjects) {
    const delivery = deliveryByProject.get(proj.id)
    const allocations = allocationsByProject.get(proj.id) ?? []
    const editUrl = `/projects/${proj.id}/edit`

    if (!delivery) {
      issues.push({
        entityType: 'project',
        entityId: proj.id,
        entityName: proj.name,
        issue: 'No delivery record',
        detail: 'Won project has no delivery tracking record — create one to track status and team',
        severity: 'critical',
        responsiblePerson: 'Practice Leadership',
        editUrl,
      })
      continue
    }

    const pmMember = delivery.projectManagerId
      ? teamMemberMap.get(delivery.projectManagerId)
      : null
    const pmResponsible: Responsible | null = pmMember
      ? { name: pmMember.name, id: pmMember.id }
      : null

    if (!delivery.projectManagerId) {
      issues.push({
        entityType: 'project',
        entityId: proj.id,
        entityName: proj.name,
        issue: 'No project manager assigned',
        detail: 'Assign a PM to enable delivery accountability',
        severity: 'critical',
        responsiblePerson: 'Practice Leadership',
        editUrl,
      })
    }

    if (allocations.length === 0) {
      const r = resolveResponsible([pmResponsible], 'Practice Leadership')
      issues.push({
        entityType: 'project',
        entityId: proj.id,
        entityName: proj.name,
        issue: 'No team allocated',
        detail: 'Add team allocations to track utilisation and capacity',
        severity: 'critical',
        responsiblePerson: r.name,
        responsiblePersonId: r.id,
        editUrl,
      })
    }

    if (!delivery.startDate) {
      const r = resolveResponsible([pmResponsible], 'Practice Leadership')
      issues.push({
        entityType: 'project',
        entityId: proj.id,
        entityName: proj.name,
        issue: 'Missing start date',
        detail: 'Required for Gantt view and capacity planning',
        severity: 'warning',
        responsiblePerson: r.name,
        responsiblePersonId: r.id,
        editUrl,
      })
    }

    if (!delivery.endDate) {
      const r = resolveResponsible([pmResponsible], 'Practice Leadership')
      issues.push({
        entityType: 'project',
        entityId: proj.id,
        entityName: proj.name,
        issue: 'Missing end date',
        detail: 'Required for Gantt view and capacity planning',
        severity: 'warning',
        responsiblePerson: r.name,
        responsiblePersonId: r.id,
        editUrl,
      })
    }

    const today = new Date().toISOString().split('T')[0]
    if (
      delivery.deliveryStatus === 'Not Started' &&
      delivery.startDate &&
      delivery.startDate < today
    ) {
      const r = resolveResponsible([pmResponsible], 'Practice Leadership')
      issues.push({
        entityType: 'project',
        entityId: proj.id,
        entityName: proj.name,
        issue: 'Delivery status not updated',
        detail: `Start date was ${delivery.startDate} but status is still "Not Started"`,
        severity: 'warning',
        responsiblePerson: r.name,
        responsiblePersonId: r.id,
        editUrl,
      })
    }

    if (!delivery.clientDeliveryContact?.trim()) {
      const r = resolveResponsible([pmResponsible], 'Practice Leadership')
      issues.push({
        entityType: 'project',
        entityId: proj.id,
        entityName: proj.name,
        issue: 'No client delivery contact',
        detail: 'Record the client-side contact for project communications',
        severity: 'info',
        responsiblePerson: r.name,
        responsiblePersonId: r.id,
        editUrl,
      })
    }
  }

  // ── Team Members ──────────────────────────────────────────────────────────

  for (const member of allTeamMembers) {
    const editUrl = `/team/${member.id}`

    if (!member.email?.trim()) {
      issues.push({
        entityType: 'team',
        entityId: member.id,
        entityName: member.name,
        issue: 'Missing email address',
        detail: 'Required for notifications and directory',
        severity: 'warning',
        responsiblePerson: 'Practice Admin',
        editUrl,
      })
    }

    if (!member.baseMarket?.trim()) {
      issues.push({
        entityType: 'team',
        entityId: member.id,
        entityName: member.name,
        issue: 'Missing base market',
        detail: 'Required for market coverage reporting',
        severity: 'warning',
        responsiblePerson: 'Practice Admin',
        editUrl,
      })
    }

    if ((capCountByMember.get(member.id) ?? 0) === 0) {
      issues.push({
        entityType: 'team',
        entityId: member.id,
        entityName: member.name,
        issue: 'No capability mappings',
        detail: 'Map this person to at least one service line capability',
        severity: 'warning',
        responsiblePerson: 'Practice Admin',
        editUrl,
      })
    }

    if (!member.startDate?.trim()) {
      issues.push({
        entityType: 'team',
        entityId: member.id,
        entityName: member.name,
        issue: 'Missing practice join date',
        detail: 'Record when this person joined the practice',
        severity: 'info',
        responsiblePerson: 'Practice Admin',
        editUrl,
      })
    }

    if (!member.photoUrl?.trim()) {
      issues.push({
        entityType: 'team',
        entityId: member.id,
        entityName: member.name,
        issue: 'Missing profile photo',
        detail: 'Add a photo URL for the team directory',
        severity: 'info',
        responsiblePerson: member.name,
        responsiblePersonId: member.id,
        editUrl,
      })
    }
  }

  // ── Accounts / Clients ────────────────────────────────────────────────────

  const strategicTiers = new Set(['active', 'in_pursuit'])

  for (const account of allAccounts) {
    const isStrategic = strategicTiers.has(account.tier)
    const isActive = account.tier === 'active'
    const team = accountTeamByAccount.get(account.id) ?? []
    const leadEntry = team.find((at) => at.role === 'lead')
    const leadMember = leadEntry?.personId ? teamMemberMap.get(leadEntry.personId) : null
    const leadResponsible: Responsible | null = leadMember
      ? { name: leadMember.name, id: leadMember.id }
      : leadEntry?.personName?.trim()
        ? { name: leadEntry.personName }
        : null

    const marketCode = marketCodeMap.get(account.marketId) ?? 'unknown'
    const editUrl = `/clients/${marketCode}/${account.id}/edit`

    if (isActive && !leadEntry) {
      issues.push({
        entityType: 'client',
        entityId: account.id,
        entityName: account.name,
        issue: 'No account lead assigned',
        detail: 'Active accounts must have a Lead in the flying formation',
        severity: 'critical',
        responsiblePerson: 'Practice Leadership',
        editUrl,
      })
    }

    if (isStrategic) {
      if ((stakeholderCountByAccount.get(account.id) ?? 0) === 0) {
        const r = resolveResponsible([leadResponsible], 'Practice Leadership')
        issues.push({
          entityType: 'client',
          entityId: account.id,
          entityName: account.name,
          issue: 'No stakeholders mapped',
          detail: 'Add key contacts to build the relationship org chart',
          severity: 'warning',
          responsiblePerson: r.name,
          responsiblePersonId: r.id,
          editUrl,
        })
      }

      if (!account.rightToWin) {
        const r = resolveResponsible([leadResponsible], 'Practice Leadership')
        issues.push({
          entityType: 'client',
          entityId: account.id,
          entityName: account.name,
          issue: 'No right-to-win assessment',
          detail: "Rate the practice's competitive position with this account",
          severity: 'warning',
          responsiblePerson: r.name,
          responsiblePersonId: r.id,
          editUrl,
        })
      }

      if ((focusAreaCountByAccount.get(account.id) ?? 0) === 0) {
        const r = resolveResponsible([leadResponsible], 'Practice Leadership')
        issues.push({
          entityType: 'client',
          entityId: account.id,
          entityName: account.name,
          issue: 'No strategic focus areas',
          detail: 'Define the areas of focus for this account relationship',
          severity: 'warning',
          responsiblePerson: r.name,
          responsiblePersonId: r.id,
          editUrl,
        })
      }

      if (!account.revenuePotentialNearUsd) {
        const r = resolveResponsible([leadResponsible], 'Practice Leadership')
        issues.push({
          entityType: 'client',
          entityId: account.id,
          entityName: account.name,
          issue: 'Missing revenue potential estimate',
          detail: 'Estimate near-term revenue potential for pipeline planning',
          severity: 'info',
          responsiblePerson: r.name,
          responsiblePersonId: r.id,
          editUrl,
        })
      }
    }
  }

  // ── Capabilities ──────────────────────────────────────────────────────────

  for (const cap of allCapabilities) {
    if (cap.maturity === 'core' && !cap.leadId) {
      issues.push({
        entityType: 'capability',
        entityId: cap.id,
        entityName: cap.name,
        issue: 'No capability lead assigned',
        detail: 'Core service lines must have an accountable lead',
        severity: 'warning',
        responsiblePerson: 'Practice Leadership',
        editUrl: `/capabilities/${cap.slug}`,
      })
    }
  }

  for (const sub of allSubCaps) {
    if ((memberCountBySubCap.get(sub.id) ?? 0) === 0) {
      const parentCap = capabilityMap.get(sub.capabilityId)
      const capLeadMember = parentCap?.leadId ? teamMemberMap.get(parentCap.leadId) : null
      const capLeadResponsible: Responsible | null = capLeadMember
        ? { name: capLeadMember.name, id: capLeadMember.id }
        : null
      const r = resolveResponsible([capLeadResponsible], 'Practice Leadership')
      issues.push({
        entityType: 'capability',
        entityId: sub.id,
        entityName: `${parentCap?.name ?? 'Unknown'} › ${sub.name}`,
        issue: 'No practitioners mapped',
        detail: 'Add at least one champion or practitioner to this sub-capability',
        severity: 'info',
        responsiblePerson: r.name,
        responsiblePersonId: r.id,
        editUrl: `/capabilities/${parentCap?.slug ?? ''}`,
      })
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    issues,
  }
}
