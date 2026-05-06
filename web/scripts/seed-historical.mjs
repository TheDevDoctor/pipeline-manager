#!/usr/bin/env node
/**
 * seed-historical.mjs
 *
 * Adds ~50 historical 2024–2025 opportunities to pipeline.db, giving the
 * application a realistic backlog of won/lost/delayed projects for win-rate analysis.
 *
 * Run from web/:
 *   node scripts/seed-historical.mjs
 *
 * Safe to re-run: checks for duplicate project names before inserting.
 */

import Database from 'better-sqlite3'
import { randomUUID } from 'crypto'

const DB_PATH = process.env.DB_PATH ?? './pipeline-demo.db'
const db = new Database(DB_PATH)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

const now = new Date().toISOString()

function uuid() { return randomUUID() }

function revenueJson(amount, year) {
  if (!amount) return '[]'
  return JSON.stringify([{ year, amountUSD: amount }])
}

// ── New markets to add to demo DB ──────────────────────────────────────────────

const NEW_MARKETS = [
  { code: 'BHR', name: 'Bahrain', flagEmoji: '🇧🇭' },
  { code: 'KWT', name: 'Kuwait',  flagEmoji: '🇰🇼' },
  { code: 'OMN', name: 'Oman',    flagEmoji: '🇴🇲' },
]

// ── New demo accounts ──────────────────────────────────────────────────────────

const NEW_ACCOUNT_DEFS = [
  { marketCode: 'KSA', name: 'GCC Health Insurance Board',    category: 'payor',     tier: 'in_pursuit' },
  { marketCode: 'KSA', name: 'National Pharmaceutical Company', category: 'pharma',   tier: 'target' },
  { marketCode: 'UAE', name: 'Abu Dhabi Investment Office',   category: 'investor',  tier: 'in_pursuit' },
  { marketCode: 'UAE', name: 'Gulf Biotech Alliance',         category: 'innovation', tier: 'watch_list' },
  { marketCode: 'QAT', name: 'Qatar Pension and Health Fund', category: 'payor',     tier: 'target' },
  { marketCode: 'BHR', name: 'Bahrain Health Authority',      category: 'regulator', tier: 'target' },
  { marketCode: 'KWT', name: 'Kuwait National Guard Health',  category: 'provider',  tier: 'watch_list' },
  { marketCode: 'OMN', name: 'Oman Health Authority',         category: 'regulator', tier: 'target' },
]

// ── Historical opportunities ────────────────────────────────────────────────────
// Each entry: name, accountName, location, stage ('Project Won'|'Project Lost'|'RfP Delayed/Cancelled'),
//             revenue, revenueYear, practiceSharePct, competitor, notes

