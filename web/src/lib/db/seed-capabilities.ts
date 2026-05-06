/**
 * seed-capabilities.ts
 *
 * Seeds the capability areas and sub-capabilities into the database.
 *
 * ⚠️  DESTRUCTIVE: This script deletes ALL existing capability records before
 * re-inserting. Cascade deletes will remove sub_capabilities and capability_assets.
 * project_capabilities and team_member_capabilities are also cascade-deleted.
 *
 * Usage:
 *   npm run db:seed-capabilities
 */

import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { capabilities, subCapabilities } from './schema'
import { sql } from 'drizzle-orm'
import path from 'path'

const dbPath = path.join(process.cwd(), process.env.DB_PATH ?? 'pipeline.db')
console.log(`\nSeeding capabilities → ${dbPath}\n`)

const sqlite = new Database(dbPath)
sqlite.pragma('journal_mode = WAL')
const db = drizzle(sqlite)

function now(): string {
  return new Date().toISOString()
}

// Bootstrap tables if they don't exist yet (safe for fresh DBs that haven't
// had migrations run). Defaults use 'healthcare' — never 'both'.
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS capabilities (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    maturity TEXT NOT NULL,
    icon_name TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    orientation TEXT NOT NULL DEFAULT 'vertical',
    domain_applicability TEXT NOT NULL DEFAULT 'healthcare',
    lead_id TEXT REFERENCES team_members(id),
    created_at TEXT,
    updated_at TEXT
  );

  CREATE TABLE IF NOT EXISTS sub_capabilities (
    id TEXT PRIMARY KEY,
    capability_id TEXT NOT NULL REFERENCES capabilities(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    domain TEXT NOT NULL DEFAULT 'healthcare',
    maturity TEXT NOT NULL DEFAULT 'core',
    created_at TEXT,
    updated_at TEXT
  );
`)

// Ensure new columns exist on pre-migration databases (ALTER TABLE is idempotent via try/catch).
// Note: domain_focus is intentionally NOT listed here — it is dropped in migration 0003.
for (const stmt of [
  `ALTER TABLE capabilities ADD COLUMN orientation TEXT NOT NULL DEFAULT 'vertical'`,
  `ALTER TABLE capabilities ADD COLUMN domain_applicability TEXT NOT NULL DEFAULT 'healthcare'`,
  `ALTER TABLE sub_capabilities ADD COLUMN domain TEXT NOT NULL DEFAULT 'healthcare'`,
  `ALTER TABLE sub_capabilities ADD COLUMN maturity TEXT NOT NULL DEFAULT 'core'`,
]) {
  try { sqlite.exec(stmt) } catch { /* column already exists */ }
}

// ── DESTRUCTIVE: delete all existing capabilities ──────────────────────────
// Cascade: sub_capabilities, project_capabilities, team_member_capabilities,
// capability_assets are all deleted via ON DELETE CASCADE foreign keys.
console.warn('⚠️  Deleting all existing capabilities (cascade).')
sqlite.exec(`DELETE FROM capabilities`)

// ── Capability areas ─────────────────────────────────────────────────────────
// All 19 capabilities. Split caps use -hc / -ls suffix on id and slug.
// sortOrder is per-domain (the index page shows two sections: HC then LS).
//
// orientation: 'vertical' = functional practice area | 'horizontal' = cross-cutting
// domainApplicability: 'healthcare' | 'life_sciences'  (never 'both')

const CAPABILITIES = [
  // ── Healthcare capabilities ───────────────────────────────────────────────
  {
    id: 'cap-1-hc',
    name: 'Strategy & Transformation',
    slug: 'strategy-transformation-hc',
    description: 'Healthcare corporate strategy, market entry, and national health system design. We help clients navigate complex transformation agendas and define long-term strategic direction in healthcare.',
    maturity: 'core',
    iconName: 'Compass',
    sortOrder: 0,
    orientation: 'vertical',
    domainApplicability: 'healthcare',
  },
  {
    id: 'cap-2-hc',
    name: 'Clinical & Care Excellence',
    slug: 'clinical-care-excellence-hc',
    description: 'Clinical pathway design, outcomes measurement, and specialty service optimisation. We help providers and payers improve the quality and efficiency of care delivery.',
    maturity: 'core',
    iconName: 'Heartbeat',
    sortOrder: 1,
    orientation: 'vertical',
    domainApplicability: 'healthcare',
  },
  {
    id: 'cap-3-hc',
    name: 'Operational Effectiveness',
    slug: 'operational-effectiveness-hc',
    description: 'Capacity planning, patient flow redesign, supply chain, and workforce productivity. We drive measurable operational improvements across healthcare organisations.',
    maturity: 'core',
    iconName: 'GearSix',
    sortOrder: 2,
    orientation: 'vertical',
    domainApplicability: 'healthcare',
  },
  {
    id: 'cap-4-hc',
    name: 'Investment & Transaction Advisory',
    slug: 'investment-transaction-hc',
    description: 'Commercial due diligence, portfolio rationalisation, and M&A integration support for healthcare assets. We help investors and operators make better decisions across the deal lifecycle.',
    maturity: 'core',
    iconName: 'Briefcase',
    sortOrder: 3,
    orientation: 'horizontal',
    domainApplicability: 'healthcare',
  },
  {
    id: 'cap-5-hc',
    name: 'Commercial & Growth',
    slug: 'commercial-growth-hc',
    description: 'Revenue cycle optimisation, pricing strategy, service line growth, and patient segmentation. We unlock commercial performance for healthcare providers and payers.',
    maturity: 'core',
    iconName: 'CurrencyCircleDollar',
    sortOrder: 4,
    orientation: 'vertical',
    domainApplicability: 'healthcare',
  },
  {
    id: 'cap-6-hc',
    name: 'AI & Digital Transformation',
    slug: 'ai-digital-transformation-hc',
    description: 'Predictive analytics, digital patient engagement, and AI strategy for healthcare. We help clients define and execute their digital and AI transformation roadmaps.',
    maturity: 'incubating',
    iconName: 'Brain',
    sortOrder: 5,
    orientation: 'horizontal',
    domainApplicability: 'healthcare',
  },
  {
    id: 'cap-7-hc',
    name: 'Regulatory & Sustainability',
    slug: 'regulatory-sustainability-hc',
    description: 'Regulatory readiness and ESG strategy for healthcare organisations. We support clients in navigating compliance requirements and embedding sustainability into operations.',
    maturity: 'incubating',
    iconName: 'Leaf',
    sortOrder: 6,
    orientation: 'horizontal',
    domainApplicability: 'healthcare',
  },
  {
    id: 'cap-10-hc',
    name: 'Performance Transformation',
    slug: 'performance-transformation-hc',
    description: 'Operational turnaround, cost transformation, and revenue growth programmes for healthcare organisations.',
    maturity: 'core',
    iconName: 'TrendUp',
    sortOrder: 7,
    orientation: 'horizontal',
    domainApplicability: 'healthcare',
  },
  {
    id: 'cap-11-hc',
    name: 'Org Effectiveness & Change Management',
    slug: 'org-effectiveness-hc',
    description: 'Organisational design, change readiness, and talent development for healthcare transformation programmes.',
    maturity: 'incubating',
    iconName: 'UsersThree',
    sortOrder: 8,
    orientation: 'horizontal',
    domainApplicability: 'healthcare',
  },
  // ── Life Sciences capabilities ────────────────────────────────────────────
  {
    id: 'cap-1-ls',
    name: 'Strategy & Transformation',
    slug: 'strategy-transformation-ls',
    description: 'Life sciences corporate strategy, market entry, and pipeline positioning. We help clients navigate complex transformation agendas and define long-term strategic direction in life sciences.',
    maturity: 'core',
    iconName: 'Compass',
    sortOrder: 0,
    orientation: 'vertical',
    domainApplicability: 'life_sciences',
  },
  {
    id: 'cap-3-ls',
    name: 'Operational Effectiveness',
    slug: 'operational-effectiveness-ls',
    description: 'Supply chain, manufacturing footprint, procurement, and workforce productivity for life sciences organisations.',
    maturity: 'core',
    iconName: 'GearSix',
    sortOrder: 1,
    orientation: 'vertical',
    domainApplicability: 'life_sciences',
  },
  {
    id: 'cap-4-ls',
    name: 'Investment & Transaction Advisory',
    slug: 'investment-transaction-ls',
    description: 'Commercial due diligence, portfolio rationalisation, and M&A integration support for life sciences assets. We help investors and operators make better decisions across the deal lifecycle.',
    maturity: 'core',
    iconName: 'Briefcase',
    sortOrder: 2,
    orientation: 'horizontal',
    domainApplicability: 'life_sciences',
  },
  {
    id: 'cap-5-ls',
    name: 'Commercial & Growth',
    slug: 'commercial-growth-ls',
    description: 'Go-to-market strategy, portfolio & business development, and channel management for life sciences companies in GCC and broader MENA markets.',
    maturity: 'core',
    iconName: 'CurrencyCircleDollar',
    sortOrder: 3,
    orientation: 'vertical',
    domainApplicability: 'life_sciences',
  },
  {
    id: 'cap-6-ls',
    name: 'AI & Digital Transformation',
    slug: 'ai-digital-transformation-ls',
    description: 'Predictive analytics and AI strategy for life sciences. We help clients harness data and AI to accelerate R&D and commercial operations.',
    maturity: 'incubating',
    iconName: 'Brain',
    sortOrder: 4,
    orientation: 'horizontal',
    domainApplicability: 'life_sciences',
  },
  {
    id: 'cap-7-ls',
    name: 'Regulatory & Sustainability',
    slug: 'regulatory-sustainability-ls',
    description: 'Regulatory readiness and ESG strategy for life sciences organisations, covering GCC licensing and international compliance frameworks.',
    maturity: 'incubating',
    iconName: 'Leaf',
    sortOrder: 5,
    orientation: 'horizontal',
    domainApplicability: 'life_sciences',
  },
  {
    id: 'cap-8-ls',
    name: 'R&D',
    slug: 'r-and-d-ls',
    description: 'Innovation cycles, customer connectivity, project prioritisation, and progress tracking for life sciences R&D organisations.',
    maturity: 'core',
    iconName: 'Flask',
    sortOrder: 6,
    orientation: 'vertical',
    domainApplicability: 'life_sciences',
  },
  {
    id: 'cap-9-ls',
    name: 'Corporate Functions',
    slug: 'corporate-functions-ls',
    description: 'Core/non-core assessment, corporate set-up, and structural & process complexity for life sciences organisations.',
    maturity: 'core',
    iconName: 'Buildings',
    sortOrder: 7,
    orientation: 'vertical',
    domainApplicability: 'life_sciences',
  },
  {
    id: 'cap-10-ls',
    name: 'Performance Transformation',
    slug: 'performance-transformation-ls',
    description: 'Operational turnaround, cost transformation, and revenue growth programmes for life sciences organisations.',
    maturity: 'core',
    iconName: 'TrendUp',
    sortOrder: 8,
    orientation: 'horizontal',
    domainApplicability: 'life_sciences',
  },
  {
    id: 'cap-11-ls',
    name: 'Org Effectiveness & Change Management',
    slug: 'org-effectiveness-ls',
    description: 'Organisational design, change readiness, and talent development for life sciences transformation programmes.',
    maturity: 'incubating',
    iconName: 'UsersThree',
    sortOrder: 9,
    orientation: 'horizontal',
    domainApplicability: 'life_sciences',
  },
] as const

// ── Sub-capabilities ──────────────────────────────────────────────────────────
// 61 sub-capabilities across 19 capability areas.
// domain: 'healthcare' | 'life_sciences'  (never 'both')
// Slugs use -hc / -ls suffix for uniqueness and consistency.

const SUB_CAPABILITIES = [
  // ── Strategy & Transformation — HC (cap-1-hc) ─────────────────────────────
  { id: 'sub-1-1-hc', capId: 'cap-1-hc', maturity: 'core',       sortOrder: 0, domain: 'healthcare',    name: 'Corporate Strategy Refresh',                  slug: 'corporate-strategy-refresh-hc',       description: 'Defining or refreshing corporate strategy, including vision, strategic priorities, and performance targets.' },
  { id: 'sub-1-2-hc', capId: 'cap-1-hc', maturity: 'core',       sortOrder: 1, domain: 'healthcare',    name: 'Market Entry Strategy',                        slug: 'market-entry-strategy-hc',            description: 'Evaluating and structuring entry into new geographies or service segments, including market sizing and go-to-market planning.' },
  { id: 'sub-1-3-hc', capId: 'cap-1-hc', maturity: 'core',       sortOrder: 2, domain: 'healthcare',    name: 'Executive Rapid Response',                     slug: 'executive-rapid-response-hc',         description: 'Short-cycle CEO/Board advisory on urgent strategic or operational challenges, typically 4–8 weeks.' },
  { id: 'sub-1-4-hc', capId: 'cap-1-hc', maturity: 'core',       sortOrder: 3, domain: 'healthcare',    name: 'Healthcare System Design & National Strategy', slug: 'healthcare-system-design-hc',         description: 'Designing or reforming national health systems, including vision-setting, financing models, and implementation roadmaps for ministries.' },

  // ── Strategy & Transformation — LS (cap-1-ls) ─────────────────────────────
  { id: 'sub-1-1-ls', capId: 'cap-1-ls', maturity: 'core',       sortOrder: 0, domain: 'life_sciences', name: 'Corporate Strategy Refresh',                  slug: 'corporate-strategy-refresh-ls',       description: 'Defining or refreshing corporate strategy, including vision, strategic priorities, and performance targets.' },
  { id: 'sub-1-2-ls', capId: 'cap-1-ls', maturity: 'core',       sortOrder: 1, domain: 'life_sciences', name: 'Market Entry Strategy',                        slug: 'market-entry-strategy-ls',            description: 'Evaluating and structuring entry into new geographies or service segments, including market sizing and go-to-market planning.' },
  { id: 'sub-1-3-ls', capId: 'cap-1-ls', maturity: 'core',       sortOrder: 2, domain: 'life_sciences', name: 'Executive Rapid Response',                     slug: 'executive-rapid-response-ls',         description: 'Short-cycle CEO/Board advisory on urgent strategic or operational challenges, typically 4–8 weeks.' },

  // ── Clinical & Care Excellence — HC only (cap-2-hc) ──────────────────────
  { id: 'sub-2-1-hc', capId: 'cap-2-hc', maturity: 'core',       sortOrder: 0, domain: 'healthcare',    name: 'Clinical Pathway Standardisation',             slug: 'clinical-pathway-standardisation-hc', description: 'Designing evidence-based clinical pathways to reduce variation, improve outcomes, and lower cost-per-episode across specialties.' },
  { id: 'sub-2-2-hc', capId: 'cap-2-hc', maturity: 'core',       sortOrder: 1, domain: 'healthcare',    name: 'Outcomes Measurement Framework',               slug: 'outcomes-measurement-framework-hc',   description: 'Building the data infrastructure and governance needed to track, report, and act on clinical outcomes at scale.' },
  { id: 'sub-2-3-hc', capId: 'cap-2-hc', maturity: 'core',       sortOrder: 2, domain: 'healthcare',    name: 'Specialty Service Optimisation',               slug: 'specialty-service-optimisation-hc',   description: 'Improving performance of specific clinical specialties through demand management and capacity redesign.' },

  // ── Operational Effectiveness — HC (cap-3-hc) ─────────────────────────────
  { id: 'sub-3-1-hc', capId: 'cap-3-hc', maturity: 'core',       sortOrder: 0, domain: 'healthcare',    name: 'Capacity & Demand Planning',                   slug: 'capacity-demand-planning-hc',         description: 'Modelling patient demand and matching it to physical and workforce capacity to reduce waiting times and improve asset utilisation.' },
  { id: 'sub-3-2-hc', capId: 'cap-3-hc', maturity: 'core',       sortOrder: 1, domain: 'healthcare',    name: 'Patient Flow Redesign',                        slug: 'patient-flow-redesign-hc',            description: 'Redesigning end-to-end patient journeys across emergency, elective, and outpatient settings to reduce length of stay and improve throughput.' },
  { id: 'sub-3-3-hc', capId: 'cap-3-hc', maturity: 'core',       sortOrder: 2, domain: 'healthcare',    name: 'Supply Chain Optimisation',                    slug: 'supply-chain-optimisation-hc',        description: 'Streamlining procurement, inventory management, and logistics for pharmaceuticals, consumables, and medical devices.' },
  { id: 'sub-3-4-hc', capId: 'cap-3-hc', maturity: 'core',       sortOrder: 3, domain: 'healthcare',    name: 'Workforce Productivity Programs',              slug: 'workforce-productivity-programs-hc',  description: 'Improving clinical and non-clinical workforce productivity through scheduling optimisation, task redesign, and performance management.' },

  // ── Operational Effectiveness — LS (cap-3-ls) ─────────────────────────────
  { id: 'sub-3-1-ls', capId: 'cap-3-ls', maturity: 'core',       sortOrder: 0, domain: 'life_sciences', name: 'Capacity & Demand Planning',                   slug: 'capacity-demand-planning-ls',         description: 'Modelling demand and matching it to manufacturing and operational capacity to reduce lead times and improve asset utilisation.' },
  { id: 'sub-3-3-ls', capId: 'cap-3-ls', maturity: 'core',       sortOrder: 1, domain: 'life_sciences', name: 'Supply Chain Optimisation',                    slug: 'supply-chain-optimisation-ls',        description: 'Streamlining procurement, inventory management, and logistics for raw materials, contract manufacturing, and finished goods.' },
  { id: 'sub-3-4-ls', capId: 'cap-3-ls', maturity: 'core',       sortOrder: 2, domain: 'life_sciences', name: 'Workforce Productivity Programs',              slug: 'workforce-productivity-programs-ls',  description: 'Improving workforce productivity in manufacturing and commercial operations through scheduling optimisation and performance management.' },
  { id: 'sub-3-5-ls', capId: 'cap-3-ls', maturity: 'core',       sortOrder: 3, domain: 'life_sciences', name: 'Manufacturing Sites & Footprint',              slug: 'manufacturing-sites-footprint-ls',    description: 'Optimising manufacturing site networks, footprint rationalisation, and capacity planning for life sciences organisations.' },
  { id: 'sub-3-6-ls', capId: 'cap-3-ls', maturity: 'core',       sortOrder: 4, domain: 'life_sciences', name: 'Procurement',                                  slug: 'procurement-ls',                      description: 'Strategic procurement and supplier management for life sciences organisations, covering raw materials, contract manufacturing, and indirect spend.' },

  // ── Investment & Transaction Advisory — HC (cap-4-hc) ─────────────────────
  { id: 'sub-4-1-hc', capId: 'cap-4-hc', maturity: 'core',       sortOrder: 0, domain: 'healthcare',    name: 'Commercial / Vendor Due Diligence',            slug: 'commercial-due-diligence-hc',         description: 'Independent assessment of market position, growth potential, and commercial risks for healthcare assets, prepared for investors or sellers.' },
  { id: 'sub-4-2-hc', capId: 'cap-4-hc', maturity: 'core',       sortOrder: 1, domain: 'healthcare',    name: 'Portfolio Rationalisation',                    slug: 'portfolio-rationalisation-hc',        description: 'Evaluating and restructuring healthcare asset portfolios to improve returns, reduce complexity, or prepare for exit.' },
  { id: 'sub-4-3-hc', capId: 'cap-4-hc', maturity: 'core',       sortOrder: 2, domain: 'healthcare',    name: 'M&A Integration Planning',                     slug: 'ma-integration-planning-hc',          description: 'Designing and executing post-merger integration programmes, from synergy identification through to operational go-live.' },

  // ── Investment & Transaction Advisory — LS (cap-4-ls) ─────────────────────
  { id: 'sub-4-1-ls', capId: 'cap-4-ls', maturity: 'core',       sortOrder: 0, domain: 'life_sciences', name: 'Commercial / Vendor Due Diligence',            slug: 'commercial-due-diligence-ls',         description: 'Independent assessment of market position, growth potential, and commercial risks for life sciences assets, prepared for investors or sellers.' },
  { id: 'sub-4-2-ls', capId: 'cap-4-ls', maturity: 'core',       sortOrder: 1, domain: 'life_sciences', name: 'Portfolio Rationalisation',                    slug: 'portfolio-rationalisation-ls',        description: 'Evaluating and restructuring life sciences asset portfolios to improve returns, reduce complexity, or prepare for exit.' },
  { id: 'sub-4-3-ls', capId: 'cap-4-ls', maturity: 'core',       sortOrder: 2, domain: 'life_sciences', name: 'M&A Integration Planning',                     slug: 'ma-integration-planning-ls',          description: 'Designing and executing post-merger integration programmes for life sciences companies, from synergy identification through to operational go-live.' },

  // ── Commercial & Growth — HC (cap-5-hc) ───────────────────────────────────
  { id: 'sub-5-1-hc', capId: 'cap-5-hc', maturity: 'core',       sortOrder: 0, domain: 'healthcare',    name: 'Revenue Cycle Optimisation',                   slug: 'revenue-cycle-optimisation-hc',       description: 'Improving claims submission, coding accuracy, denial management, and collections to maximise net revenue for providers.' },
  { id: 'sub-5-2-hc', capId: 'cap-5-hc', maturity: 'core',       sortOrder: 1, domain: 'healthcare',    name: 'Pricing & Contracting Strategy',               slug: 'pricing-contracting-strategy-hc',     description: 'Designing pricing frameworks and payer contracting strategies that optimise revenue while supporting access and quality goals.' },
  { id: 'sub-5-3-hc', capId: 'cap-5-hc', maturity: 'core',       sortOrder: 2, domain: 'healthcare',    name: 'Service Line Growth Plans',                    slug: 'service-line-growth-plans-hc',        description: 'Building growth strategies for specific clinical or operational service lines, including demand generation, capacity, and partnership models.' },
  { id: 'sub-5-4-hc', capId: 'cap-5-hc', maturity: 'core',       sortOrder: 3, domain: 'healthcare',    name: 'Patient Segmentation Strategy',                slug: 'patient-segmentation-strategy-hc',    description: 'Segmenting patient populations by value, need, and behaviour to improve targeting, retention, and care programme design.' },

  // ── Commercial & Growth — LS (cap-5-ls) ───────────────────────────────────
  { id: 'sub-5-2-ls', capId: 'cap-5-ls', maturity: 'core',       sortOrder: 0, domain: 'life_sciences', name: 'Pricing & Contracting Strategy',               slug: 'pricing-contracting-strategy-ls',     description: 'Designing pricing frameworks and market access strategies that optimise revenue while supporting product uptake in GCC and MENA markets.' },
  { id: 'sub-5-5-ls', capId: 'cap-5-ls', maturity: 'incubating', sortOrder: 1, domain: 'life_sciences', name: 'Go-to-Market Strategy',                        slug: 'go-to-market-strategy-ls',            description: 'Defining and executing go-to-market strategies for life sciences products, including launch planning, channel selection, and market access.' },
  { id: 'sub-5-6-ls', capId: 'cap-5-ls', maturity: 'incubating', sortOrder: 2, domain: 'life_sciences', name: 'Portfolio & Business Development',             slug: 'portfolio-business-development-ls',   description: 'Evaluating portfolio strategies, in-licensing opportunities, and business development priorities for life sciences companies.' },
  { id: 'sub-5-7-ls', capId: 'cap-5-ls', maturity: 'incubating', sortOrder: 3, domain: 'life_sciences', name: 'Channel Management',                           slug: 'channel-management-ls',               description: 'Designing and optimising distribution and channel strategies for life sciences products across GCC and broader MENA markets.' },

  // ── AI & Digital Transformation — HC (cap-6-hc) ───────────────────────────
  { id: 'sub-6-1-hc', capId: 'cap-6-hc', maturity: 'incubating', sortOrder: 0, domain: 'healthcare',    name: 'Predictive Analytics Models',                  slug: 'predictive-analytics-models-hc',      description: 'Developing and deploying predictive models for readmission, demand forecasting, deterioration detection, and other clinical and operational use cases.' },
  { id: 'sub-6-2-hc', capId: 'cap-6-hc', maturity: 'incubating', sortOrder: 1, domain: 'healthcare',    name: 'Digital Patient Engagement',                   slug: 'digital-patient-engagement-hc',       description: 'Designing digital channels and tools — portals, apps, messaging — that improve patient activation, adherence, and experience.' },
  { id: 'sub-6-3-hc', capId: 'cap-6-hc', maturity: 'incubating', sortOrder: 2, domain: 'healthcare',    name: 'AI Strategy / Use Case Analysis',              slug: 'ai-strategy-use-case-hc',             description: "Defining an organisation's AI strategy, prioritising use cases, and building the governance and data foundations required for deployment." },

  // ── AI & Digital Transformation — LS (cap-6-ls) ───────────────────────────
  { id: 'sub-6-1-ls', capId: 'cap-6-ls', maturity: 'incubating', sortOrder: 0, domain: 'life_sciences', name: 'Predictive Analytics Models',                  slug: 'predictive-analytics-models-ls',      description: 'Developing and deploying predictive models for R&D pipeline forecasting, commercial demand, and supply chain optimisation.' },
  { id: 'sub-6-3-ls', capId: 'cap-6-ls', maturity: 'incubating', sortOrder: 1, domain: 'life_sciences', name: 'AI Strategy / Use Case Analysis',              slug: 'ai-strategy-use-case-ls',             description: "Defining a life sciences organisation's AI strategy, prioritising use cases across R&D and commercial, and building governance foundations." },

  // ── Regulatory & Sustainability — HC (cap-7-hc) ───────────────────────────
  { id: 'sub-7-1-hc', capId: 'cap-7-hc', maturity: 'incubating', sortOrder: 0, domain: 'healthcare',    name: 'Regulatory Readiness',                         slug: 'regulatory-readiness-hc',             description: 'Preparing healthcare organisations for accreditation, licensing, and regulatory submissions in GCC and Indian markets.' },
  { id: 'sub-7-2-hc', capId: 'cap-7-hc', maturity: 'incubating', sortOrder: 1, domain: 'healthcare',    name: 'Sustainability / ESG Strategy',                slug: 'sustainability-esg-strategy-hc',      description: 'Embedding environmental, social, and governance priorities into healthcare strategy, operations, and reporting frameworks.' },

  // ── Regulatory & Sustainability — LS (cap-7-ls) ───────────────────────────
  { id: 'sub-7-1-ls', capId: 'cap-7-ls', maturity: 'incubating', sortOrder: 0, domain: 'life_sciences', name: 'Regulatory Readiness',                         slug: 'regulatory-readiness-ls',             description: 'Preparing life sciences organisations for regulatory submissions, GCC licensing, and international compliance frameworks.' },
  { id: 'sub-7-2-ls', capId: 'cap-7-ls', maturity: 'incubating', sortOrder: 1, domain: 'life_sciences', name: 'Sustainability / ESG Strategy',                slug: 'sustainability-esg-strategy-ls',      description: 'Embedding environmental, social, and governance priorities into life sciences strategy, operations, and reporting frameworks.' },

  // ── R&D — LS only (cap-8-ls) ──────────────────────────────────────────────
  { id: 'sub-8-1-ls', capId: 'cap-8-ls', maturity: 'core',       sortOrder: 0, domain: 'life_sciences', name: 'Innovation Cycles',                            slug: 'innovation-cycles-ls',                description: 'Optimising R&D innovation cycles, from discovery through development, to accelerate time-to-market for life sciences products.' },
  { id: 'sub-8-2-ls', capId: 'cap-8-ls', maturity: 'core',       sortOrder: 1, domain: 'life_sciences', name: 'Customer Connectivity',                        slug: 'customer-connectivity-ls',            description: 'Strengthening the linkage between R&D priorities and customer/patient needs, including advisory boards and external innovation partnerships.' },
  { id: 'sub-8-3-ls', capId: 'cap-8-ls', maturity: 'core',       sortOrder: 2, domain: 'life_sciences', name: 'Project Prioritisation',                       slug: 'rd-project-prioritisation-ls',        description: 'Developing frameworks and processes to prioritise R&D pipeline projects based on strategic, commercial, and technical criteria.' },
  { id: 'sub-8-4-ls', capId: 'cap-8-ls', maturity: 'core',       sortOrder: 3, domain: 'life_sciences', name: 'Progress Tracking',                            slug: 'rd-progress-tracking-ls',             description: 'Building governance and KPI frameworks to track R&D pipeline progress, milestone achievement, and resource utilisation.' },

  // ── Corporate Functions — LS only (cap-9-ls) ──────────────────────────────
  { id: 'sub-9-1-ls', capId: 'cap-9-ls', maturity: 'core',       sortOrder: 0, domain: 'life_sciences', name: 'Core / Non-Core Assessment',                   slug: 'core-non-core-assessment-ls',         description: 'Evaluating which corporate functions should be retained, shared-serviced, or outsourced to optimise the corporate centre.' },
  { id: 'sub-9-2-ls', capId: 'cap-9-ls', maturity: 'core',       sortOrder: 1, domain: 'life_sciences', name: 'Corporate Set-up',                             slug: 'corporate-set-up-ls',                 description: 'Designing and implementing corporate function structures, governance models, and operating models for life sciences companies.' },
  { id: 'sub-9-3-ls', capId: 'cap-9-ls', maturity: 'core',       sortOrder: 2, domain: 'life_sciences', name: 'Structural & Process Complexity',              slug: 'structural-process-complexity-ls',    description: 'Identifying and reducing structural and process complexity in corporate functions to improve speed, cost, and agility.' },

  // ── Performance Transformation — HC (cap-10-hc) ───────────────────────────
  { id: 'sub-10-1-hc', capId: 'cap-10-hc', maturity: 'core',     sortOrder: 0, domain: 'healthcare',    name: 'Operational Turnaround',                       slug: 'operational-turnaround-hc',           description: 'Rapid diagnostic and intervention programmes to stabilise and turn around underperforming healthcare operations.' },
  { id: 'sub-10-2-hc', capId: 'cap-10-hc', maturity: 'core',     sortOrder: 1, domain: 'healthcare',    name: 'Cost Transformation',                          slug: 'cost-transformation-hc',              description: 'Structural cost reduction programmes that deliver sustainable savings without compromising quality or service delivery.' },
  { id: 'sub-10-3-hc', capId: 'cap-10-hc', maturity: 'core',     sortOrder: 2, domain: 'healthcare',    name: 'Revenue Growth Programs',                      slug: 'revenue-growth-programs-hc',          description: 'Driving topline growth through commercial improvement, new service development, and market expansion initiatives.' },

  // ── Performance Transformation — LS (cap-10-ls) ───────────────────────────
  { id: 'sub-10-1-ls', capId: 'cap-10-ls', maturity: 'core',     sortOrder: 0, domain: 'life_sciences', name: 'Operational Turnaround',                       slug: 'operational-turnaround-ls',           description: 'Rapid diagnostic and intervention programmes to stabilise and turn around underperforming life sciences operations.' },
  { id: 'sub-10-2-ls', capId: 'cap-10-ls', maturity: 'core',     sortOrder: 1, domain: 'life_sciences', name: 'Cost Transformation',                          slug: 'cost-transformation-ls',              description: 'Structural cost reduction programmes for life sciences organisations that deliver sustainable savings without compromising pipeline or quality.' },
  { id: 'sub-10-3-ls', capId: 'cap-10-ls', maturity: 'core',     sortOrder: 2, domain: 'life_sciences', name: 'Revenue Growth Programs',                      slug: 'revenue-growth-programs-ls',          description: 'Driving topline growth for life sciences organisations through commercial improvement, new product launches, and market expansion.' },

  // ── Org Effectiveness & Change Management — HC (cap-11-hc) ────────────────
  { id: 'sub-11-1-hc', capId: 'cap-11-hc', maturity: 'incubating', sortOrder: 0, domain: 'healthcare', name: 'Organisational Design',                        slug: 'organisational-design-hc',            description: 'Designing operating models, organisation structures, and governance frameworks to support strategic objectives in healthcare.' },
  { id: 'sub-11-2-hc', capId: 'cap-11-hc', maturity: 'incubating', sortOrder: 1, domain: 'healthcare', name: 'Change Readiness',                             slug: 'change-readiness-hc',                 description: 'Assessing and building organisational readiness for large-scale change, including stakeholder engagement and communication planning.' },
  { id: 'sub-11-3-hc', capId: 'cap-11-hc', maturity: 'incubating', sortOrder: 2, domain: 'healthcare', name: 'Talent & Leadership Development',              slug: 'talent-leadership-development-hc',    description: 'Developing leadership capability and talent pipelines to support transformation and long-term strategic ambitions.' },

  // ── Org Effectiveness & Change Management — LS (cap-11-ls) ────────────────
  { id: 'sub-11-1-ls', capId: 'cap-11-ls', maturity: 'incubating', sortOrder: 0, domain: 'life_sciences', name: 'Organisational Design',                     slug: 'organisational-design-ls',            description: 'Designing operating models, organisation structures, and governance frameworks to support strategic objectives in life sciences.' },
  { id: 'sub-11-2-ls', capId: 'cap-11-ls', maturity: 'incubating', sortOrder: 1, domain: 'life_sciences', name: 'Change Readiness',                          slug: 'change-readiness-ls',                 description: 'Assessing and building organisational readiness for large-scale change, including stakeholder engagement and communication planning.' },
  { id: 'sub-11-3-ls', capId: 'cap-11-ls', maturity: 'incubating', sortOrder: 2, domain: 'life_sciences', name: 'Talent & Leadership Development',           slug: 'talent-leadership-development-ls',    description: 'Developing leadership capability and talent pipelines to support transformation and long-term strategic ambitions in life sciences.' },
] as const

// ── Insert capabilities ───────────────────────────────────────────────────────

let capInserted = 0

for (const c of CAPABILITIES) {
  db.insert(capabilities).values({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    maturity: c.maturity,
    iconName: c.iconName,
    sortOrder: c.sortOrder,
    orientation: c.orientation,
    domainApplicability: c.domainApplicability,
    createdAt: now(),
    updatedAt: now(),
  }).run()
  capInserted++
}

// ── Insert sub-capabilities ───────────────────────────────────────────────────

let subInserted = 0

for (const s of SUB_CAPABILITIES) {
  db.insert(subCapabilities).values({
    id: s.id,
    capabilityId: s.capId,
    name: s.name,
    slug: s.slug,
    description: s.description,
    sortOrder: s.sortOrder,
    domain: s.domain,
    maturity: s.maturity,
    createdAt: now(),
    updatedAt: now(),
  }).run()
  subInserted++
}

console.log(`Capabilities: ${capInserted} inserted (${CAPABILITIES.filter(c => c.domainApplicability === 'healthcare').length} HC, ${CAPABILITIES.filter(c => c.domainApplicability === 'life_sciences').length} LS)`)
console.log(`Sub-capabilities: ${subInserted} inserted`)
sqlite.close()
