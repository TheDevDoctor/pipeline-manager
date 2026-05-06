/**
 * seed.ts
 *
 * Seeds the database with sample pipeline, project, account, and team data.
 * The script always performs a full DROP + recreate, so re-running is safe.
 *
 * Usage:
 *   npm run db:seed
 */

import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import {
  teamMembers,
  markets,
  accounts,
  accountTeam,
  accountFocusAreas,
  stakeholders,
  accountActions,
  marketPriorities,
  marketTeam,
  projects,
  projectDelivery,
  projectTeamAllocation,
  opportunityTeam,
  capabilities,
  subCapabilities,
  teamMemberCapabilities,
  projectCapabilities,
  capabilityAssets,
} from '../src/lib/db/schema'
import path from 'path'

const dbPath = path.join(process.cwd(), 'pipeline.db')
console.log(`\nSeeding → ${dbPath}\n`)

const sqlite = new Database(dbPath)
sqlite.pragma('journal_mode = WAL')
const db = drizzle(sqlite)

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function now(): string {
  return new Date().toISOString()
}

// ---------------------------------------------------------------------------
// Step 1: Clear existing rows (in reverse FK order). Tables are created by
// drizzle migrations — run `npm run db:migrate` before seeding.
// ---------------------------------------------------------------------------

console.log('Clearing existing rows…')
sqlite.exec(`
  PRAGMA foreign_keys = OFF;

  DELETE FROM bd_sprint_items;
  DELETE FROM bd_sprints;
  DELETE FROM capability_assets;
  DELETE FROM team_member_capabilities;
  DELETE FROM project_capabilities;
  DELETE FROM sub_capabilities;
  DELETE FROM capabilities;
  DELETE FROM opportunity_team;
  DELETE FROM team_member_files;
  DELETE FROM project_team_allocation;
  DELETE FROM project_delivery;
  DELETE FROM market_team;
  DELETE FROM market_priorities;
  DELETE FROM account_actions;
  DELETE FROM stakeholders;
  DELETE FROM account_focus_areas;
  DELETE FROM account_team;
  DELETE FROM accounts;
  DELETE FROM projects;
  DELETE FROM markets;
  DELETE FROM team_members;

  PRAGMA foreign_keys = ON;
`)

// Tables are created by drizzle migrations; this script only seeds data.
// Run `npm run db:migrate` before `npm run db:seed`.


// ---------------------------------------------------------------------------
// Step 2: Seed data
// ---------------------------------------------------------------------------