const HISTORICAL_2024 = [
  // ─── Project Won (9) ────────────────────────────────────────────────────────
  {
    name: 'National Health Insurance Authority — Provider Payment Reform',
    accountName: 'National Health Insurance Authority',
    location: 'Saudi Arabia', stage: 'Project Won', revenue: 1800000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Pinnacle Consulting', notes: 'Redesign of DRG-based provider payment framework',
  },
  {
    name: 'Ministry of Health — Primary Care Transformation 2024',
    accountName: 'Ministry of Health',
    location: 'Saudi Arabia', stage: 'Project Won', revenue: 2500000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Direct Award', notes: 'Nationwide rollout of primary care model for national transformation',
  },
  {
    name: 'Emirates Health Authority — Digital Health Roadmap',
    accountName: 'Emirates Health Authority',
    location: 'United Arab Emirates', stage: 'Project Won', revenue: 1400000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Apex Advisory', notes: '3-year digital health strategy and implementation roadmap',
  },
  {
    name: 'Qatar Health Corporation — Clinical Quality Framework',
    accountName: 'Qatar Health Corporation',
    location: 'Qatar', stage: 'Project Won', revenue: 900000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'n/a', notes: 'Standards design for clinical quality across QHC network',
  },
  {
    name: 'Indus Health Systems — Hospital Operations Review',
    accountName: 'Indus Health Systems',
    location: 'India', stage: 'Project Won', revenue: 650000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Boutique firm', notes: 'Cost efficiency and operational benchmarking',
  },
  {
    name: 'Supreme Health Council — Health Governance Reform',
    accountName: 'Supreme Health Council',
    location: 'Saudi Arabia', stage: 'Project Won', revenue: 1200000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Direct Award', notes: 'Governance structure redesign across health entities',
  },
  {
    name: 'GCC Health Insurance Board — Benefits Package Design',
    accountName: 'GCC Health Insurance Board',
    location: 'Saudi Arabia', stage: 'Project Won', revenue: 600000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Ironclad Actuarial', notes: 'Essential benefits package definition and pricing',
  },
  {
    name: 'Emirates Health Authority — Workforce Strategy 2024',
    accountName: 'Emirates Health Authority',
    location: 'United Arab Emirates', stage: 'Project Won', revenue: 800000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'n/a', notes: 'Healthcare workforce planning and localisation strategy',
  },
  {
    name: 'Qatar Health Corporation — Strategic Plan 2024–2028',
    accountName: 'Qatar Health Corporation',
    location: 'Qatar', stage: 'Project Won', revenue: 700000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'n/a', notes: 'Five-year corporate strategy for QHC',
  },

  // ─── Project Lost (11) ───────────────────────────────────────────────────────
  {
    name: 'Ministry of Health — Pharmaceutical Cost Containment',
    accountName: 'Ministry of Health',
    location: 'Saudi Arabia', stage: 'Project Lost', revenue: 3000000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Initech Consulting', notes: 'Lost to Initech Consulting at final evaluation stage',
  },
  {
    name: 'Kingdom Health Company — Network Expansion Strategy',
    accountName: 'Kingdom Health Company',
    location: 'Saudi Arabia', stage: 'Project Lost', revenue: 1500000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'StrategyOne', notes: 'Site selection and feasibility for 3 new hospitals',
  },
  {
    name: 'Public Health Authority — NCD Prevention Strategy',
    accountName: 'Public Health Authority',
    location: 'Saudi Arabia', stage: 'Project Lost', revenue: 2200000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Globex Strategy', notes: 'National strategy for non-communicable disease prevention',
  },
  {
    name: 'Gulf Premier Hospitals — Clinical Operations Transformation',
    accountName: 'Gulf Premier Hospitals',
    location: 'United Arab Emirates', stage: 'Project Lost', revenue: 1200000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Apex Advisory', notes: '',
  },
  {
    name: 'Abu Dhabi Bio Fund — Portfolio Healthcare Strategy',
    accountName: 'Abu Dhabi Bio Fund',
    location: 'United Arab Emirates', stage: 'Project Lost', revenue: 900000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Acme Strategy', notes: 'Strategic review of healthcare investments portfolio',
  },
  {
    name: 'Qatar Health Corporation — Hospital Masterplan',
    accountName: 'Qatar Health Corporation',
    location: 'Qatar', stage: 'Project Lost', revenue: 4000000, revenueYear: 2024,
    practiceSharePct: 75, competitor: 'Globex Strategy', notes: 'National hospital infrastructure masterplan',
  },
  {
    name: 'Indus Health Systems — Inorganic Growth Strategy',
    accountName: 'Indus Health Systems',
    location: 'India', stage: 'Project Lost', revenue: 800000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Vanguard Strategy', notes: 'M&A target identification and CDD',
  },
  {
    name: 'Meridian Pharma Group — MENA Market Entry',
    accountName: 'Meridian Pharma Group',
    location: 'India', stage: 'Project Lost', revenue: 600000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Atlas Strategy', notes: 'Market entry strategy for GCC markets',
  },
  {
    name: 'Gulf Social Insurance — Provider Network Design',
    accountName: 'Gulf Social Insurance',
    location: 'Saudi Arabia', stage: 'Project Lost', revenue: 1800000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Coronet Consulting', notes: 'Network adequacy analysis and optimisation',
  },
  {
    name: 'National Research Centre — Health Innovation Framework',
    accountName: 'National Research Centre',
    location: 'Saudi Arabia', stage: 'Project Lost', revenue: 1100000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Beacon Strategy', notes: 'Strategy for translational health research',
  },
  {
    name: 'Bahrain Health Authority — Health System Review 2024',
    accountName: 'Bahrain Health Authority',
    location: 'Bahrain', stage: 'Project Lost', revenue: 750000, revenueYear: 2024,
    practiceSharePct: 100, competitor: 'Pinnacle Consulting', notes: 'Comprehensive review of Bahrain health system',
  },

  // ─── RfP Delayed/Cancelled (5) ───────────────────────────────────────────────
  {
    name: 'Ministry of Health — Hospital Masterplan Phase 2',
    accountName: 'Ministry of Health',
    location: 'Saudi Arabia', stage: 'RfP Delayed/Cancelled', revenue: 4000000, revenueYear: 2024,
    practiceSharePct: 100, competitor: '', notes: 'RfP postponed pending budget approval',
  },
  {
    name: 'Supreme Health Council — Digital Transformation Strategy',
    accountName: 'Supreme Health Council',
    location: 'Saudi Arabia', stage: 'RfP Delayed/Cancelled', revenue: 2000000, revenueYear: 2024,
    practiceSharePct: 100, competitor: '', notes: 'Scope under revision; re-tender expected 2025',
  },
  {
    name: 'Kuwait National Guard Health — Governance Review',
    accountName: 'Kuwait National Guard Health',
    location: 'Kuwait', stage: 'RfP Delayed/Cancelled', revenue: 1000000, revenueYear: 2024,
    practiceSharePct: 100, competitor: '', notes: 'Delayed due to internal restructuring',
  },
  {
    name: 'Oman Health Authority — National Health Plan 2024–2030',
    accountName: 'Oman Health Authority',
    location: 'Oman', stage: 'RfP Delayed/Cancelled', revenue: 1500000, revenueYear: 2024,
    practiceSharePct: 100, competitor: '', notes: 'Cancelled after change of ministry leadership',
  },
  {
    name: 'Qatar Research Institute — Research Commercialisation Strategy',
    accountName: 'Qatar Research Institute',
    location: 'Qatar', stage: 'RfP Delayed/Cancelled', revenue: 800000, revenueYear: 2024,
    practiceSharePct: 100, competitor: '', notes: 'Postponed pending IPO of government entity',
  },
]

const HISTORICAL_2025 = [
  // ─── Project Won (9) ────────────────────────────────────────────────────────
  {
    name: 'Ministry of Health — Maternal and Child Health Strategy',
    accountName: 'Ministry of Health',
    location: 'Saudi Arabia', stage: 'Project Won', revenue: 1900000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'Direct Award', notes: 'National MCH strategy aligned with national transformation',
  },
  {
    name: 'National Health Insurance Authority — Actuarial Review',
    accountName: 'National Health Insurance Authority',
    location: 'Saudi Arabia', stage: 'Project Won', revenue: 600000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'Ironclad Actuarial', notes: 'Claims trend analysis and premium adequacy review',
  },
  {
    name: 'Emirates Health Authority — Accreditation Framework',
    accountName: 'Emirates Health Authority',
    location: 'United Arab Emirates', stage: 'Project Won', revenue: 1100000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'n/a', notes: 'New facility accreditation standards and implementation guide',
  },
  {
    name: 'GCC Health Insurance Board — Premium Setting Review',
    accountName: 'GCC Health Insurance Board',
    location: 'Saudi Arabia', stage: 'Project Won', revenue: 500000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'n/a', notes: 'Annual premium adequacy and adjustments review',
  },
  {
    name: 'Indus Health Systems — Service Line Growth Strategy',
    accountName: 'Indus Health Systems',
    location: 'India', stage: 'Project Won', revenue: 450000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'Boutique firm', notes: 'Oncology and cardiac service line expansion strategy',
  },
  {
    name: 'Abu Dhabi Investment Office — Biotech Ecosystem Investment',
    accountName: 'Abu Dhabi Investment Office',
    location: 'United Arab Emirates', stage: 'Project Won', revenue: 750000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'Direct Award', notes: 'Investment pipeline for Abu Dhabi biotech ecosystem',
  },
  {
    name: 'Qatar Pension and Health Fund — Healthcare Benefit Design',
    accountName: 'Qatar Pension and Health Fund',
    location: 'Qatar', stage: 'Project Won', revenue: 400000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'n/a', notes: 'Optimising health benefits for fund members',
  },
  {
    name: 'Supreme Health Council — Emergency Response System Design',
    accountName: 'Supreme Health Council',
    location: 'Saudi Arabia', stage: 'Project Won', revenue: 900000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'Direct Award', notes: 'Nationwide emergency and mass casualty response framework',
  },
  {
    name: 'Meridian Pharma Group — Market Expansion Strategy',
    accountName: 'Meridian Pharma Group',
    location: 'India', stage: 'Project Won', revenue: 350000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'n/a', notes: 'GCC market expansion strategy for biosimilars portfolio',
  },

  // ─── Project Lost (11) ───────────────────────────────────────────────────────
  {
    name: 'Ministry of Health — Mental Health System Reform',
    accountName: 'Ministry of Health',
    location: 'Saudi Arabia', stage: 'Project Lost', revenue: 5000000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'Initech Consulting', notes: 'Lost to Initech Consulting; large-scale national reform project',
  },
  {
    name: 'Kingdom Health Company — Hospital Expansion Strategy',
    accountName: 'Kingdom Health Company',
    location: 'Saudi Arabia', stage: 'Project Lost', revenue: 2000000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'StrategyOne', notes: 'Greenfield hospital siting and feasibility in 3 regions',
  },
  {
    name: 'Public Health Authority — Tobacco Control Strategy',
    accountName: 'Public Health Authority',
    location: 'Saudi Arabia', stage: 'Project Lost', revenue: 1200000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'Apex Advisory', notes: '',
  },
  {
    name: 'Gulf Premier Hospitals — JCI Accreditation Support',
    accountName: 'Gulf Premier Hospitals',
    location: 'United Arab Emirates', stage: 'Project Lost', revenue: 600000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'Boutique', notes: 'Lost on price; incumbent had prior relationship',
  },
  {
    name: 'Dubai Medical City — Private Hospital Development Strategy',
    accountName: 'Dubai Medical City',
    location: 'United Arab Emirates', stage: 'Project Lost', revenue: 1800000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'Globex Strategy', notes: 'Full development strategy for flagship private hospital',
  },
  {
    name: 'Qatar Health Corporation — Private Sector Engagement Framework',
    accountName: 'Qatar Health Corporation',
    location: 'Qatar', stage: 'Project Lost', revenue: 3000000, revenueYear: 2025,
    practiceSharePct: 75, competitor: 'McK, Apex Advisory', notes: 'PPP and private sector engagement model for Qatari health system',
  },
  {
    name: 'Sunrise Hospitals — Greenfield Hospital Strategy',
    accountName: 'Sunrise Hospitals',
    location: 'India', stage: 'Project Lost', revenue: 1100000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'Vanguard Strategy', notes: 'New hospital development strategy for Tier 2 cities',
  },
  {
    name: 'National Research Centre — Biobank National Strategy',
    accountName: 'National Research Centre',
    location: 'Saudi Arabia', stage: 'Project Lost', revenue: 2500000, revenueYear: 2025,
    practiceSharePct: 80, competitor: 'Beacon Strategy', notes: 'Strategy for Saudi national biobank and genomics programme',
  },
  {
    name: 'Gulf Social Insurance — Claims Analytics Transformation',
    accountName: 'Gulf Social Insurance',
    location: 'Saudi Arabia', stage: 'Project Lost', revenue: 1400000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'Coronet Consulting', notes: 'Advanced analytics to reduce fraud and improve claims efficiency',
  },
  {
    name: 'Bahrain Health Authority — Primary Care Reform',
    accountName: 'Bahrain Health Authority',
    location: 'Bahrain', stage: 'Project Lost', revenue: 1300000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'Pinnacle Consulting', notes: '',
  },
  {
    name: 'Kuwait National Guard Health — Healthcare Masterplan',
    accountName: 'Kuwait National Guard Health',
    location: 'Kuwait', stage: 'Project Lost', revenue: 2200000, revenueYear: 2025,
    practiceSharePct: 100, competitor: 'StrategyOne', notes: '10-year infrastructure and services masterplan',
  },

  // ─── RfP Delayed/Cancelled (5) ───────────────────────────────────────────────
  {
    name: 'Ministry of Health — eHealth National Platform',
    accountName: 'Ministry of Health',
    location: 'Saudi Arabia', stage: 'RfP Delayed/Cancelled', revenue: 6000000, revenueYear: 2025,
    practiceSharePct: 100, competitor: '', notes: 'Large-scale eHealth transformation; RfP scope under review',
  },
  {
    name: 'National Health Insurance Authority — DRG Implementation',
    accountName: 'National Health Insurance Authority',
    location: 'Saudi Arabia', stage: 'RfP Delayed/Cancelled', revenue: 3000000, revenueYear: 2025,
    practiceSharePct: 100, competitor: '', notes: 'Delayed pending MoH approval of payment reform regulation',
  },
  {
    name: 'Emirates Health Authority — Health Cities Initiative',
    accountName: 'Emirates Health Authority',
    location: 'United Arab Emirates', stage: 'RfP Delayed/Cancelled', revenue: 4000000, revenueYear: 2025,
    practiceSharePct: 100, competitor: '', notes: 'Cancelled following government strategic priority shift',
  },
  {
    name: 'Oman Health Authority — Private Sector Development Strategy',
    accountName: 'Oman Health Authority',
    location: 'Oman', stage: 'RfP Delayed/Cancelled', revenue: 2000000, revenueYear: 2025,
    practiceSharePct: 100, competitor: '', notes: 'Delayed pending new national health strategy approval',
  },
  {
    name: 'Qatar Research Institute — Clinical Research Framework',
    accountName: 'Qatar Research Institute',
    location: 'Qatar', stage: 'RfP Delayed/Cancelled', revenue: 600000, revenueYear: 2025,
    practiceSharePct: 100, competitor: '', notes: '',
  },
]