async function seed() {

  // ── Team members ────────────────────────────────────────────────────────────

  console.log('Seeding team members…')
  const team = [
    { id: 'tm-d-arjun-mehrotra',   name: 'Arjun Mehrotra',    level: 'partner',   sortOrder: 1,  baseMarket: 'KSA', additionalTitle: 'KSA Market Lead' },
    { id: 'tm-d-layla-rashidi',    name: 'Layla Al-Rashidi',  level: 'partner',   sortOrder: 2,  baseMarket: 'UAE', additionalTitle: 'UAE Market Lead' },
    { id: 'tm-d-priya-nambiar',    name: 'Priya Nambiar',     level: 'partner',   sortOrder: 3,  baseMarket: 'IND', additionalTitle: 'India Market Lead' },
    { id: 'tm-d-tariq-benali',     name: 'Tariq Benali',      level: 'director',  sortOrder: 4,  baseMarket: 'KSA', additionalTitle: null },
    { id: 'tm-d-sophie-hartmann',  name: 'Sophie Hartmann',   level: 'principal', sortOrder: 5,  baseMarket: 'UAE', additionalTitle: null },
    { id: 'tm-d-omar-khalil',      name: 'Omar Khalil',       level: 'principal', sortOrder: 6,  baseMarket: 'KSA', additionalTitle: null },
    { id: 'tm-d-aisha-qureshi',    name: 'Aisha Qureshi',     level: 'em',        sortOrder: 7,  baseMarket: 'KSA', additionalTitle: null },
    { id: 'tm-d-vikram-sethi',     name: 'Vikram Sethi',      level: 'em',        sortOrder: 8,  baseMarket: 'IND', additionalTitle: null },
    { id: 'tm-d-nadia-bouchard',   name: 'Nadia Bouchard',    level: 'em',        sortOrder: 9,  baseMarket: 'UAE', additionalTitle: null },
    { id: 'tm-d-rafi-hashimi',     name: 'Rafi Al-Hashimi',   level: 'em',        sortOrder: 10, baseMarket: 'KSA', additionalTitle: null },
    { id: 'tm-d-pooja-iyer',       name: 'Pooja Iyer',        level: 'sc',        sortOrder: 11, baseMarket: 'IND', additionalTitle: null },
    { id: 'tm-d-hassan-mrabti',    name: 'Hassan Mrabti',     level: 'sc',        sortOrder: 12, baseMarket: 'KSA', additionalTitle: null },
    { id: 'tm-d-lena-stromberg',   name: 'Lena Strömberg',    level: 'associate', sortOrder: 13, baseMarket: 'UAE', additionalTitle: null },
    { id: 'tm-d-ziad-moukheiber',  name: 'Ziad Moukheiber',   level: 'associate', sortOrder: 14, baseMarket: 'KSA', additionalTitle: null },
    { id: 'tm-d-kavya-pillai',     name: 'Kavya Pillai',      level: 'associate', sortOrder: 15, baseMarket: 'IND', additionalTitle: null },
  ]

  for (const m of team) {
    db.insert(teamMembers).values({
      id: m.id,
      name: m.name,
      level: m.level,
      sortOrder: m.sortOrder,
      additionalTitle: m.additionalTitle ?? null,
      baseMarket: m.baseMarket,
    }).run()
  }

  // ── Markets ─────────────────────────────────────────────────────────────────

  console.log('Seeding markets…')
  const mkts = [
    {
      id: 'mkt-d-ksa', code: 'KSA', name: 'Saudi Arabia', flagEmoji: '🇸🇦', year: 2026,
      strategyTrends: JSON.stringify([
        'National health transformation driven by national transformation objectives',
        'Expansion of primary care infrastructure across all regions',
        'Growing focus on value-based care and quality outcomes',
        'Significant investment in digital health and data platforms',
      ]),
      consultingImplications: JSON.stringify([
        'Strong demand for strategy and operating model work in public sector',
        'Increasing interest in PPP models across the provider landscape',
        'Healthcare financing reform creating opportunities in payor sector',
      ]),
    },
    {
      id: 'mkt-d-uae', code: 'UAE', name: 'United Arab Emirates', flagEmoji: '🇦🇪', year: 2026,
      strategyTrends: JSON.stringify([
        'Continued privatisation and commercialisation of health services',
        'Medical tourism positioning as a regional centre of excellence',
        'Regulatory modernisation aligned with international standards',
      ]),
      consultingImplications: JSON.stringify([
        'Private sector growth strategies and network design in demand',
        'Regulatory advisory and market access support growing',
      ]),
    },
    {
      id: 'mkt-d-qat', code: 'QAT', name: 'Qatar', flagEmoji: '🇶🇦', year: 2026,
      strategyTrends: JSON.stringify([
        'Post-event legacy investments in health infrastructure',
        'National health strategy refresh underway',
      ]),
      consultingImplications: JSON.stringify([
        'Clinical services strategy and capacity planning opportunities',
      ]),
    },
    {
      id: 'mkt-d-ind', code: 'IND', name: 'India', flagEmoji: '🇮🇳', year: 2026,
      strategyTrends: JSON.stringify([
        'Rapid growth of corporate hospital chains and diagnostics networks',
        'Digital health ecosystem expanding at scale',
        'Pharmaceutical sector internationalisation and export strategy',
      ]),
      consultingImplications: JSON.stringify([
        'Commercial strategy and expansion planning for healthcare groups',
        'Pharma launch and market access advisory in demand',
      ]),
    },
  ]

  for (const m of mkts) {
    db.insert(markets).values({
      id: m.id,
      code: m.code,
      name: m.name,
      flagEmoji: m.flagEmoji,
      strategyTrends: m.strategyTrends,
      consultingImplications: m.consultingImplications,
      year: m.year,
      updatedAt: now(),
    }).run()
  }

  // ── Accounts ─────────────────────────────────────────────────────────────────

  console.log('Seeding accounts…')
  const accts = [
    // KSA — active
    { id: 'acc-d-npa',  marketId: 'mkt-d-ksa', name: 'National Health Insurance Authority',  category: 'regulator',  tier: 'active',      revNear: 1800000, rev3yr: 5500000 },
    { id: 'acc-d-moh',   marketId: 'mkt-d-ksa', name: 'Ministry of Health',                   category: 'regulator',  tier: 'active',      revNear: 1200000, rev3yr: 3800000 },
    // KSA — in_pursuit
    { id: 'acc-d-shc',   marketId: 'mkt-d-ksa', name: 'Supreme Health Council',               category: 'regulator',  tier: 'in_pursuit',  revNear:  900000, rev3yr: 2800000 },
    { id: 'acc-d-khc',   marketId: 'mkt-d-ksa', name: 'Kingdom Health Company',               category: 'provider',   tier: 'in_pursuit',  revNear:  500000, rev3yr: 1600000 },
    { id: 'acc-d-pha',   marketId: 'mkt-d-ksa', name: 'Public Health Authority',              category: 'regulator',  tier: 'in_pursuit',  revNear:  700000, rev3yr: 2200000 },
    // KSA — target
    { id: 'acc-d-nrc',   marketId: 'mkt-d-ksa', name: 'National Research Centre',             category: 'innovation', tier: 'target',      revNear:  300000, rev3yr:  900000 },
    { id: 'acc-d-gsi',   marketId: 'mkt-d-ksa', name: 'Gulf Social Insurance',                category: 'payor',      tier: 'target',      revNear:  600000, rev3yr: 1800000 },
    // KSA — watch_list
    { id: 'acc-d-rcc',   marketId: 'mkt-d-ksa', name: 'Royal Capital Clinics',                category: 'provider',   tier: 'watch_list',  revNear:  200000, rev3yr:  700000 },
    { id: 'acc-d-sif',   marketId: 'mkt-d-ksa', name: 'Sovereign Infrastructure Fund',        category: 'investor',   tier: 'watch_list',  revNear:  400000, rev3yr: 1200000 },
    { id: 'acc-d-nbt',   marketId: 'mkt-d-ksa', name: 'National Biotech Trust',               category: 'innovation', tier: 'watch_list',  revNear:  250000, rev3yr:  750000 },
    // UAE — active
    { id: 'acc-d-eha',   marketId: 'mkt-d-uae', name: 'Emirates Health Authority',            category: 'regulator',  tier: 'active',      revNear: 1400000, rev3yr: 4200000 },
    // UAE — in_pursuit
    { id: 'acc-d-gph',   marketId: 'mkt-d-uae', name: 'Gulf Premier Hospitals',               category: 'provider',   tier: 'in_pursuit',  revNear:  600000, rev3yr: 1800000 },
    // UAE — target
    { id: 'acc-d-abf',   marketId: 'mkt-d-uae', name: 'Abu Dhabi Bio Fund',                   category: 'investor',   tier: 'target',      revNear:  350000, rev3yr: 1000000 },
    { id: 'acc-d-uph',   marketId: 'mkt-d-uae', name: 'United Pharma Holdings',               category: 'pharma',     tier: 'target',      revNear:  280000, rev3yr:  850000 },
    // UAE — watch_list
    { id: 'acc-d-dmc',   marketId: 'mkt-d-uae', name: 'Dubai Medical City',                   category: 'provider',   tier: 'watch_list',  revNear:  200000, rev3yr:  600000 },
    // QAT — in_pursuit
    { id: 'acc-d-qhc',   marketId: 'mkt-d-qat', name: 'Qatar Health Corporation',             category: 'provider',   tier: 'in_pursuit',  revNear:  700000, rev3yr: 2100000 },
    // QAT — target
    { id: 'acc-d-qri',   marketId: 'mkt-d-qat', name: 'Qatar Research Institute',             category: 'innovation', tier: 'target',      revNear:  200000, rev3yr:  600000 },
    // IND — active
    { id: 'acc-d-ind1',  marketId: 'mkt-d-ind', name: 'Indus Health Systems',                 category: 'provider',   tier: 'active',      revNear:  450000, rev3yr: 1350000 },
    // IND — in_pursuit
    { id: 'acc-d-ind2',  marketId: 'mkt-d-ind', name: 'Meridian Pharma Group',                category: 'pharma',     tier: 'in_pursuit',  revNear:  320000, rev3yr:  960000 },
    // IND — target
    { id: 'acc-d-ind3',  marketId: 'mkt-d-ind', name: 'Sunrise Hospitals',                    category: 'provider',   tier: 'target',      revNear:  180000, rev3yr:  540000 },
  ]

  for (const a of accts) {
    db.insert(accounts).values({
      id: a.id,
      marketId: a.marketId,
      name: a.name,
      category: a.category,
      tier: a.tier,
      rightToWin: 'Sector expertise and structured delivery approach',
      overview: `${a.name} is a leading ${a.category.toLowerCase()} organisation, positioned at the intersection of regional health strategy and operational excellence.`,
      differentiation: 'Deep regional presence, sector-specific frameworks, and a proven track record in comparable engagements.',
      competitiveNotes: 'Market is competitive; key differentiators are speed of mobilisation and depth of local knowledge.',
      revenuePotentialNearUsd: a.revNear,
      revenuePotential3yrUsd: a.rev3yr,
      createdAt: now(),
      updatedAt: now(),
    }).run()
  }

  // ── Account team assignments ─────────────────────────────────────────────────

  console.log('Seeding account team…')
  const accountTeamRows = [
    { id: 'at-d-npa-1', accountId: 'acc-d-npa', personId: 'tm-d-arjun-mehrotra',  personName: 'Arjun Mehrotra',   role: 'Partner Lead',    title: 'Partner',   sortOrder: 0 },
    { id: 'at-d-npa-2', accountId: 'acc-d-npa', personId: 'tm-d-aisha-qureshi',   personName: 'Aisha Qureshi',    role: 'Engagement Lead', title: 'Manager',   sortOrder: 1 },
    { id: 'at-d-moh-1',  accountId: 'acc-d-moh',  personId: 'tm-d-arjun-mehrotra',  personName: 'Arjun Mehrotra',   role: 'Partner Lead',    title: 'Partner',   sortOrder: 0 },
    { id: 'at-d-moh-2',  accountId: 'acc-d-moh',  personId: 'tm-d-tariq-benali',    personName: 'Tariq Benali',     role: 'Director',        title: 'Director',  sortOrder: 1 },
    { id: 'at-d-eha-1',  accountId: 'acc-d-eha',  personId: 'tm-d-layla-rashidi',   personName: 'Layla Al-Rashidi', role: 'Partner Lead',    title: 'Partner',   sortOrder: 0 },
    { id: 'at-d-eha-2',  accountId: 'acc-d-eha',  personId: 'tm-d-nadia-bouchard',  personName: 'Nadia Bouchard',   role: 'Engagement Lead', title: 'Manager',   sortOrder: 1 },
    { id: 'at-d-ind1-1', accountId: 'acc-d-ind1', personId: 'tm-d-priya-nambiar',   personName: 'Priya Nambiar',    role: 'Partner Lead',    title: 'Partner',   sortOrder: 0 },
    { id: 'at-d-ind1-2', accountId: 'acc-d-ind1', personId: 'tm-d-vikram-sethi',    personName: 'Vikram Sethi',     role: 'Engagement Lead', title: 'Manager',   sortOrder: 1 },
  ]

  for (const r of accountTeamRows) {
    db.insert(accountTeam).values(r).run()
  }

  // ── Account focus areas ──────────────────────────────────────────────────────

  console.log('Seeding account focus areas…')
  const focusAreas = [
    { id: 'afa-d-npa-1', accountId: 'acc-d-npa', areaText: 'Healthcare financing reform and benefit design', sortOrder: 0 },
    { id: 'afa-d-npa-2', accountId: 'acc-d-npa', areaText: 'Provider payment reform and contracting',        sortOrder: 1 },
    { id: 'afa-d-npa-3', accountId: 'acc-d-npa', areaText: 'Digital claims and member management platform',  sortOrder: 2 },
    { id: 'afa-d-eha-1',  accountId: 'acc-d-eha',  areaText: 'Regulatory framework modernisation',            sortOrder: 0 },
    { id: 'afa-d-eha-2',  accountId: 'acc-d-eha',  areaText: 'Strategy 2030 planning and alignment',          sortOrder: 1 },
    { id: 'afa-d-ind1-1', accountId: 'acc-d-ind1', areaText: 'Network expansion and operating model',         sortOrder: 0 },
    { id: 'afa-d-ind1-2', accountId: 'acc-d-ind1', areaText: 'Digital transformation roadmap',                sortOrder: 1 },
  ]

  for (const f of focusAreas) {
    db.insert(accountFocusAreas).values(f).run()
  }

  // ── Stakeholders ─────────────────────────────────────────────────────────────

  console.log('Seeding stakeholders…')
  const stakeholderRows = [
    {
      id: 'sh-d-npa-1', accountId: 'acc-d-npa', parentId: null,
      name: 'Abdullah Al-Farsi', title: 'Chief Executive Officer',
      engagementStatus: 'invested', isPriorityFocus: 1,
      areasOfCollaboration: JSON.stringify(['Healthcare Financing', 'Strategic Direction']),
      notes: 'Primary sponsor; strong champion for reform. Responsive to strategic advisory.'
    },
    {
      id: 'sh-d-npa-2', accountId: 'acc-d-npa', parentId: 'sh-d-npa-1',
      name: 'Hessa Al-Tamimi', title: 'Chief Financial Officer',
      engagementStatus: 'not_engaged', isPriorityFocus: 0,
      areasOfCollaboration: JSON.stringify(['Budget Planning']),
      notes: 'Limited engagement to date; prioritise introductory meeting.'
    },
    {
      id: 'sh-d-npa-3', accountId: 'acc-d-npa', parentId: 'sh-d-npa-1',
      name: 'Dr. Rania Hamdan', title: 'Chief Strategy Officer',
      engagementStatus: 'engaged', isPriorityFocus: 1,
      areasOfCollaboration: JSON.stringify(['Benefit Design', 'Reform Programme']),
      notes: 'Day-to-day counterpart on reform workstreams. Strong working relationship.'
    },
    {
      id: 'sh-d-npa-4', accountId: 'acc-d-npa', parentId: 'sh-d-npa-3',
      name: 'Majed Al-Sulaiman', title: 'Director of Provider Networks',
      engagementStatus: 'engaged', isPriorityFocus: 0,
      areasOfCollaboration: JSON.stringify(['Provider Contracting', 'Network Design']),
      notes: 'Technical counterpart for provider payment work.'
    },
    {
      id: 'sh-d-npa-5', accountId: 'acc-d-npa', parentId: 'sh-d-npa-3',
      name: 'Nour Al-Rashid', title: 'Head of Actuarial',
      engagementStatus: 'not_engaged', isPriorityFocus: 0,
      areasOfCollaboration: JSON.stringify([]),
      notes: 'Key technical stakeholder for financing modelling; not yet engaged.'
    },
  ]

  for (const s of stakeholderRows) {
    db.insert(stakeholders).values({
      id: s.id,
      accountId: s.accountId,
      parentId: s.parentId,
      name: s.name,
      title: s.title,
      engagementStatus: s.engagementStatus,
      areasOfCollaboration: s.areasOfCollaboration,
      isPriorityFocus: s.isPriorityFocus,
      notes: s.notes,
    }).run()
  }

  // ── Account actions ──────────────────────────────────────────────────────────

  console.log('Seeding account actions…')
  const actions = [
    { id: 'aa-d-npa-1', accountId: 'acc-d-npa', description: 'Arrange CEO introductory briefing on benefit design reform',       actionType: 'relationship', owner: 'Arjun Mehrotra',   targetDate: '2026-04-15', status: 'pending' },
    { id: 'aa-d-npa-2', accountId: 'acc-d-npa', description: 'Submit expression of interest for digital claims platform RfP',   actionType: 'commercial',   owner: 'Aisha Qureshi',    targetDate: '2026-05-01', status: 'pending' },
    { id: 'aa-d-eha-1',  accountId: 'acc-d-eha',  description: 'Follow up on Strategy 2030 proposal submission',                  actionType: 'commercial',   owner: 'Layla Al-Rashidi', targetDate: '2026-04-10', status: 'in_progress' },
    { id: 'aa-d-ind1-1', accountId: 'acc-d-ind1', description: 'Schedule quarterly business review with COO',                     actionType: 'relationship', owner: 'Priya Nambiar',    targetDate: '2026-04-30', status: 'pending' },
  ]

  for (const a of actions) {
    db.insert(accountActions).values({
      id: a.id,
      accountId: a.accountId,
      description: a.description,
      actionType: a.actionType,
      owner: a.owner,
      targetDate: a.targetDate,
      status: a.status,
      createdAt: now(),
    }).run()
  }

  // ── Market priorities ────────────────────────────────────────────────────────

  console.log('Seeding market priorities…')
  const priorities = [
    { id: 'mp-d-ksa-1', marketId: 'mkt-d-ksa', year: 2026, priorityType: 'active',      label: 'National Health Insurance Authority', description: 'Deepen relationship; pursue benefit design and provider payment reform', sortOrder: 0 },
    { id: 'mp-d-ksa-2', marketId: 'mkt-d-ksa', year: 2026, priorityType: 'active',      label: 'Ministry of Health',                  description: 'Expand PHC and hospital strategy mandates',                             sortOrder: 1 },
    { id: 'mp-d-ksa-3', marketId: 'mkt-d-ksa', year: 2026, priorityType: 'new_segment', label: 'Digital Health',                      description: 'Target digital health RfPs across regulator and provider segments',     sortOrder: 2 },
    { id: 'mp-d-uae-1', marketId: 'mkt-d-uae', year: 2026, priorityType: 'active',      label: 'Emirates Health Authority',           description: 'Convert pitch to confirmed engagement; pursue 2030 strategy work',     sortOrder: 0 },
    { id: 'mp-d-uae-2', marketId: 'mkt-d-uae', year: 2026, priorityType: 'target',      label: 'Private Sector Growth',               description: 'Build relationships with private hospital groups',                       sortOrder: 1 },
    { id: 'mp-d-ind-1', marketId: 'mkt-d-ind', year: 2026, priorityType: 'active',      label: 'Indus Health Systems',                description: 'Drive delivery excellence on current mandate; grow account',            sortOrder: 0 },
    { id: 'mp-d-ind-2', marketId: 'mkt-d-ind', year: 2026, priorityType: 'new_segment', label: 'Pharma Commercialisation',            description: 'Target launch strategy and market access mandates',                     sortOrder: 1 },
  ]

  for (const p of priorities) {
    db.insert(marketPriorities).values(p).run()
  }

  // ── Market team ──────────────────────────────────────────────────────────────

  console.log('Seeding market team…')
  const mktTeam = [
    { id: 'mt-d-ksa-1', marketId: 'mkt-d-ksa', personId: 'tm-d-arjun-mehrotra', personName: 'Arjun Mehrotra',   role: 'Market Lead',         sortOrder: 0 },
    { id: 'mt-d-ksa-2', marketId: 'mkt-d-ksa', personId: 'tm-d-tariq-benali',   personName: 'Tariq Benali',     role: 'Director',            sortOrder: 1 },
    { id: 'mt-d-uae-1', marketId: 'mkt-d-uae', personId: 'tm-d-layla-rashidi',  personName: 'Layla Al-Rashidi', role: 'Market Lead',         sortOrder: 0 },
    { id: 'mt-d-uae-2', marketId: 'mkt-d-uae', personId: 'tm-d-sophie-hartmann',personName: 'Sophie Hartmann',  role: 'Principal',           sortOrder: 1 },
    { id: 'mt-d-ind-1', marketId: 'mkt-d-ind', personId: 'tm-d-priya-nambiar',  personName: 'Priya Nambiar',    role: 'Market Lead',         sortOrder: 0 },
  ]

  for (const m of mktTeam) {
    db.insert(marketTeam).values(m).run()
  }

  // ── Pipeline opportunities ───────────────────────────────────────────────────

  console.log('Seeding pipeline opportunities…')

  type RevenueEntry = { year: number; amountUSD: number; label?: string }
  type ProjectRow = {
    id: string
    name: string
    client: string
    location: string
    stage: string
    archived: boolean
    prob: number
    probCat: string
    practiceSharePct: number
    fixed: RevenueEntry[]
    variable: RevenueEntry[]
    competitor: string
    bd: string
    accountId?: string
    rfpRelease?: string
    rfpSubmission?: string
    expectedStart?: string
    expectedDuration?: string
    metric?: string
  }

  const opps: ProjectRow[] = [
    // ── Exploratory Discussions (8) ──────────────────────────────────────────
    {
      id: 'proj-d-01', name: 'Gulf Social Insurance — Digital Claims Transformation',
      client: 'Gulf Social Insurance', location: 'Saudi Arabia', stage: 'Exploratory Discussions',
      archived: false, prob: 25, probCat: 'Low Probability', practiceSharePct: 85,
      fixed: [{ year: 2026, amountUSD: 500000 }], variable: [{ year: 2026, amountUSD: 180000 }],
      metric: 'Claims processing efficiency improvement ≥25% within 6 months of go-live',
      competitor: 'Alpha Strategy', bd: 'Arjun Mehrotra', accountId: 'acc-d-gsi',
    },
    {
      id: 'proj-d-02', name: 'National Biotech Trust — Market Assessment',
      client: 'National Biotech Trust', location: 'Saudi Arabia', stage: 'Exploratory Discussions',
      archived: false, prob: 20, probCat: 'Low Probability', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 420000 }], variable: [],
      competitor: '', bd: 'Arjun Mehrotra', accountId: 'acc-d-nbt',
    },
    {
      id: 'proj-d-03', name: 'Sovereign Infrastructure Fund — Healthcare Investment Strategy',
      client: 'Sovereign Infrastructure Fund', location: 'Saudi Arabia', stage: 'Exploratory Discussions',
      archived: false, prob: 30, probCat: 'Moderate Probability', practiceSharePct: 90,
      fixed: [{ year: 2026, amountUSD: 1400000 }], variable: [{ year: 2026, amountUSD: 600000 }],
      metric: 'Investment decision reached on ≥2 priority healthcare assets within project term',
      competitor: 'Cascade Partners', bd: 'Tariq Benali', accountId: 'acc-d-sif',
    },
    {
      id: 'proj-d-04', name: 'Royal Capital Clinics — Operational Excellence',
      client: 'Royal Capital Clinics', location: 'Saudi Arabia', stage: 'Exploratory Discussions',
      archived: false, prob: 25, probCat: 'Low Probability', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 850000 }], variable: [],
      competitor: '', bd: 'Omar Khalil', accountId: 'acc-d-rcc',
    },
    {
      id: 'proj-d-05', name: 'Abu Dhabi Bio Fund — Portfolio Review',
      client: 'Abu Dhabi Bio Fund', location: 'United Arab Emirates', stage: 'Exploratory Discussions',
      archived: false, prob: 20, probCat: 'Low Probability', practiceSharePct: 75,
      fixed: [{ year: 2026, amountUSD: 600000 }], variable: [],
      competitor: '', bd: 'Layla Al-Rashidi', accountId: 'acc-d-abf',
    },
    {
      id: 'proj-d-06', name: 'Dubai Medical City — PPP Framework Design',
      client: 'Dubai Medical City', location: 'United Arab Emirates', stage: 'Exploratory Discussions',
      archived: false, prob: 30, probCat: 'Moderate Probability', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 1000000 }], variable: [{ year: 2026, amountUSD: 340000 }],
      metric: 'PPP framework approved by regulator and at least one private partner MOU signed',
      competitor: 'Alpha Strategy', bd: 'Sophie Hartmann', accountId: 'acc-d-dmc',
    },
    {
      id: 'proj-d-07', name: 'Qatar Research Institute — R&D Strategy',
      client: 'Qatar Research Institute', location: 'Qatar', stage: 'Exploratory Discussions',
      archived: false, prob: 25, probCat: 'Low Probability', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 750000 }], variable: [],
      competitor: '', bd: 'Layla Al-Rashidi', accountId: 'acc-d-qri',
    },
    {
      id: 'proj-d-08', name: 'Sunrise Hospitals — Regional Expansion',
      client: 'Sunrise Hospitals', location: 'India', stage: 'Exploratory Discussions',
      archived: false, prob: 30, probCat: 'Moderate Probability', practiceSharePct: 80,
      fixed: [{ year: 2026, amountUSD: 500000 }], variable: [],
      competitor: '', bd: 'Priya Nambiar', accountId: 'acc-d-ind3',
    },

    // ── Proposal Under Development (7) ───────────────────────────────────────
    {
      id: 'proj-d-09', name: 'National Health Insurance Authority — Benefit Design Reform',
      client: 'National Health Insurance Authority', location: 'Saudi Arabia', stage: 'Proposal Under Development',
      archived: false, prob: 55, probCat: 'Moderate Probability', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 3200000 }], variable: [{ year: 2026, amountUSD: 1000000 }, { year: 2027, amountUSD: 500000 }],
      metric: 'New benefit package enacted by National Health Insurance Authority board and claims cost per beneficiary reduced ≥10% YoY',
      competitor: 'Cascade Partners', bd: 'Arjun Mehrotra', accountId: 'acc-d-npa',
      rfpRelease: '2026-02-10', rfpSubmission: '2026-04-25',
    },
    {
      id: 'proj-d-10', name: 'Ministry of Health — PHC Strategy',
      client: 'Ministry of Health', location: 'Saudi Arabia', stage: 'Proposal Under Development',
      archived: false, prob: 45, probCat: 'Moderate Probability', practiceSharePct: 90,
      fixed: [{ year: 2026, amountUSD: 1800000 }], variable: [{ year: 2027, amountUSD: 600000 }],
      metric: 'PHC strategy endorsed by MoH leadership and pilot rollout in ≥3 regions initiated',
      competitor: 'Alpha Strategy', bd: 'Tariq Benali', accountId: 'acc-d-moh',
      rfpRelease: '2026-03-01', rfpSubmission: '2026-05-10',
    },
    {
      id: 'proj-d-11', name: 'Kingdom Health Company — Operating Model',
      client: 'Kingdom Health Company', location: 'Saudi Arabia', stage: 'Proposal Under Development',
      archived: false, prob: 50, probCat: 'Moderate Probability', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 1450000 }], variable: [],
      competitor: '', bd: 'Omar Khalil', accountId: 'acc-d-khc',
    },
    {
      id: 'proj-d-12', name: 'Emirates Health Authority — Regulatory Reform',
      client: 'Emirates Health Authority', location: 'United Arab Emirates', stage: 'Proposal Under Development',
      archived: false, prob: 60, probCat: 'Moderate Probability', practiceSharePct: 85,
      fixed: [{ year: 2026, amountUSD: 2350000 }], variable: [{ year: 2026, amountUSD: 800000 }],
      metric: '≥3 regulatory reforms gazetted within 12 months of final report delivery',
      competitor: 'Cascade Partners', bd: 'Layla Al-Rashidi', accountId: 'acc-d-eha',
      rfpRelease: '2026-02-15', rfpSubmission: '2026-04-30',
    },
    {
      id: 'proj-d-13', name: 'Gulf Premier Hospitals — Network Optimisation',
      client: 'Gulf Premier Hospitals', location: 'United Arab Emirates', stage: 'Proposal Under Development',
      archived: false, prob: 45, probCat: 'Moderate Probability', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 1800000 }], variable: [],
      competitor: 'Alpha Strategy', bd: 'Sophie Hartmann', accountId: 'acc-d-gph',
    },
    {
      id: 'proj-d-14', name: 'Qatar Health Corporation — Clinical Strategy',
      client: 'Qatar Health Corporation', location: 'Qatar', stage: 'Proposal Under Development',
      archived: false, prob: 55, probCat: 'Moderate Probability', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 2100000 }], variable: [{ year: 2027, amountUSD: 700000 }],
      metric: 'Clinical strategy approved by QHC board and KPI baseline established across all priority service lines',
      competitor: 'Cascade Partners', bd: 'Layla Al-Rashidi', accountId: 'acc-d-qhc',
      rfpRelease: '2026-03-05', rfpSubmission: '2026-05-20',
    },
    {
      id: 'proj-d-15', name: 'Meridian Pharma Group — Commercial Strategy',
      client: 'Meridian Pharma Group', location: 'India', stage: 'Proposal Under Development',
      archived: false, prob: 50, probCat: 'Moderate Probability', practiceSharePct: 70,
      fixed: [{ year: 2026, amountUSD: 950000 }], variable: [],
      competitor: '', bd: 'Priya Nambiar', accountId: 'acc-d-ind2',
    },

    // ── Proposal Submitted (5) ───────────────────────────────────────────────
    {
      id: 'proj-d-16', name: 'Supreme Health Council — Vision Alignment Programme',
      client: 'Supreme Health Council', location: 'Saudi Arabia', stage: 'Proposal Submitted',
      archived: false, prob: 65, probCat: 'Moderate Probability', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 3200000 }], variable: [{ year: 2026, amountUSD: 1000000 }, { year: 2027, amountUSD: 600000 }],
      metric: 'Vision alignment framework adopted by all SHC member entities and national KPI dashboard live',
      competitor: 'Cascade Partners', bd: 'Arjun Mehrotra', accountId: 'acc-d-shc',
      rfpSubmission: '2026-03-15',
    },
    {
      id: 'proj-d-17', name: 'National Research Centre — Capability Build',
      client: 'National Research Centre', location: 'Saudi Arabia', stage: 'Proposal Submitted',
      archived: false, prob: 60, probCat: 'Moderate Probability', practiceSharePct: 90,
      fixed: [{ year: 2026, amountUSD: 1500000 }], variable: [],
      competitor: '', bd: 'Tariq Benali', accountId: 'acc-d-nrc',
      rfpSubmission: '2026-02-28',
    },
    {
      id: 'proj-d-18', name: 'United Pharma Holdings — Launch Strategy',
      client: 'United Pharma Holdings', location: 'United Arab Emirates', stage: 'Proposal Submitted',
      archived: false, prob: 70, probCat: 'High Probability', practiceSharePct: 75,
      fixed: [{ year: 2026, amountUSD: 1100000 }], variable: [{ year: 2026, amountUSD: 350000 }],
      metric: 'Product achieves ≥15% market share within 12 months of commercial launch',
      competitor: 'Alpha Strategy', bd: 'Sophie Hartmann', accountId: 'acc-d-uph',
      rfpSubmission: '2026-03-20',
    },
    {
      id: 'proj-d-19', name: 'Public Health Authority — Preventive Health Framework',
      client: 'Public Health Authority', location: 'Saudi Arabia', stage: 'Proposal Submitted',
      archived: false, prob: 65, probCat: 'Moderate Probability', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 1800000 }], variable: [{ year: 2027, amountUSD: 600000 }],
      metric: 'National preventive health framework published and ≥5 prevention programmes operationalised',
      competitor: 'Cascade Partners', bd: 'Rafi Al-Hashimi', accountId: 'acc-d-pha',
      rfpSubmission: '2026-03-10',
    },
    {
      id: 'proj-d-20', name: 'Indus Health Systems — Digital Transformation',
      client: 'Indus Health Systems', location: 'India', stage: 'Proposal Submitted',
      archived: false, prob: 60, probCat: 'Moderate Probability', practiceSharePct: 80,
      fixed: [{ year: 2026, amountUSD: 1600000 }], variable: [{ year: 2026, amountUSD: 450000 }, { year: 2027, amountUSD: 280000 }],
      metric: 'EMR system live across ≥80% of facilities and patient wait times reduced ≥20%',
      competitor: '', bd: 'Vikram Sethi', accountId: 'acc-d-ind1',
      rfpSubmission: '2026-03-25',
    },

    // ── Invited to Pitch (3) ─────────────────────────────────────────────────
    {
      id: 'proj-d-21', name: 'National Health Insurance Authority — Provider Payment Reform',
      client: 'National Health Insurance Authority', location: 'Saudi Arabia', stage: 'Invited to Pitch',
      archived: false, prob: 75, probCat: 'High Probability', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 5500000 }, { year: 2027, amountUSD: 2000000 }], variable: [{ year: 2027, amountUSD: 1500000 }],
      metric: 'New DRG-based payment model piloted in ≥10 hospitals with demonstrated cost neutrality',
      competitor: 'Cascade Partners', bd: 'Arjun Mehrotra', accountId: 'acc-d-npa',
      expectedStart: '2026-07-01', expectedDuration: '12 months',
    },
    {
      id: 'proj-d-22', name: 'Emirates Health Authority — Strategy 2030',
      client: 'Emirates Health Authority', location: 'United Arab Emirates', stage: 'Invited to Pitch',
      archived: false, prob: 80, probCat: 'High Probability', practiceSharePct: 85,
      fixed: [{ year: 2026, amountUSD: 3800000 }], variable: [{ year: 2026, amountUSD: 1200000 }],
      metric: 'Strategy 2030 roadmap formally adopted by EHA board and Year 1 implementation plan approved',
      competitor: 'Alpha Strategy', bd: 'Layla Al-Rashidi', accountId: 'acc-d-eha',
      expectedStart: '2026-06-01', expectedDuration: '9 months',
    },
    {
      id: 'proj-d-23', name: 'Indus Health Systems — Market Entry Support',
      client: 'Indus Health Systems', location: 'India', stage: 'Invited to Pitch',
      archived: false, prob: 78, probCat: 'High Probability', practiceSharePct: 70,
      fixed: [{ year: 2026, amountUSD: 650000 }], variable: [],
      competitor: '', bd: 'Priya Nambiar', accountId: 'acc-d-ind1',
      expectedStart: '2026-05-15', expectedDuration: '6 months',
    },

    // ── Project Won (4) ──────────────────────────────────────────────────────
    {
      id: 'proj-d-24', name: 'Ministry of Health — Hospital Masterplan',
      client: 'Ministry of Health', location: 'Saudi Arabia', stage: 'Project Won',
      archived: false, prob: 100, probCat: 'Confirmed Revenue', practiceSharePct: 100,
      fixed: [{ year: 2025, amountUSD: 2200000 }, { year: 2026, amountUSD: 1300000 }], variable: [{ year: 2026, amountUSD: 750000 }],
      metric: 'Masterplan approved by MoH and construction procurement initiated for ≥1 priority facility',
      competitor: '', bd: 'Arjun Mehrotra', accountId: 'acc-d-moh',
      expectedStart: '2025-09-01', expectedDuration: '9 months',
    },
    {
      id: 'proj-d-25', name: 'Emirates Health Authority — Digital Health Roadmap',
      client: 'Emirates Health Authority', location: 'United Arab Emirates', stage: 'Project Won',
      archived: false, prob: 100, probCat: 'Confirmed Revenue', practiceSharePct: 90,
      fixed: [{ year: 2025, amountUSD: 1600000 }, { year: 2026, amountUSD: 800000 }], variable: [{ year: 2025, amountUSD: 680000 }],
      metric: 'Digital health roadmap delivered and ≥2 flagship digital programmes funded for implementation',
      competitor: '', bd: 'Layla Al-Rashidi', accountId: 'acc-d-eha',
      expectedStart: '2025-10-01', expectedDuration: '6 months',
    },
    {
      id: 'proj-d-26', name: 'Indus Health Systems — Operational Review',
      client: 'Indus Health Systems', location: 'India', stage: 'Project Won',
      archived: false, prob: 100, probCat: 'Confirmed Revenue', practiceSharePct: 80,
      fixed: [{ year: 2025, amountUSD: 650000 }], variable: [],
      competitor: '', bd: 'Priya Nambiar', accountId: 'acc-d-ind1',
      expectedStart: '2025-11-01', expectedDuration: '4 months',
    },
    {
      id: 'proj-d-27', name: 'Supreme Health Council — Transformation Support',
      client: 'Supreme Health Council', location: 'Saudi Arabia', stage: 'Project Won',
      archived: false, prob: 100, probCat: 'Confirmed Revenue', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 3200000 }, { year: 2027, amountUSD: 1600000 }], variable: [{ year: 2027, amountUSD: 800000 }],
      metric: '≥75% of transformation workstreams rated on-track at 12-month governance review',
      competitor: '', bd: 'Arjun Mehrotra', accountId: 'acc-d-shc',
      expectedStart: '2026-02-01', expectedDuration: '18 months',
    },

    // ── Project Lost (2) ────────────────────────────────────────────────────
    {
      id: 'proj-d-28', name: 'Gulf Premier Hospitals — Strategy Refresh',
      client: 'Gulf Premier Hospitals', location: 'United Arab Emirates', stage: 'Project Lost',
      archived: true, prob: 0, probCat: 'Low Probability', practiceSharePct: 100,
      fixed: [{ year: 2025, amountUSD: 250000 }], variable: [],
      competitor: 'Alpha Strategy', bd: 'Sophie Hartmann', accountId: 'acc-d-gph',
    },
    {
      id: 'proj-d-29', name: 'Meridian Pharma Group — Regulatory Affairs',
      client: 'Meridian Pharma Group', location: 'India', stage: 'Project Lost',
      archived: true, prob: 0, probCat: 'Low Probability', practiceSharePct: 75,
      fixed: [{ year: 2025, amountUSD: 120000 }], variable: [],
      competitor: 'Cascade Partners', bd: 'Priya Nambiar', accountId: 'acc-d-ind2',
    },

    // ── RfP Delayed / Cancelled (1) ─────────────────────────────────────────
    {
      id: 'proj-d-30', name: 'Qatar Health Corporation — National Registry',
      client: 'Qatar Health Corporation', location: 'Qatar', stage: 'RfP Delayed/Cancelled',
      archived: false, prob: 0, probCat: 'Low Probability', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 550000 }], variable: [],
      competitor: '', bd: 'Layla Al-Rashidi', accountId: 'acc-d-qhc',
      rfpRelease: '2026-01-15',
    },

    // ── Additional Won Projects (for full capability coverage) ───────────────
    // Clinical & Care Excellence
    {
      id: 'proj-d-31', name: 'Qatar Health Corporation — Clinical Excellence Programme',
      client: 'Qatar Health Corporation', location: 'Qatar', stage: 'Project Won',
      archived: false, prob: 100, probCat: 'Confirmed Revenue', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 1400000 }], variable: [],
      metric: '≥80% of priority pathways standardised and clinical variation reduced ≥25% across target specialties',
      competitor: '', bd: 'Layla Al-Rashidi', accountId: 'acc-d-qhc',
      expectedStart: '2026-01-15', expectedDuration: '12 months',
    },
    // Investment & Transaction Advisory
    {
      id: 'proj-d-32', name: 'Abu Dhabi Bio Fund — Healthcare Portfolio Assessment',
      client: 'Abu Dhabi Bio Fund', location: 'United Arab Emirates', stage: 'Project Won',
      archived: false, prob: 100, probCat: 'Confirmed Revenue', practiceSharePct: 100,
      fixed: [{ year: 2025, amountUSD: 280000 }, { year: 2026, amountUSD: 570000 }], variable: [],
      metric: 'Portfolio rationalisation plan approved by fund investment committee with ≥2 exit or acquisition recommendations',
      competitor: '', bd: 'Layla Al-Rashidi', accountId: 'acc-d-abf',
      expectedStart: '2025-11-01', expectedDuration: '6 months',
    },
    // Commercial & Growth
    {
      id: 'proj-d-33', name: 'Gulf Social Insurance — Provider Payment Reform',
      client: 'Gulf Social Insurance', location: 'Saudi Arabia', stage: 'Project Won',
      archived: false, prob: 100, probCat: 'Confirmed Revenue', practiceSharePct: 100,
      fixed: [{ year: 2026, amountUSD: 1100000 }, { year: 2027, amountUSD: 400000 }], variable: [],
      metric: 'New DRG-aligned payment framework validated in pilot and recommended for national rollout',
      competitor: '', bd: 'Arjun Mehrotra', accountId: 'acc-d-gsi',
      expectedStart: '2026-02-15', expectedDuration: '10 months',
    },
    // Regulatory & Sustainability
    {
      id: 'proj-d-34', name: 'Emirates Health Authority — Accreditation Readiness',
      client: 'Emirates Health Authority', location: 'United Arab Emirates', stage: 'Project Won',
      archived: false, prob: 100, probCat: 'Confirmed Revenue', practiceSharePct: 100,
      fixed: [{ year: 2025, amountUSD: 150000 }, { year: 2026, amountUSD: 600000 }], variable: [],
      metric: '≥90% of CBAHI criteria met at gap-close review; all critical findings remediated before accreditation survey',
      competitor: '', bd: 'Layla Al-Rashidi', accountId: 'acc-d-eha',
      expectedStart: '2025-12-01', expectedDuration: '7 months',
    },
    // India Won — Service Line Growth
    {
      id: 'proj-d-35', name: 'Sunrise Hospitals — Service Line Growth Strategy',
      client: 'Sunrise Hospitals', location: 'India', stage: 'Project Won',
      archived: false, prob: 100, probCat: 'Confirmed Revenue', practiceSharePct: 85,
      fixed: [{ year: 2026, amountUSD: 750000 }, { year: 2027, amountUSD: 300000 }], variable: [],
      metric: '≥3 priority service lines with validated growth strategies; ≥20% revenue uplift achieved within 18 months of rollout',
      competitor: '', bd: 'Priya Nambiar', accountId: 'acc-d-ind3',
      expectedStart: '2026-03-01', expectedDuration: '10 months',
    },
  ]

  for (const o of opps) {
    db.insert(projects).values({
      id: o.id,
      name: o.name,
      client: o.client,
      location: o.location,
      stage: o.stage,
      archived: o.archived,
      estimatedProbabilityPct: o.prob,
      probabilityCategory: o.probCat,
      practiceRevenueSharePct: o.practiceSharePct,
      revenueFixed: JSON.stringify(o.fixed),
      revenueVariableSchedule: JSON.stringify(o.variable),
      revenueVariableSuccessMetric: o.metric ?? '',
      likelyCompetitor: o.competitor,
      assignedBdResource: o.bd,
      notes: '',
      accountId: o.accountId,
      expectedStartDate: o.expectedStart ?? null,
      expectedDuration: o.expectedDuration ?? null,
      rfpReleaseDate: o.rfpRelease ?? null,
      rfpSubmissionDate: o.rfpSubmission ?? null,
      createdAt: now(),
      updatedAt: now(),
    }).run()
  }

  // ── Opportunity team ─────────────────────────────────────────────────────────

  console.log('Seeding opportunity team…')
  type OppTeamRow = {
    id: string; oppId: string; memberId: string; role: string
    alloc?: number; start?: string; end?: string
  }

  const oppTeam: OppTeamRow[] = [
    // ── Invited to Pitch: proj-d-21 (National Health Insurance Authority Provider Payment Reform, starts 2026-07-01, 12 months)
    // Arjun/Aisha/Ziad/Hassan are all on active projects → minimal BD time
    { id: 'ot-d-01', oppId: 'proj-d-21', memberId: 'tm-d-arjun-mehrotra',  role: 'Lead Partner',          alloc: 10 },
    { id: 'ot-d-02', oppId: 'proj-d-21', memberId: 'tm-d-aisha-qureshi',   role: 'Proposal Lead',         alloc: 10 },
    { id: 'ot-d-03', oppId: 'proj-d-21', memberId: 'tm-d-ziad-moukheiber', role: 'Support',               alloc: 10 },
    { id: 'ot-d-18', oppId: 'proj-d-21', memberId: 'tm-d-tariq-benali',    role: 'Subject Matter Expert', alloc: 15 },
    { id: 'ot-d-19', oppId: 'proj-d-21', memberId: 'tm-d-hassan-mrabti',   role: 'Analyst',               alloc: 5  },

    // ── Invited to Pitch: proj-d-22 (EHA Strategy 2030, starts 2026-06-01, 9 months)
    // Nadia/Lena on active project → minimal BD; Sophie not on project → fuller BD contribution
    { id: 'ot-d-04', oppId: 'proj-d-22', memberId: 'tm-d-layla-rashidi',   role: 'Lead Partner',          alloc: 15 },
    { id: 'ot-d-05', oppId: 'proj-d-22', memberId: 'tm-d-nadia-bouchard',  role: 'Proposal Lead',         alloc: 10 },
    { id: 'ot-d-20', oppId: 'proj-d-22', memberId: 'tm-d-sophie-hartmann', role: 'Subject Matter Expert', alloc: 30 },
    { id: 'ot-d-21', oppId: 'proj-d-22', memberId: 'tm-d-lena-stromberg',  role: 'Analyst',               alloc: 10 },

    // ── Invited to Pitch: proj-d-23 (Indus Market Entry, starts 2026-05-15, 6 months)
    // Kavya on active project → minimal BD; Pooja not on project yet → fuller contribution
    { id: 'ot-d-16', oppId: 'proj-d-23', memberId: 'tm-d-priya-nambiar',   role: 'Lead Partner',          alloc: 15 },
    { id: 'ot-d-17', oppId: 'proj-d-23', memberId: 'tm-d-pooja-iyer',      role: 'Support',               alloc: 20 },
    { id: 'ot-d-22', oppId: 'proj-d-23', memberId: 'tm-d-kavya-pillai',    role: 'Analyst',               alloc: 10 },

    // ── Proposal Submitted: proj-d-16 (SHC Vision Alignment, rfpSubmission 2026-03-15)
    // Staffing dates: BD period
    { id: 'ot-d-06', oppId: 'proj-d-16', memberId: 'tm-d-arjun-mehrotra',  role: 'Lead Partner',          alloc: 10, start: '2026-01-15', end: '2026-05-15' },
    { id: 'ot-d-07', oppId: 'proj-d-16', memberId: 'tm-d-tariq-benali',    role: 'Subject Matter Expert', alloc: 15, start: '2026-01-15', end: '2026-05-15' },
    { id: 'ot-d-23', oppId: 'proj-d-16', memberId: 'tm-d-hassan-mrabti',   role: 'Analyst',               alloc: 5,  start: '2026-02-01', end: '2026-04-30' },

    // ── Proposal Submitted: proj-d-09 (National Health Insurance Authority Benefit Design Reform, rfpSubmission 2026-04-25)
    // Rafi not on project yet (starts April on d-27) → full proposal focus; Ziad on project → minimal
    { id: 'ot-d-08', oppId: 'proj-d-09', memberId: 'tm-d-arjun-mehrotra',  role: 'Lead Partner',          alloc: 10, start: '2026-03-01', end: '2026-06-15' },
    { id: 'ot-d-09', oppId: 'proj-d-09', memberId: 'tm-d-rafi-hashimi',    role: 'Proposal Lead',         alloc: 60, start: '2026-03-01', end: '2026-06-15' },
    { id: 'ot-d-24', oppId: 'proj-d-09', memberId: 'tm-d-ziad-moukheiber', role: 'Analyst',               alloc: 10, start: '2026-03-01', end: '2026-06-15' },

    // ── Proposal Under Development: proj-d-10 (MoH PHC Strategy, rfpSubmission 2026-05-10)
    // Sophie and Rafi both available for BD
    { id: 'ot-d-25', oppId: 'proj-d-10', memberId: 'tm-d-sophie-hartmann', role: 'Subject Matter Expert', alloc: 30, start: '2026-02-15', end: '2026-06-30' },
    { id: 'ot-d-26', oppId: 'proj-d-10', memberId: 'tm-d-rafi-hashimi',    role: 'Proposal Lead',         alloc: 40, start: '2026-03-01', end: '2026-06-30' },

    // ── Proposal Under Development: proj-d-12 (EHA Regulatory Reform, rfpSubmission 2026-04-30)
    // Omar not on project → substantive BD; Lena on project → minimal
    { id: 'ot-d-10', oppId: 'proj-d-12', memberId: 'tm-d-layla-rashidi',   role: 'Lead Partner',          alloc: 10, start: '2026-02-01', end: '2026-06-01' },
    { id: 'ot-d-11', oppId: 'proj-d-12', memberId: 'tm-d-omar-khalil',     role: 'Subject Matter Expert', alloc: 45, start: '2026-02-01', end: '2026-06-01' },
    { id: 'ot-d-27', oppId: 'proj-d-12', memberId: 'tm-d-lena-stromberg',  role: 'Analyst',               alloc: 5,  start: '2026-02-01', end: '2026-05-30' },

    // ── Proposal Under Development: proj-d-14 (QHC Clinical Strategy, rfpSubmission 2026-05-20)
    // Omar and Vikram both available; Vikram recently off project
    { id: 'ot-d-12', oppId: 'proj-d-14', memberId: 'tm-d-layla-rashidi',   role: 'Lead Partner',          alloc: 10, start: '2026-03-01', end: '2026-07-01' },
    { id: 'ot-d-13', oppId: 'proj-d-14', memberId: 'tm-d-omar-khalil',     role: 'Proposal Lead',         alloc: 40, start: '2026-03-01', end: '2026-07-01' },
    { id: 'ot-d-28', oppId: 'proj-d-14', memberId: 'tm-d-vikram-sethi',    role: 'Analyst',               alloc: 45, start: '2026-03-01', end: '2026-07-01' },

    // ── Proposal Submitted: proj-d-19 (PHA Preventive Health, rfpSubmission 2026-03-10)
    // Pooja not on project → significant BD time; Tariq on project → light touch
    { id: 'ot-d-29', oppId: 'proj-d-19', memberId: 'tm-d-pooja-iyer',      role: 'Analyst',               alloc: 45, start: '2026-01-20', end: '2026-05-15' },
    { id: 'ot-d-30', oppId: 'proj-d-19', memberId: 'tm-d-tariq-benali',    role: 'Subject Matter Expert', alloc: 15, start: '2026-02-01', end: '2026-04-30' },

    // ── Proposal Submitted: proj-d-20 (Indus Digital Transformation, rfpSubmission 2026-03-25)
    // Vikram available; Kavya on project → minimal
    { id: 'ot-d-14', oppId: 'proj-d-20', memberId: 'tm-d-priya-nambiar',   role: 'Lead Partner',          alloc: 10, start: '2026-02-01', end: '2026-05-30' },
    { id: 'ot-d-15', oppId: 'proj-d-20', memberId: 'tm-d-vikram-sethi',    role: 'Proposal Lead',         alloc: 50, start: '2026-02-01', end: '2026-05-30' },
    { id: 'ot-d-31', oppId: 'proj-d-20', memberId: 'tm-d-kavya-pillai',    role: 'Analyst',               alloc: 10, start: '2026-02-01', end: '2026-05-30' },

    // ── Proposal Under Development: proj-d-17 (NRC Capability Build, rfpSubmission 2026-02-28)
    // Pooja not on project → substantive BD alongside Sophie
    { id: 'ot-d-32', oppId: 'proj-d-17', memberId: 'tm-d-sophie-hartmann', role: 'Subject Matter Expert', alloc: 25, start: '2026-01-15', end: '2026-04-30' },
    { id: 'ot-d-33', oppId: 'proj-d-17', memberId: 'tm-d-pooja-iyer',      role: 'Analyst',               alloc: 30, start: '2026-01-15', end: '2026-04-15' },
  ]

  for (const ot of oppTeam) {
    db.insert(opportunityTeam).values({
      id: ot.id,
      opportunityId: ot.oppId,
      teamMemberId: ot.memberId,
      roleOnOpportunity: ot.role,
      allocationPct: ot.alloc ?? null,
      startDate: ot.start ?? null,
      endDate: ot.end ?? null,
      createdAt: now(),
    }).run()
  }

  // ── Project delivery (for won projects) ─────────────────────────────────────

  console.log('Seeding project delivery…')
  const deliveries = [
    {
      id: 'pd-d-24', projectId: 'proj-d-24', internalCode: 'AHA-KSA-001',
      deliveryStatus: 'In Progress', ragStatus: 'Green',
      startDate: '2025-09-01', endDate: '2026-06-30',
      pmId: 'tm-d-aisha-qureshi', clientContact: 'Director of Strategy',
      revenueInvoiced: 1750000, wonDate: '2025-08-15',
    },
    {
      id: 'pd-d-25', projectId: 'proj-d-25', internalCode: 'AHA-UAE-001',
      deliveryStatus: 'In Progress', ragStatus: 'Amber',
      startDate: '2025-10-01', endDate: '2026-03-31',
      pmId: 'tm-d-nadia-bouchard', clientContact: 'Chief Digital Officer',
      revenueInvoiced: 1200000, wonDate: '2025-09-20',
    },
    {
      id: 'pd-d-26', projectId: 'proj-d-26', internalCode: 'AHA-IND-001',
      deliveryStatus: 'Completed', ragStatus: 'Green',
      startDate: '2025-11-01', endDate: '2026-02-28',
      pmId: 'tm-d-vikram-sethi', clientContact: 'Chief Operating Officer',
      revenueInvoiced: 650000, wonDate: '2025-10-10',
    },
    {
      id: 'pd-d-27', projectId: 'proj-d-27', internalCode: 'AHA-KSA-002',
      deliveryStatus: 'In Progress', ragStatus: 'Green',
      startDate: '2026-02-01', endDate: '2027-07-31',
      pmId: 'tm-d-aisha-qureshi', clientContact: 'Chief Transformation Officer',
      revenueInvoiced: 800000, wonDate: '2026-01-20',
    },
    {
      id: 'pd-d-31', projectId: 'proj-d-31', internalCode: 'AHA-QAT-001',
      deliveryStatus: 'In Progress', ragStatus: 'Green',
      startDate: '2026-01-15', endDate: '2026-12-31',
      pmId: 'tm-d-omar-khalil', clientContact: 'Chief Medical Officer',
      revenueInvoiced: 350000, wonDate: '2025-12-20',
    },
    {
      id: 'pd-d-32', projectId: 'proj-d-32', internalCode: 'AHA-UAE-002',
      deliveryStatus: 'In Progress', ragStatus: 'Green',
      startDate: '2025-11-01', endDate: '2026-04-30',
      pmId: 'tm-d-omar-khalil', clientContact: 'Managing Director',
      revenueInvoiced: 280000, wonDate: '2025-10-15',
    },
    {
      id: 'pd-d-33', projectId: 'proj-d-33', internalCode: 'AHA-KSA-003',
      deliveryStatus: 'In Progress', ragStatus: 'Amber',
      startDate: '2026-02-15', endDate: '2026-12-15',
      pmId: 'tm-d-rafi-hashimi', clientContact: 'Director of Provider Relations',
      revenueInvoiced: 200000, wonDate: '2026-02-01',
    },
    {
      id: 'pd-d-34', projectId: 'proj-d-34', internalCode: 'AHA-UAE-003',
      deliveryStatus: 'In Progress', ragStatus: 'Green',
      startDate: '2025-12-01', endDate: '2026-06-30',
      pmId: 'tm-d-nadia-bouchard', clientContact: 'Head of Quality & Accreditation',
      revenueInvoiced: 150000, wonDate: '2025-11-10',
    },
    {
      id: 'pd-d-35', projectId: 'proj-d-35', internalCode: 'AHA-IND-002',
      deliveryStatus: 'In Progress', ragStatus: 'Green',
      startDate: '2026-03-01', endDate: '2026-12-31',
      pmId: 'tm-d-vikram-sethi', clientContact: 'Chief Strategy Officer',
      revenueInvoiced: 180000, wonDate: '2026-02-10',
    },
  ]

  for (const d of deliveries) {
    db.insert(projectDelivery).values({
      id: d.id,
      projectId: d.projectId,
      internalCode: d.internalCode,
      deliveryStatus: d.deliveryStatus,
      ragStatus: d.ragStatus,
      startDate: d.startDate,
      endDate: d.endDate,
      projectManagerId: d.pmId,
      clientDeliveryContact: d.clientContact,
      revenueInvoicedToDateUSD: d.revenueInvoiced,
      wonDate: d.wonDate,
      deliveryNotes: '',
      createdAt: now(),
      updatedAt: now(),
    }).run()
  }

  // ── Project team allocations (for in-progress delivery projects) ─────────────

  console.log('Seeding project team allocations…')
  const allocations = [
    // proj-d-24: MoH Hospital Masterplan (2025-09-01 → 2026-06-30)
    { id: 'pta-d-01', projectId: 'proj-d-24', memberId: 'tm-d-arjun-mehrotra',  pct: 20,  role: 'Partner',            start: '2025-09-01', end: '2026-06-30' },
    { id: 'pta-d-02', projectId: 'proj-d-24', memberId: 'tm-d-aisha-qureshi',   pct: 80,  role: 'Engagement Manager', start: '2025-09-01', end: '2026-06-30' },
    { id: 'pta-d-03', projectId: 'proj-d-24', memberId: 'tm-d-hassan-mrabti',   pct: 85,  role: 'Consultant',         start: '2025-09-01', end: '2026-06-30' },
    { id: 'pta-d-10', projectId: 'proj-d-24', memberId: 'tm-d-tariq-benali',    pct: 25,  role: 'Subject Expert',     start: '2025-09-01', end: '2026-03-31' },
    { id: 'pta-d-11', projectId: 'proj-d-24', memberId: 'tm-d-ziad-moukheiber', pct: 80,  role: 'Analyst',            start: '2025-09-01', end: '2026-04-30' },
    // proj-d-25: EHA Digital Health Roadmap (2025-10-01 → 2026-03-31)
    { id: 'pta-d-04', projectId: 'proj-d-25', memberId: 'tm-d-layla-rashidi',   pct: 20,  role: 'Partner',            start: '2025-10-01', end: '2026-03-31' },
    { id: 'pta-d-05', projectId: 'proj-d-25', memberId: 'tm-d-nadia-bouchard',  pct: 80,  role: 'Engagement Manager', start: '2025-10-01', end: '2026-03-31' },
    { id: 'pta-d-06', projectId: 'proj-d-25', memberId: 'tm-d-lena-stromberg',  pct: 90,  role: 'Consultant',         start: '2025-10-01', end: '2026-03-31' },
    { id: 'pta-d-12', projectId: 'proj-d-25', memberId: 'tm-d-sophie-hartmann', pct: 30,  role: 'Subject Expert',     start: '2025-10-01', end: '2026-01-31' },
    { id: 'pta-d-13', projectId: 'proj-d-25', memberId: 'tm-d-kavya-pillai',    pct: 80,  role: 'Analyst',            start: '2025-11-01', end: '2026-03-31' },
    // proj-d-26: Indus Operational Review (2025-11-01 → 2026-02-28)
    { id: 'pta-d-14', projectId: 'proj-d-26', memberId: 'tm-d-priya-nambiar',   pct: 15,  role: 'Partner',            start: '2025-11-01', end: '2026-02-28' },
    { id: 'pta-d-15', projectId: 'proj-d-26', memberId: 'tm-d-vikram-sethi',    pct: 80,  role: 'Engagement Manager', start: '2025-11-01', end: '2026-02-28' },
    { id: 'pta-d-16', projectId: 'proj-d-26', memberId: 'tm-d-kavya-pillai',    pct: 90,  role: 'Analyst',            start: '2025-11-01', end: '2026-02-28' },
    // proj-d-27: SHC Transformation Support (2026-02-01 → 2027-07-31)
    // Aisha transitions from d-24 (ends June), Ziad transitions from d-24 (ends April) — start dates staggered
    { id: 'pta-d-07', projectId: 'proj-d-27', memberId: 'tm-d-arjun-mehrotra',  pct: 15,  role: 'Partner',            start: '2026-02-01', end: '2027-07-31' },
    { id: 'pta-d-08', projectId: 'proj-d-27', memberId: 'tm-d-aisha-qureshi',   pct: 70,  role: 'Engagement Manager', start: '2026-07-01', end: '2027-07-31' },
    { id: 'pta-d-09', projectId: 'proj-d-27', memberId: 'tm-d-ziad-moukheiber', pct: 85,  role: 'Consultant',         start: '2026-05-01', end: '2027-07-31' },
    { id: 'pta-d-17', projectId: 'proj-d-27', memberId: 'tm-d-tariq-benali',    pct: 25,  role: 'Subject Expert',     start: '2026-04-01', end: '2027-07-31' },
    { id: 'pta-d-18', projectId: 'proj-d-27', memberId: 'tm-d-rafi-hashimi',    pct: 75,  role: 'Senior Consultant',  start: '2026-04-01', end: '2027-07-31' },
    { id: 'pta-d-19', projectId: 'proj-d-27', memberId: 'tm-d-pooja-iyer',      pct: 85,  role: 'Analyst',            start: '2026-04-01', end: '2027-07-31' },
    // proj-d-31: QHC Clinical Excellence (2026-01-15 → 2026-12-31)
    { id: 'pta-d-20', projectId: 'proj-d-31', memberId: 'tm-d-layla-rashidi',   pct: 15,  role: 'Partner',            start: '2026-01-15', end: '2026-12-31' },
    { id: 'pta-d-21', projectId: 'proj-d-31', memberId: 'tm-d-omar-khalil',     pct: 65,  role: 'Principal / PM',     start: '2026-01-15', end: '2026-12-31' },
    { id: 'pta-d-22', projectId: 'proj-d-31', memberId: 'tm-d-tariq-benali',    pct: 20,  role: 'Subject Expert',     start: '2026-01-15', end: '2026-06-30' },
    // proj-d-32: ABF Portfolio Assessment (2025-11-01 → 2026-04-30)
    { id: 'pta-d-23', projectId: 'proj-d-32', memberId: 'tm-d-layla-rashidi',   pct: 20,  role: 'Partner',            start: '2025-11-01', end: '2026-04-30' },
    { id: 'pta-d-24', projectId: 'proj-d-32', memberId: 'tm-d-omar-khalil',     pct: 70,  role: 'Principal / PM',     start: '2025-11-01', end: '2026-04-30' },
    // proj-d-33: GSI Provider Payment Reform (2026-02-15 → 2026-12-15)
    { id: 'pta-d-25', projectId: 'proj-d-33', memberId: 'tm-d-arjun-mehrotra',  pct: 10,  role: 'Partner',            start: '2026-02-15', end: '2026-12-15' },
    { id: 'pta-d-26', projectId: 'proj-d-33', memberId: 'tm-d-rafi-hashimi',    pct: 75,  role: 'Engagement Manager', start: '2026-02-15', end: '2026-12-15' },
    { id: 'pta-d-27', projectId: 'proj-d-33', memberId: 'tm-d-hassan-mrabti',   pct: 80,  role: 'Senior Consultant',  start: '2026-03-01', end: '2026-12-15' },
    // proj-d-34: EHA Accreditation Readiness (2025-12-01 → 2026-06-30)
    { id: 'pta-d-28', projectId: 'proj-d-34', memberId: 'tm-d-layla-rashidi',   pct: 15,  role: 'Partner',            start: '2025-12-01', end: '2026-06-30' },
    { id: 'pta-d-29', projectId: 'proj-d-34', memberId: 'tm-d-nadia-bouchard',  pct: 70,  role: 'Engagement Manager', start: '2025-12-01', end: '2026-06-30' },
    { id: 'pta-d-30', projectId: 'proj-d-34', memberId: 'tm-d-lena-stromberg',  pct: 75,  role: 'Consultant',         start: '2025-12-01', end: '2026-03-31' },
    // proj-d-35: Sunrise Hospitals Service Line Growth (2026-03-01 → 2026-12-31)
    { id: 'pta-d-31', projectId: 'proj-d-35', memberId: 'tm-d-priya-nambiar',   pct: 15,  role: 'Partner',            start: '2026-03-01', end: '2026-12-31' },
    { id: 'pta-d-32', projectId: 'proj-d-35', memberId: 'tm-d-vikram-sethi',    pct: 80,  role: 'Engagement Manager', start: '2026-03-01', end: '2026-12-31' },
    { id: 'pta-d-33', projectId: 'proj-d-35', memberId: 'tm-d-kavya-pillai',    pct: 80,  role: 'Analyst',            start: '2026-04-01', end: '2026-12-31' },
  ]

  for (const a of allocations) {
    db.insert(projectTeamAllocation).values({
      id: a.id,
      projectId: a.projectId,
      teamMemberId: a.memberId,
      allocationPct: a.pct,
      roleOnProject: a.role,
      startDate: a.start,
      endDate: a.end,
      createdAt: now(),
    }).run()
  }

  // ── Capabilities taxonomy ──────────────────────────────────────────────────
  const caps = [
    { id: 'cap-1', name: 'Strategy & Transformation',        slug: 'strategy-transformation',     description: 'Corporate strategy, market entry, and national health system design. We help clients navigate complex transformation agendas and define long-term strategic direction.', maturity: 'core',       iconName: 'Compass',             sortOrder: 0, leadId: 'tm-d-arjun-mehrotra'  },
    { id: 'cap-2', name: 'Clinical & Care Excellence',        slug: 'clinical-care-excellence',    description: 'Clinical pathway design, outcomes measurement, and specialty service optimisation. We help providers and payers improve the quality and efficiency of care delivery.', maturity: 'core',       iconName: 'Heartbeat',           sortOrder: 1, leadId: 'tm-d-tariq-benali'    },
    { id: 'cap-3', name: 'Operational Effectiveness',         slug: 'operational-effectiveness',   description: 'Capacity planning, patient flow redesign, supply chain, and workforce productivity. We drive measurable operational improvements across healthcare organisations.', maturity: 'core',       iconName: 'GearSix',             sortOrder: 2, leadId: 'tm-d-omar-khalil'     },
    { id: 'cap-4', name: 'Investment & Transaction Advisory', slug: 'investment-transaction',      description: 'Commercial due diligence, portfolio rationalisation, and M&A integration support. We help investors and operators make better decisions across the deal lifecycle.', maturity: 'core',       iconName: 'Briefcase',           sortOrder: 3, leadId: 'tm-d-omar-khalil'     },
    { id: 'cap-5', name: 'Commercial & Growth',               slug: 'commercial-growth',           description: 'Revenue cycle optimisation, pricing strategy, service line growth, and patient segmentation. We unlock commercial performance for healthcare providers and payers.', maturity: 'core',       iconName: 'CurrencyCircleDollar', sortOrder: 4, leadId: 'tm-d-priya-nambiar'   },
    { id: 'cap-6', name: 'AI & Digital Transformation',       slug: 'ai-digital-transformation',  description: 'Predictive analytics, digital patient engagement, and AI strategy. We help clients define and execute their digital and AI transformation roadmaps.', maturity: 'incubating', iconName: 'Brain',               sortOrder: 5, leadId: 'tm-d-sophie-hartmann' },
    { id: 'cap-7', name: 'Regulatory & Sustainability',       slug: 'regulatory-sustainability',   description: 'Regulatory readiness and ESG strategy for healthcare organisations. We support clients in navigating compliance requirements and embedding sustainability into operations.', maturity: 'incubating', iconName: 'Leaf',                sortOrder: 6, leadId: 'tm-d-layla-rashidi'   },
  ]

  for (const c of caps) {
    db.insert(capabilities).values({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      maturity: c.maturity,
      iconName: c.iconName,
      sortOrder: c.sortOrder,
      leadId: c.leadId,
      createdAt: now(),
      updatedAt: now(),
    }).run()
  }

  const subs = [
    // Strategy & Transformation
    { id: 'sub-1-1',  capId: 'cap-1', name: 'Corporate Strategy Refresh',                   slug: 'corporate-strategy-refresh',           description: 'Defining or refreshing corporate strategy, including vision, strategic priorities, and performance targets.',                                          sortOrder: 0 },
    { id: 'sub-1-2',  capId: 'cap-1', name: 'Market Entry Strategy',                         slug: 'market-entry-strategy',                description: 'Evaluating and structuring entry into new geographies or service segments, including market sizing and go-to-market planning.',                       sortOrder: 1 },
    { id: 'sub-1-3',  capId: 'cap-1', name: 'Executive Rapid Response',                      slug: 'executive-rapid-response',             description: 'Short-cycle CEO/Board advisory on urgent strategic or operational challenges, typically 4–8 weeks.',                                              sortOrder: 2 },
    { id: 'sub-1-4',  capId: 'cap-1', name: 'Healthcare System Design & National Strategy',  slug: 'healthcare-system-design',             description: 'Designing or reforming national health systems, including vision-setting, financing models, and implementation roadmaps for ministries.',             sortOrder: 3 },
    // Clinical & Care Excellence
    { id: 'sub-2-1',  capId: 'cap-2', name: 'Clinical Pathway Standardisation',              slug: 'clinical-pathway-standardisation',     description: 'Designing evidence-based clinical pathways to reduce variation, improve outcomes, and lower cost-per-episode across specialties.',                   sortOrder: 0 },
    { id: 'sub-2-2',  capId: 'cap-2', name: 'Outcomes Measurement Framework',                slug: 'outcomes-measurement-framework',       description: 'Building the data infrastructure and governance needed to track, report, and act on clinical outcomes at scale.',                                    sortOrder: 1 },
    { id: 'sub-2-3',  capId: 'cap-2', name: 'Specialty Service Optimisation',                slug: 'specialty-service-optimisation',       description: 'Improving performance of specific clinical specialties — oncology, cardiovascular, orthopaedics — through demand management and capacity redesign.', sortOrder: 2 },
    // Operational Effectiveness
    { id: 'sub-3-1',  capId: 'cap-3', name: 'Capacity & Demand Planning',                    slug: 'capacity-demand-planning',             description: 'Modelling patient demand and matching it to physical and workforce capacity to reduce waiting times and improve asset utilisation.',                   sortOrder: 0 },
    { id: 'sub-3-2',  capId: 'cap-3', name: 'Patient Flow Redesign',                         slug: 'patient-flow-redesign',                description: 'Redesigning end-to-end patient journeys across emergency, elective, and outpatient settings to reduce length of stay and improve throughput.',       sortOrder: 1 },
    { id: 'sub-3-3',  capId: 'cap-3', name: 'Supply Chain Optimisation',                     slug: 'supply-chain-optimisation',            description: 'Streamlining procurement, inventory management, and logistics for pharmaceuticals, consumables, and medical devices.',                             sortOrder: 2 },
    { id: 'sub-3-4',  capId: 'cap-3', name: 'Workforce Productivity Programs',               slug: 'workforce-productivity-programs',      description: 'Improving clinical and non-clinical workforce productivity through scheduling optimisation, task redesign, and performance management.',             sortOrder: 3 },
    // Investment & Transaction Advisory
    { id: 'sub-4-1',  capId: 'cap-4', name: 'Commercial / Vendor Due Diligence',             slug: 'commercial-due-diligence',             description: 'Independent assessment of market position, growth potential, and commercial risks for healthcare assets, prepared for investors or sellers.',           sortOrder: 0 },
    { id: 'sub-4-2',  capId: 'cap-4', name: 'Portfolio Rationalisation',                     slug: 'portfolio-rationalisation',            description: 'Evaluating and restructuring healthcare asset portfolios to improve returns, reduce complexity, or prepare for exit.',                              sortOrder: 1 },
    { id: 'sub-4-3',  capId: 'cap-4', name: 'M&A Integration Planning',                      slug: 'ma-integration-planning',              description: 'Designing and executing post-merger integration programmes, from synergy identification through to operational go-live.',                            sortOrder: 2 },
    // Commercial & Growth
    { id: 'sub-5-1',  capId: 'cap-5', name: 'Revenue Cycle Optimisation',                    slug: 'revenue-cycle-optimisation',           description: 'Improving claims submission, coding accuracy, denial management, and collections to maximise net revenue for providers.',                          sortOrder: 0 },
    { id: 'sub-5-2',  capId: 'cap-5', name: 'Pricing & Contracting Strategy',                slug: 'pricing-contracting-strategy',         description: 'Designing pricing frameworks and payer contracting strategies that optimise revenue while supporting access and quality goals.',                     sortOrder: 1 },
    { id: 'sub-5-3',  capId: 'cap-5', name: 'Service Line Growth Plans',                     slug: 'service-line-growth-plans',            description: 'Building growth strategies for specific clinical or operational service lines, including demand generation, capacity, and partnership models.',       sortOrder: 2 },
    { id: 'sub-5-4',  capId: 'cap-5', name: 'Patient Segmentation Strategy',                 slug: 'patient-segmentation-strategy',        description: 'Segmenting patient populations by value, need, and behaviour to improve targeting, retention, and care programme design.',                          sortOrder: 3 },
    // AI & Digital Transformation
    { id: 'sub-6-1',  capId: 'cap-6', name: 'Predictive Analytics Models',                   slug: 'predictive-analytics-models',          description: 'Developing and deploying predictive models for readmission, demand forecasting, deterioration detection, and other clinical and operational use cases.', sortOrder: 0 },
    { id: 'sub-6-2',  capId: 'cap-6', name: 'Digital Patient Engagement',                    slug: 'digital-patient-engagement',           description: 'Designing digital channels and tools — portals, apps, messaging — that improve patient activation, adherence, and experience.',                    sortOrder: 1 },
    { id: 'sub-6-3',  capId: 'cap-6', name: 'AI Strategy / Use Case Analysis',               slug: 'ai-strategy-use-case',                 description: 'Defining an organisation\'s AI strategy, prioritising use cases, and building the governance and data foundations required for deployment.',          sortOrder: 2 },
    // Regulatory & Sustainability
    { id: 'sub-7-1',  capId: 'cap-7', name: 'Regulatory Readiness',                          slug: 'regulatory-readiness',                 description: 'Preparing healthcare organisations for accreditation, licensing, and regulatory submissions in GCC and Indian markets.',                              sortOrder: 0 },
    { id: 'sub-7-2',  capId: 'cap-7', name: 'Sustainability / ESG Strategy',                 slug: 'sustainability-esg-strategy',          description: 'Embedding environmental, social, and governance priorities into healthcare strategy, operations, and reporting frameworks.',                          sortOrder: 1 },
  ]

  for (const s of subs) {
    db.insert(subCapabilities).values({
      id: s.id,
      capabilityId: s.capId,
      name: s.name,
      slug: s.slug,
      description: s.description,
      sortOrder: s.sortOrder,
      createdAt: now(),
      updatedAt: now(),
    }).run()
  }

  // ── Team member capability mappings ───────────────────────────────────────
  // Champions: Partners, Directors, Principals only.
  // EMs/SCs/Associates are practitioners with appropriate competency levels.
  // market field stored as JSON array; null for practitioners.

  console.log('Seeding team member capabilities…')

  type TmCap = {
    id: string; memberId: string; subId: string
    role: 'champion' | 'practitioner'
    market?: string[]   // champions only
    level?: string      // competencyLevel
    notes?: string
  }

  const tmCaps: TmCap[] = [
    // ── Arjun Mehrotra — Partner, KSA ───────────────────────────────────────
    { id: 'tmc-01', memberId: 'tm-d-arjun-mehrotra', subId: 'sub-1-4', role: 'champion',    market: ['KSA'], level: 'expert',    notes: 'Lead architect of national health system engagements in KSA; primary ministerial relationship.' },
    { id: 'tmc-02', memberId: 'tm-d-arjun-mehrotra', subId: 'sub-1-1', role: 'champion',    market: ['KSA'], level: 'expert',    notes: 'Leads all KSA corporate strategy mandates; extensive C-suite advisory track record.' },
    { id: 'tmc-03', memberId: 'tm-d-arjun-mehrotra', subId: 'sub-4-1', role: 'practitioner', level: 'expert',   notes: 'Extensive CDD experience across GCC provider and payor assets.' },
    { id: 'tmc-04', memberId: 'tm-d-arjun-mehrotra', subId: 'sub-1-2', role: 'practitioner', level: 'advanced', notes: 'Supported several KSA market-entry mandates for international health groups.' },

    // ── Layla Al-Rashidi — Partner, UAE ─────────────────────────────────────
    { id: 'tmc-05', memberId: 'tm-d-layla-rashidi',  subId: 'sub-7-1', role: 'champion',    market: ['UAE'], level: 'expert',    notes: 'Primary relationship with DHA and HAAD; led multiple accreditation and licensing submissions.' },
    { id: 'tmc-06', memberId: 'tm-d-layla-rashidi',  subId: 'sub-2-2', role: 'champion',    market: ['UAE'], level: 'expert',    notes: 'Designed UAE outcomes framework adopted by two major health authorities.' },
    { id: 'tmc-07', memberId: 'tm-d-layla-rashidi',  subId: 'sub-1-2', role: 'practitioner', level: 'advanced', notes: 'Considerable experience advising multinationals on UAE and GCC market entry.' },
    { id: 'tmc-08', memberId: 'tm-d-layla-rashidi',  subId: 'sub-5-3', role: 'practitioner', level: 'proficient' },

    // ── Priya Nambiar — Partner, IND ─────────────────────────────────────────
    { id: 'tmc-09', memberId: 'tm-d-priya-nambiar',  subId: 'sub-5-3', role: 'champion',    market: ['IND'], level: 'expert',    notes: 'Leads all service line growth mandates for Indian hospital groups; deep network in corporate hospital sector.' },
    { id: 'tmc-10', memberId: 'tm-d-priya-nambiar',  subId: 'sub-4-1', role: 'champion',    market: ['IND'], level: 'expert',    notes: 'Led CDD across multiple Indian healthcare asset transactions for PE and strategic buyers.' },
    { id: 'tmc-11', memberId: 'tm-d-priya-nambiar',  subId: 'sub-1-1', role: 'practitioner', level: 'advanced' },
    { id: 'tmc-12', memberId: 'tm-d-priya-nambiar',  subId: 'sub-1-2', role: 'practitioner', level: 'advanced', notes: 'Deep experience advising Indian chains on international expansion.' },

    // ── Tariq Benali — Director, KSA ─────────────────────────────────────────
    { id: 'tmc-13', memberId: 'tm-d-tariq-benali',   subId: 'sub-3-1', role: 'champion',    market: ['KSA'], level: 'expert',    notes: 'Regional authority on hospital capacity modelling; developed firm\'s demand forecasting methodology.' },
    { id: 'tmc-14', memberId: 'tm-d-tariq-benali',   subId: 'sub-2-1', role: 'champion',    market: ['KSA'], level: 'expert',    notes: 'Designed clinical pathway programmes across oncology, cardiovascular, and orthopaedics in KSA.' },
    { id: 'tmc-15', memberId: 'tm-d-tariq-benali',   subId: 'sub-3-2', role: 'practitioner', level: 'advanced' },
    { id: 'tmc-16', memberId: 'tm-d-tariq-benali',   subId: 'sub-2-3', role: 'practitioner', level: 'proficient' },
    { id: 'tmc-17', memberId: 'tm-d-tariq-benali',   subId: 'sub-3-4', role: 'practitioner', level: 'proficient' },

    // ── Sophie Hartmann — Principal, UAE ─────────────────────────────────────
    { id: 'tmc-18', memberId: 'tm-d-sophie-hartmann', subId: 'sub-6-3', role: 'champion',    market: ['UAE'], level: 'expert',    notes: 'Leads AI strategy engagements across UAE and broader GCC; authored firm\'s AI readiness framework.' },
    { id: 'tmc-19', memberId: 'tm-d-sophie-hartmann', subId: 'sub-6-2', role: 'champion',    market: ['UAE'], level: 'expert',    notes: 'Spearheads digital patient engagement work; multiple portal and app strategy projects delivered.' },
    { id: 'tmc-20', memberId: 'tm-d-sophie-hartmann', subId: 'sub-6-1', role: 'practitioner', level: 'advanced', notes: 'Strong command of predictive modelling techniques; supports data science team on complex builds.' },
    { id: 'tmc-21', memberId: 'tm-d-sophie-hartmann', subId: 'sub-5-2', role: 'practitioner', level: 'proficient' },

    // ── Omar Khalil — Principal, KSA ─────────────────────────────────────────
    { id: 'tmc-22', memberId: 'tm-d-omar-khalil',    subId: 'sub-4-2', role: 'champion',    market: ['KSA'], level: 'expert',    notes: 'Leads portfolio work for KSA public and private healthcare sector; strong Regional Health Authority and MOH network.' },
    { id: 'tmc-23', memberId: 'tm-d-omar-khalil',    subId: 'sub-3-2', role: 'champion',    market: ['KSA'], level: 'expert',    notes: 'Multiple end-to-end patient flow redesign programmes across KSA tertiary hospitals.' },
    { id: 'tmc-24', memberId: 'tm-d-omar-khalil',    subId: 'sub-4-3', role: 'practitioner', level: 'advanced', notes: 'Managed integration workstreams on two major GCC healthcare M&A transactions.' },
    { id: 'tmc-25', memberId: 'tm-d-omar-khalil',    subId: 'sub-4-1', role: 'practitioner', level: 'proficient' },
    { id: 'tmc-26', memberId: 'tm-d-omar-khalil',    subId: 'sub-3-1', role: 'practitioner', level: 'proficient' },

    // ── Aisha Qureshi — Engagement Manager, KSA ──────────────────────────────
    { id: 'tmc-27', memberId: 'tm-d-aisha-qureshi',  subId: 'sub-1-4', role: 'practitioner', level: 'advanced',  notes: 'Day-to-day delivery lead on KSA national health system projects; strong programme management skills.' },
    { id: 'tmc-28', memberId: 'tm-d-aisha-qureshi',  subId: 'sub-3-1', role: 'practitioner', level: 'proficient' },
    { id: 'tmc-29', memberId: 'tm-d-aisha-qureshi',  subId: 'sub-1-1', role: 'practitioner', level: 'proficient' },

    // ── Vikram Sethi — Engagement Manager, IND ───────────────────────────────
    { id: 'tmc-30', memberId: 'tm-d-vikram-sethi',   subId: 'sub-3-2', role: 'practitioner', level: 'advanced',  notes: 'Led patient flow redesign at two major Indian hospital chains; LEAN-certified.' },
    { id: 'tmc-31', memberId: 'tm-d-vikram-sethi',   subId: 'sub-6-1', role: 'practitioner', level: 'proficient', notes: 'Built demand-forecasting models for three India projects; comfortable in Python and SQL.' },
    { id: 'tmc-32', memberId: 'tm-d-vikram-sethi',   subId: 'sub-3-4', role: 'practitioner', level: 'proficient' },

    // ── Nadia Bouchard — Engagement Manager, UAE ─────────────────────────────
    { id: 'tmc-33', memberId: 'tm-d-nadia-bouchard', subId: 'sub-6-2', role: 'practitioner', level: 'advanced',  notes: 'Delivery lead on EHA digital health roadmap; managed vendor selection and portal design workstreams.' },
    { id: 'tmc-34', memberId: 'tm-d-nadia-bouchard', subId: 'sub-2-1', role: 'practitioner', level: 'proficient' },
    { id: 'tmc-35', memberId: 'tm-d-nadia-bouchard', subId: 'sub-6-3', role: 'practitioner', level: 'proficient', notes: 'Contributed to AI strategy assessments alongside Sophie Hartmann on two UAE engagements.' },

    // ── Rafi Al-Hashimi — Engagement Manager, KSA ────────────────────────────
    { id: 'tmc-36', memberId: 'tm-d-rafi-hashimi',   subId: 'sub-5-1', role: 'practitioner', level: 'advanced',  notes: 'Delivery lead on two revenue cycle programmes; deep knowledge of GCC insurance billing standards.' },
    { id: 'tmc-37', memberId: 'tm-d-rafi-hashimi',   subId: 'sub-4-3', role: 'practitioner', level: 'proficient' },
    { id: 'tmc-38', memberId: 'tm-d-rafi-hashimi',   subId: 'sub-5-2', role: 'practitioner', level: 'proficient', notes: 'Supported pricing strategy workstreams on National Health Insurance Authority and MoH projects.' },

    // ── Pooja Iyer — Senior Consultant, IND ──────────────────────────────────
    { id: 'tmc-39', memberId: 'tm-d-pooja-iyer',     subId: 'sub-1-2', role: 'practitioner', level: 'proficient', notes: 'Strong market sizing and entry analysis work across India and South Asia assignments.' },
    { id: 'tmc-40', memberId: 'tm-d-pooja-iyer',     subId: 'sub-5-4', role: 'practitioner', level: 'proficient', notes: 'Developed patient segmentation model for Indus Health Systems engagement.' },
    { id: 'tmc-41', memberId: 'tm-d-pooja-iyer',     subId: 'sub-6-1', role: 'practitioner', level: 'emerging' },

    // ── Hassan Mrabti — Senior Consultant, KSA ───────────────────────────────
    { id: 'tmc-42', memberId: 'tm-d-hassan-mrabti',  subId: 'sub-3-4', role: 'practitioner', level: 'proficient', notes: 'Workforce scheduling analysis on MoH Masterplan and SHC transformation; strong quantitative skills.' },
    { id: 'tmc-43', memberId: 'tm-d-hassan-mrabti',  subId: 'sub-2-3', role: 'practitioner', level: 'proficient' },
    { id: 'tmc-44', memberId: 'tm-d-hassan-mrabti',  subId: 'sub-3-3', role: 'practitioner', level: 'emerging' },

    // ── Lena Strömberg — Associate, UAE ──────────────────────────────────────
    { id: 'tmc-45', memberId: 'tm-d-lena-stromberg', subId: 'sub-6-2', role: 'practitioner', level: 'emerging',  notes: 'UX and patient journey research on EHA Digital Health project.' },
    { id: 'tmc-46', memberId: 'tm-d-lena-stromberg', subId: 'sub-7-1', role: 'practitioner', level: 'emerging' },

    // ── Ziad Moukheiber — Associate, KSA ─────────────────────────────────────
    { id: 'tmc-47', memberId: 'tm-d-ziad-moukheiber', subId: 'sub-3-1', role: 'practitioner', level: 'emerging',  notes: 'Capacity modelling support on MoH Masterplan; building proficiency in demand forecasting tools.' },
    { id: 'tmc-48', memberId: 'tm-d-ziad-moukheiber', subId: 'sub-1-4', role: 'practitioner', level: 'emerging' },

    // ── Kavya Pillai — Associate, IND ────────────────────────────────────────
    { id: 'tmc-49', memberId: 'tm-d-kavya-pillai',   subId: 'sub-5-3', role: 'practitioner', level: 'emerging',  notes: 'Market research and benchmarking on Indus service line growth project.' },
    { id: 'tmc-50', memberId: 'tm-d-kavya-pillai',   subId: 'sub-1-2', role: 'practitioner', level: 'emerging' },
  ]

  for (const t of tmCaps) {
    db.insert(teamMemberCapabilities).values({
      id: t.id,
      teamMemberId: t.memberId,
      subCapabilityId: t.subId,
      role: t.role,
      market: t.market ? JSON.stringify(t.market) : null,
      competencyLevel: t.level ?? null,
      notes: t.notes ?? '',
    }).run()
  }

  // ── Project capability tags ────────────────────────────────────────────────
  // Tag won + active pipeline projects with relevant sub-capabilities.

  console.log('Seeding project capabilities…')

  type ProjCap = { id: string; projectId: string; subId: string; isPrimary: boolean }

  const projCaps: ProjCap[] = [
    // ── Won projects ─────────────────────────────────────────────────────────
    { id: 'pc-01', projectId: 'proj-d-24', subId: 'sub-1-4', isPrimary: true  },  // MoH Masterplan → Healthcare System Design
    { id: 'pc-02', projectId: 'proj-d-24', subId: 'sub-3-1', isPrimary: false },  // + Capacity & Demand Planning
    { id: 'pc-03', projectId: 'proj-d-25', subId: 'sub-6-3', isPrimary: true  },  // EHA Digital → AI Strategy
    { id: 'pc-04', projectId: 'proj-d-25', subId: 'sub-6-2', isPrimary: false },  // + Digital Patient Engagement
    { id: 'pc-05', projectId: 'proj-d-26', subId: 'sub-3-2', isPrimary: true  },  // Indus Operational → Patient Flow Redesign
    { id: 'pc-06', projectId: 'proj-d-26', subId: 'sub-3-4', isPrimary: false },  // + Workforce Productivity
    { id: 'pc-07', projectId: 'proj-d-27', subId: 'sub-1-1', isPrimary: true  },  // SHC Transformation → Corporate Strategy
    { id: 'pc-08', projectId: 'proj-d-27', subId: 'sub-1-4', isPrimary: false },  // + Healthcare System Design
    { id: 'pc-09', projectId: 'proj-d-31', subId: 'sub-2-1', isPrimary: true  },  // QHC Clinical Excellence → Clinical Pathway
    { id: 'pc-10', projectId: 'proj-d-31', subId: 'sub-2-3', isPrimary: false },  // + Specialty Service Optimisation
    { id: 'pc-11', projectId: 'proj-d-32', subId: 'sub-4-2', isPrimary: true  },  // ABF Portfolio → Portfolio Rationalisation
    { id: 'pc-12', projectId: 'proj-d-32', subId: 'sub-4-1', isPrimary: false },  // + Commercial Due Diligence
    { id: 'pc-13', projectId: 'proj-d-33', subId: 'sub-5-1', isPrimary: true  },  // GSI Payment Reform → Revenue Cycle
    { id: 'pc-14', projectId: 'proj-d-33', subId: 'sub-5-2', isPrimary: false },  // + Pricing & Contracting
    { id: 'pc-15', projectId: 'proj-d-34', subId: 'sub-7-1', isPrimary: true  },  // EHA Accreditation → Regulatory Readiness
    { id: 'pc-16', projectId: 'proj-d-34', subId: 'sub-7-2', isPrimary: false },  // + ESG Strategy

    // ── Invited to Pitch ─────────────────────────────────────────────────────
    { id: 'pc-17', projectId: 'proj-d-21', subId: 'sub-5-1', isPrimary: true  },  // National Health Insurance Authority Payment Reform → Revenue Cycle
    { id: 'pc-18', projectId: 'proj-d-21', subId: 'sub-5-2', isPrimary: false },  // + Pricing & Contracting
    { id: 'pc-19', projectId: 'proj-d-22', subId: 'sub-1-1', isPrimary: true  },  // EHA Strategy 2030 → Corporate Strategy
    { id: 'pc-20', projectId: 'proj-d-22', subId: 'sub-1-2', isPrimary: false },  // + Market Entry Strategy
    { id: 'pc-21', projectId: 'proj-d-23', subId: 'sub-1-2', isPrimary: true  },  // Indus Market Entry → Market Entry Strategy
    { id: 'pc-22', projectId: 'proj-d-23', subId: 'sub-5-3', isPrimary: false },  // + Service Line Growth

    // ── Proposal Submitted ───────────────────────────────────────────────────
    { id: 'pc-23', projectId: 'proj-d-16', subId: 'sub-1-1', isPrimary: true  },  // SHC Vision Alignment → Corporate Strategy
    { id: 'pc-24', projectId: 'proj-d-16', subId: 'sub-1-4', isPrimary: false },  // + Healthcare System Design
    { id: 'pc-25', projectId: 'proj-d-17', subId: 'sub-1-1', isPrimary: true  },  // NRC Capability Build → Corporate Strategy
    { id: 'pc-26', projectId: 'proj-d-17', subId: 'sub-2-2', isPrimary: false },  // + Outcomes Measurement
    { id: 'pc-27', projectId: 'proj-d-18', subId: 'sub-5-3', isPrimary: true  },  // UPH Launch Strategy → Service Line Growth
    { id: 'pc-28', projectId: 'proj-d-18', subId: 'sub-5-2', isPrimary: false },  // + Pricing & Contracting
    { id: 'pc-29', projectId: 'proj-d-19', subId: 'sub-5-4', isPrimary: true  },  // PHA Preventive Health → Patient Segmentation
    { id: 'pc-30', projectId: 'proj-d-19', subId: 'sub-2-2', isPrimary: false },  // + Outcomes Measurement
    { id: 'pc-31', projectId: 'proj-d-20', subId: 'sub-6-3', isPrimary: true  },  // Indus Digital Transformation → AI Strategy
    { id: 'pc-32', projectId: 'proj-d-20', subId: 'sub-6-1', isPrimary: false },  // + Predictive Analytics

    // ── Proposal Under Development ───────────────────────────────────────────
    { id: 'pc-33', projectId: 'proj-d-09', subId: 'sub-5-1', isPrimary: true  },  // National Health Insurance Authority Benefit Design → Revenue Cycle
    { id: 'pc-34', projectId: 'proj-d-09', subId: 'sub-5-2', isPrimary: false },  // + Pricing & Contracting
    { id: 'pc-35', projectId: 'proj-d-10', subId: 'sub-1-4', isPrimary: true  },  // MoH PHC Strategy → Healthcare System Design
    { id: 'pc-36', projectId: 'proj-d-10', subId: 'sub-2-1', isPrimary: false },  // + Clinical Pathway
    { id: 'pc-37', projectId: 'proj-d-11', subId: 'sub-1-1', isPrimary: true  },  // KHC Operating Model → Corporate Strategy
    { id: 'pc-38', projectId: 'proj-d-11', subId: 'sub-3-2', isPrimary: false },  // + Patient Flow Redesign
    { id: 'pc-39', projectId: 'proj-d-12', subId: 'sub-7-1', isPrimary: true  },  // EHA Regulatory Reform → Regulatory Readiness
    { id: 'pc-40', projectId: 'proj-d-12', subId: 'sub-7-2', isPrimary: false },  // + ESG Strategy
    { id: 'pc-41', projectId: 'proj-d-13', subId: 'sub-3-1', isPrimary: true  },  // GPH Network Optimisation → Capacity & Demand Planning
    { id: 'pc-42', projectId: 'proj-d-13', subId: 'sub-3-2', isPrimary: false },  // + Patient Flow Redesign
    { id: 'pc-43', projectId: 'proj-d-14', subId: 'sub-2-1', isPrimary: true  },  // QHC Clinical Strategy → Clinical Pathway
    { id: 'pc-44', projectId: 'proj-d-14', subId: 'sub-2-2', isPrimary: false },  // + Outcomes Measurement
    { id: 'pc-45', projectId: 'proj-d-15', subId: 'sub-5-3', isPrimary: true  },  // Meridian Commercial → Service Line Growth
    { id: 'pc-46', projectId: 'proj-d-15', subId: 'sub-5-2', isPrimary: false },  // + Pricing & Contracting

    // ── Exploratory Discussions ──────────────────────────────────────────────
    { id: 'pc-47', projectId: 'proj-d-01', subId: 'sub-6-3', isPrimary: true  },  // GSI Digital Claims → AI Strategy
    { id: 'pc-48', projectId: 'proj-d-01', subId: 'sub-5-1', isPrimary: false },  // + Revenue Cycle
    { id: 'pc-49', projectId: 'proj-d-02', subId: 'sub-1-2', isPrimary: true  },  // NBT Market Assessment → Market Entry Strategy
    { id: 'pc-50', projectId: 'proj-d-03', subId: 'sub-4-2', isPrimary: true  },  // SIF Investment Strategy → Portfolio Rationalisation
    { id: 'pc-51', projectId: 'proj-d-03', subId: 'sub-4-1', isPrimary: false },  // + Commercial Due Diligence
    { id: 'pc-52', projectId: 'proj-d-04', subId: 'sub-3-2', isPrimary: true  },  // RCC Operational Excellence → Patient Flow Redesign
    { id: 'pc-53', projectId: 'proj-d-04', subId: 'sub-3-4', isPrimary: false },  // + Workforce Productivity
    { id: 'pc-54', projectId: 'proj-d-05', subId: 'sub-4-1', isPrimary: true  },  // ABF Portfolio Review → Commercial Due Diligence
    { id: 'pc-55', projectId: 'proj-d-05', subId: 'sub-4-2', isPrimary: false },  // + Portfolio Rationalisation
    { id: 'pc-56', projectId: 'proj-d-06', subId: 'sub-1-1', isPrimary: true  },  // DMC PPP Framework → Corporate Strategy
    { id: 'pc-57', projectId: 'proj-d-06', subId: 'sub-4-3', isPrimary: false },  // + M&A Integration (PPP structure)
    { id: 'pc-58', projectId: 'proj-d-07', subId: 'sub-1-1', isPrimary: true  },  // QRI R&D Strategy → Corporate Strategy
    { id: 'pc-59', projectId: 'proj-d-08', subId: 'sub-1-2', isPrimary: true  },  // Sunrise Hospitals Expansion → Market Entry
    { id: 'pc-60', projectId: 'proj-d-08', subId: 'sub-5-3', isPrimary: false },  // + Service Line Growth

    { id: 'pc-65', projectId: 'proj-d-35', subId: 'sub-5-3', isPrimary: true  },  // Sunrise Service Line Growth → Service Line Growth Plans
    { id: 'pc-66', projectId: 'proj-d-35', subId: 'sub-1-2', isPrimary: false },  // + Market Entry Strategy

    // ── Lost / Delayed ───────────────────────────────────────────────────────
    { id: 'pc-61', projectId: 'proj-d-28', subId: 'sub-1-1', isPrimary: true  },  // GPH Strategy Refresh (Lost) → Corporate Strategy
    { id: 'pc-62', projectId: 'proj-d-29', subId: 'sub-7-1', isPrimary: true  },  // Meridian Regulatory (Lost) → Regulatory Readiness
    { id: 'pc-63', projectId: 'proj-d-30', subId: 'sub-6-3', isPrimary: true  },  // QHC National Registry (Delayed) → AI Strategy
    { id: 'pc-64', projectId: 'proj-d-30', subId: 'sub-2-2', isPrimary: false },  // + Outcomes Measurement
  ]

  for (const p of projCaps) {
    db.insert(projectCapabilities).values({
      id: p.id,
      projectId: p.projectId,
      subCapabilityId: p.subId,
      isPrimary: p.isPrimary ? 1 : 0,
    }).run()
  }

  // ── Capability assets ──────────────────────────────────────────────────────

  console.log('Seeding capability assets…')

  type Asset = {
    id: string; capId: string; subId?: string
    name: string; type: string; description: string
    uploadedById?: string
  }

  const assets: Asset[] = [
    // Strategy & Transformation
    { id: 'ca-01', capId: 'cap-1',               name: 'Strategy Framework v3',              type: 'methodology',        description: 'Core methodology for corporate strategy and national health system design engagements. Covers diagnostic, design, and implementation phases.',         uploadedById: 'tm-d-arjun-mehrotra'  },
    { id: 'ca-02', capId: 'cap-1', subId: 'sub-1-2', name: 'Market Entry Assessment Template',    type: 'proposal_template',  description: 'Structured template for GCC and Indian market entry assessments. Covers market sizing, competitive landscape, regulatory environment, and go-to-market.',  uploadedById: 'tm-d-priya-nambiar'   },
    { id: 'ca-03', capId: 'cap-1',               name: 'GCC Health Sector Trends Q1 2026',        type: 'thought_leadership',  description: 'Quarterly trends report covering transformation milestones, regulatory changes, and investment flows across GCC health markets.',                         uploadedById: 'tm-d-arjun-mehrotra'  },

    // Clinical & Care Excellence
    { id: 'ca-04', capId: 'cap-2', subId: 'sub-2-1', name: 'Clinical Pathway Design Playbook',   type: 'methodology',        description: 'Step-by-step guide to designing and implementing evidence-based clinical pathways. Includes stakeholder engagement, data collection, and change management.',  uploadedById: 'tm-d-tariq-benali'    },
    { id: 'ca-05', capId: 'cap-2', subId: 'sub-2-3', name: 'Oncology Service Line Case Study — KSA', type: 'case_study',     description: 'Anonymised case study of a tertiary hospital oncology service line optimisation, achieving 22% reduction in average length of stay over 9 months.',         uploadedById: 'tm-d-tariq-benali'    },

    // Operational Effectiveness
    { id: 'ca-06', capId: 'cap-3', subId: 'sub-3-2', name: 'Patient Flow Optimisation — India Case Study', type: 'case_study', description: 'End-to-end patient flow redesign at a 600-bed Indian hospital group. Reduced ED to ward transfer time by 35% and improved bed utilisation to 87%.',       uploadedById: 'tm-d-vikram-sethi'    },
    { id: 'ca-07', capId: 'cap-3', subId: 'sub-3-1', name: 'Capacity Demand Forecasting Model',  type: 'model',              description: 'Excel/Python model for forecasting inpatient, outpatient, and surgical demand. Configurable for GCC and Indian hospital settings.',                        uploadedById: 'tm-d-tariq-benali'    },

    // Investment & Transaction Advisory
    { id: 'ca-08', capId: 'cap-4', subId: 'sub-4-1', name: 'Healthcare CDD Playbook',            type: 'methodology',        description: 'Structured approach to commercial and vendor due diligence in healthcare. Covers market analysis, financial benchmarking, and risk assessment frameworks.',  uploadedById: 'tm-d-omar-khalil'     },
    { id: 'ca-09', capId: 'cap-4', subId: 'sub-4-1', name: 'GCC Provider Benchmark Dataset 2025', type: 'benchmark_data',    description: 'Anonymised operational and financial benchmarks for GCC hospital providers. Covers bed capacity, utilisation rates, staffing ratios, and revenue per bed.',  uploadedById: 'tm-d-priya-nambiar'   },

    // AI & Digital Transformation
    { id: 'ca-10', capId: 'cap-6', subId: 'sub-6-3', name: 'AI Readiness Assessment Framework',  type: 'methodology',        description: 'Diagnostic tool for assessing an organisation\'s AI maturity across data, technology, talent, and governance dimensions. Output is a scored readiness report.', uploadedById: 'tm-d-sophie-hartmann' },
    { id: 'ca-11', capId: 'cap-6',               name: 'Digital Health Market Benchmarks 2025',   type: 'benchmark_data',     description: 'Regional benchmarks on digital health adoption: EHR penetration, telemedicine usage, AI deployment rates, and patient portal engagement across GCC and India.', uploadedById: 'tm-d-sophie-hartmann' },
    { id: 'ca-12', capId: 'cap-6', subId: 'sub-6-2', name: 'Patient Engagement Platform Selection Guide', type: 'proposal_template', description: 'Structured vendor assessment framework for digital patient engagement platforms. Covers functional requirements, integration, security, and total cost of ownership.', uploadedById: 'tm-d-nadia-bouchard'  },

    // Regulatory & Sustainability
    { id: 'ca-13', capId: 'cap-7', subId: 'sub-7-1', name: 'GCC Regulatory Tracker 2026',        type: 'benchmark_data',     description: 'Live tracker of healthcare regulatory changes across KSA, UAE, Qatar, Kuwait, Bahrain, and Oman. Updated quarterly with accreditation and licensing developments.',  uploadedById: 'tm-d-layla-rashidi'   },
    { id: 'ca-14', capId: 'cap-7', subId: 'sub-7-1', name: 'CBAHI / JCI Accreditation Readiness Toolkit', type: 'training_material', description: 'Self-assessment toolkit and preparation guide for CBAHI and JCI hospital accreditation. Includes gap analysis templates and common finding remediation guides.',  uploadedById: 'tm-d-layla-rashidi'   },
  ]

  for (const a of assets) {
    db.insert(capabilityAssets).values({
      id: a.id,
      capabilityId: a.capId,
      subCapabilityId: a.subId ?? null,
      name: a.name,
      type: a.type,
      description: a.description,
      filePath: '',
      uploadedById: a.uploadedById ?? null,
      createdAt: now(),
      updatedAt: now(),
    }).run()
  }

  console.log('\n✅  Demo database seeded successfully.')
  console.log('    Practice: Apex Health Advisory')
  console.log(`    Team:     ${team.length} members`)
  console.log(`    Markets:  ${mkts.length}`)
  console.log(`    Accounts: ${accts.length}`)
  console.log(`    Opps:     ${opps.length} pipeline / won / lost opportunities`)
  console.log(`    Caps:     ${caps.length} capability areas, ${subs.length} sub-capabilities`)
  console.log(`              ${tmCaps.length} team mappings, ${projCaps.length} project tags, ${assets.length} assets`)
  console.log('')

  sqlite.close()
}

seed()