// ── Main ───────────────────────────────────────────────────────────────────────

function run() {
  console.log(`\n🎭  Demo historical seed → ${DB_PATH}\n`)

  const runInTransaction = db.transaction(() => {
    let marketsCreated = 0
    let accountsCreated = 0
    let projectsInserted = 0
    let deliveryCreated = 0
    let skipped = 0

    // ── 1. Add missing markets ─────────────────────────────────────────────────
    const existingMarketCodes = new Set(
      db.prepare('SELECT code FROM markets').all().map(r => r.code)
    )
    for (const m of NEW_MARKETS) {
      if (!existingMarketCodes.has(m.code)) {
        db.prepare(`
          INSERT INTO markets (id, code, name, flag_emoji, strategy_trends, consulting_implications, updated_at)
          VALUES (?, ?, ?, ?, '[]', '[]', ?)
        `).run(uuid(), m.code, m.name, m.flagEmoji, now)
        existingMarketCodes.add(m.code)
        marketsCreated++
        console.log(`  ✅ Market created: ${m.name} (${m.code})`)
      }
    }

    // ── 2. Market code → id ────────────────────────────────────────────────────
    const marketCodeToId = {}
    for (const row of db.prepare('SELECT id, code FROM markets').all()) {
      marketCodeToId[row.code] = row.id
    }

    // Market name → code lookup
    const MARKET_NAME_TO_CODE = {
      'Saudi Arabia':         'KSA',
      'United Arab Emirates': 'UAE',
      'Qatar':                'QAT',
      'Kuwait':               'KWT',
      'Bahrain':              'BHR',
      'Oman':                 'OMN',
      'India':                'IND',
    }

    // ── 3. Existing accounts ───────────────────────────────────────────────────
    const accountsByName = {}
    for (const row of db.prepare('SELECT id, name FROM accounts').all()) {
      accountsByName[row.name.toLowerCase().trim()] = row
    }

    // ── 4. Create new demo accounts ────────────────────────────────────────────
    for (const def of NEW_ACCOUNT_DEFS) {
      const normName = def.name.toLowerCase().trim()
      if (accountsByName[normName]) continue

      const marketId = marketCodeToId[def.marketCode]
      if (!marketId) {
        console.warn(`  ⚠️  No market for ${def.marketCode} (${def.name})`)
        continue
      }
      const id = uuid()
      db.prepare(`
        INSERT INTO accounts (id, market_id, name, category, tier, overview, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, '', ?, ?)
      `).run(id, marketId, def.name, def.category, def.tier, now, now)
      accountsByName[normName] = { id, name: def.name }
      accountsCreated++
      console.log(`  ✅ Account created: ${def.name}`)
    }

    // ── 5. Existing project names ──────────────────────────────────────────────
    const existingProjectNames = new Set(
      db.prepare('SELECT name FROM projects').all().map(r => r.name.toLowerCase().trim())
    )

    // ── 6. Insert statements ───────────────────────────────────────────────────
    const insertProject = db.prepare(`
      INSERT INTO projects (
        id, name, client, location, stage, archived,
        estimated_probability_pct, probability_category, practice_revenue_share_pct,
        revenue_fixed, revenue_variable_schedule, revenue_variable_success_metric,
        likely_competitor, assigned_bd_resource, notes, account_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, '[]', '', ?, '', ?, ?, ?, ?)
    `)

    const insertDelivery = db.prepare(`
      INSERT INTO project_delivery (
        id, project_id, delivery_status, rag_status,
        revenue_invoiced_to_date_usd, created_at, updated_at
      ) VALUES (?, ?, 'Completed', 'Green', 0, ?, ?)
    `)

    // ── 7. Insert all historical entries ──────────────────────────────────────
    const allEntries = [...HISTORICAL_2024, ...HISTORICAL_2025]

    for (const entry of allEntries) {
      const normName = entry.name.toLowerCase().trim()
      if (existingProjectNames.has(normName)) {
        skipped++
        continue
      }

      const account = accountsByName[entry.accountName.toLowerCase().trim()]
      const accountId = account?.id ?? null

      if (!accountId) {
        console.warn(`  ⚠️  No account found: "${entry.accountName}" (${entry.name})`)
      }

      const prob = entry.stage === 'Project Won' ? 100 : 0
      const category = entry.stage === 'Project Won' ? 'Confirmed Revenue' : 'Low Probability'

      const projectId = uuid()
      insertProject.run(
        projectId,
        entry.name,
        entry.accountName,             // use account name as client display
        entry.location,
        entry.stage,
        /* archived = 1 */ // all historical are archived
        prob,
        category,
        entry.practiceSharePct ?? 100,
        revenueJson(entry.revenue, entry.revenueYear),
        entry.competitor ?? '',
        entry.notes ?? '',
        accountId,
        now,
        now
      )

      existingProjectNames.add(normName)
      projectsInserted++

      if (entry.stage === 'Project Won') {
        insertDelivery.run(uuid(), projectId, now, now)
        deliveryCreated++
      }
    }

    return { marketsCreated, accountsCreated, projectsInserted, deliveryCreated, skipped }
  })

  const stats = runInTransaction()

  console.log('\n── Seed complete ─────────────────────────────────────────────')
  console.log(`  Markets created:   ${stats.marketsCreated}`)
  console.log(`  Accounts created:  ${stats.accountsCreated}`)
  console.log(`  Projects inserted: ${stats.projectsInserted}`)
  console.log(`  Delivery records:  ${stats.deliveryCreated}`)
  console.log(`  Skipped (dup):     ${stats.skipped}`)
  console.log('─────────────────────────────────────────────────────────────\n')

  const stageCounts = db.prepare(`
    SELECT stage, COUNT(*) as total, SUM(archived) as archived
    FROM projects GROUP BY stage ORDER BY stage
  `).all()
  console.log('Project counts by stage (all):')
  console.table(stageCounts)
}

run()
db.close()
