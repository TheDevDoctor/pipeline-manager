import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core'

export const teamMembers = sqliteTable('team_members', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  level: text('level').notNull(), // 'partner' | 'principal' | 'director' | 'em' | 'sc' | 'associate'
  sortOrder: integer('sort_order').default(0),
  additionalTitle: text('additional_title'), // e.g. "Saudi Market Lead"
  bio: text('bio'),
  email: text('email'),
  photoUrl: text('photo_url'),
  linkedinUrl: text('linkedin_url'),
  startDate: text('start_date'), // ISO date — when they joined the practice
  baseMarket: text('base_market'), // primary geography code e.g. 'KSA'
})

export const projects = sqliteTable('projects', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  client: text('client').notNull(),
  location: text('location').notNull(),
  stage: text('stage').notNull(),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  estimatedProbabilityPct: integer('estimated_probability_pct').notNull(),
  probabilityCategory: text('probability_category').notNull(),
  practiceRevenueSharePct: real('practice_revenue_share_pct').notNull(),
  revenueFixed: text('revenue_fixed').notNull().default('[]'),
  revenueVariableSchedule: text('revenue_variable_schedule').notNull().default('[]'),
  revenueVariableSuccessMetric: text('revenue_variable_success_metric').notNull().default(''),
  variableRevenueConfidencePct: integer('variable_revenue_confidence_pct').notNull().default(100),
  likelyCompetitor: text('likely_competitor').notNull().default(''),
  assignedBdResource: text('assigned_bd_resource').notNull().default(''),
  notes: text('notes').notNull().default(''),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').$defaultFn(() => new Date().toISOString()),
  accountId: text('account_id'),
  expectedStartDate: text('expected_start_date'), // ISO date — when the project is expected to begin
  expectedDuration: text('expected_duration'),     // e.g. "3 months", "6 months", "1 year"
  rfpReleaseDate: text('rfp_release_date'),        // ISO date — when the RfP was/is released
  rfpSubmissionDate: text('rfp_submission_date'),  // ISO date — when the proposal must be submitted
  rfpDocumentLink: text('rfp_document_link'),               // Link to the RfP document
  proposalCommercialLink: text('proposal_commercial_link'), // Link to the commercial proposal document
  proposalTechnicalLink: text('proposal_technical_link'),   // Link to the technical proposal document
}, (table) => ({
  stageIdx:     index('projects_stage_idx').on(table.stage),
  accountIdIdx: index('projects_account_id_idx').on(table.accountId),
}))

export const markets = sqliteTable('markets', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  flagEmoji: text('flag_emoji').notNull(),
  strategyTrends: text('strategy_trends').default('[]'),
  consultingImplications: text('consulting_implications').default('[]'),
  year: integer('year'),
  updatedAt: text('updated_at'),
})

export const accounts = sqliteTable('accounts', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  marketId: text('market_id').notNull().references(() => markets.id),
  name: text('name').notNull(),
  category: text('category').notNull(),
  tier: text('tier').notNull(),
  rightToWin: text('right_to_win'),
  overview: text('overview').default(''),
  differentiation: text('differentiation').default(''),
  competitiveNotes: text('competitive_notes').default(''),
  revenuePotentialNearUsd: real('revenue_potential_near_usd'),
  revenuePotential3yrUsd: real('revenue_potential_3yr_usd'),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').$defaultFn(() => new Date().toISOString()),
})

export const accountTeam = sqliteTable('account_team', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  accountId: text('account_id').notNull().references(() => accounts.id),
  personId: text('person_id').references(() => teamMembers.id),
  personName: text('person_name').notNull(),
  role: text('role').notNull(),
  title: text('title').default(''),
  sortOrder: integer('sort_order').default(0),
})

export const accountFocusAreas = sqliteTable('account_focus_areas', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  accountId: text('account_id').notNull().references(() => accounts.id),
  areaText: text('area_text').notNull(),
  sortOrder: integer('sort_order').default(0),
})

export const stakeholders = sqliteTable('stakeholders', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  accountId: text('account_id').notNull().references(() => accounts.id),
  parentId: text('parent_id'),
  name: text('name').notNull(),
  title: text('title').default(''),
  engagementStatus: text('engagement_status').notNull(),
  areasOfCollaboration: text('areas_of_collaboration').default('[]'),
  isPriorityFocus: integer('is_priority_focus').default(0),
  notes: text('notes').default(''),
})

export const accountActions = sqliteTable('account_actions', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  accountId: text('account_id').notNull().references(() => accounts.id),
  description: text('description').notNull(),
  actionType: text('action_type').notNull(),
  owner: text('owner').default(''),
  targetDate: text('target_date'),
  status: text('status').default('pending'),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
})

export const marketPriorities = sqliteTable('market_priorities', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  marketId: text('market_id').notNull().references(() => markets.id),
  year: integer('year').notNull(),
  priorityType: text('priority_type').notNull(),
  label: text('label').notNull(),
  description: text('description').default(''),
  sortOrder: integer('sort_order').default(0),
})

export const marketTeam = sqliteTable('market_team', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  marketId: text('market_id').notNull().references(() => markets.id),
  personId: text('person_id').references(() => teamMembers.id),
  personName: text('person_name').notNull(),
  role: text('role').notNull(),
  sortOrder: integer('sort_order').default(0),
})

// ── Projects tab — delivery extension tables ───────────────────────────────────

export const projectDelivery = sqliteTable('project_delivery', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  projectId: text('project_id').notNull().unique().references(() => projects.id),
  internalCode: text('internal_code').notNull().default(''),
  deliveryStatus: text('delivery_status').notNull().default('Not Started'),
  // 'Not Started' | 'In Progress' | 'On Hold' | 'Completed'
  ragStatus: text('rag_status').notNull().default('Green'),
  // 'Green' | 'Amber' | 'Red'
  startDate: text('start_date'),
  endDate: text('end_date'),
  projectManagerId: text('project_manager_id').references(() => teamMembers.id),
  clientDeliveryContact: text('client_delivery_contact').notNull().default(''),
  revenueInvoicedToDateUSD: real('revenue_invoiced_to_date_usd').notNull().default(0),
  wonDate: text('won_date'),
  deliveryNotes: text('delivery_notes').notNull().default(''),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').$defaultFn(() => new Date().toISOString()),
})

export const projectTeamAllocation = sqliteTable('project_team_allocation', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  projectId: text('project_id').notNull().references(() => projects.id),
  teamMemberId: text('team_member_id').notNull().references(() => teamMembers.id),
  allocationPct: integer('allocation_pct').notNull().default(0),
  roleOnProject: text('role_on_project').notNull().default(''),
  startDate: text('start_date'),
  endDate: text('end_date'),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
}, (table) => ({
  teamMemberIdx: index('project_team_allocation_member_idx').on(table.teamMemberId),
  projectIdx:    index('project_team_allocation_project_idx').on(table.projectId),
}))

// ── Team section tables ────────────────────────────────────────────────────────

export const teamMemberFiles = sqliteTable('team_member_files', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  memberId: text('member_id').notNull().references(() => teamMembers.id, { onDelete: 'cascade' }),
  label: text('label').notNull(), // e.g. "CV – March 2025"
  filePath: text('file_path').notNull(),
  fileType: text('file_type').notNull().default('other'), // 'cv' | 'bio' | 'capability_statement' | 'certification' | 'other'
  uploadedAt: text('uploaded_at').$defaultFn(() => new Date().toISOString()),
})

export const opportunityTeam = sqliteTable('opportunity_team', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  opportunityId: text('opportunity_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  teamMemberId: text('team_member_id').notNull().references(() => teamMembers.id, { onDelete: 'cascade' }),
  roleOnOpportunity: text('role_on_opportunity').notNull().default('Support'),
  // 'Lead Partner' | 'Subject Matter Expert' | 'Proposal Lead' | 'Support'
  allocationPct: integer('allocation_pct'),       // optional: expected allocation % during delivery
  startDate: text('start_date'),                  // ISO date — expected start
  endDate: text('end_date'),                      // ISO date — expected end
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
}, (table) => ({
  teamMemberIdx:  index('opportunity_team_member_idx').on(table.teamMemberId),
  opportunityIdx: index('opportunity_team_opportunity_idx').on(table.opportunityId),
}))

// ── Capabilities module ────────────────────────────────────────────────────────

export const capabilities = sqliteTable('capabilities', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  maturity: text('maturity').notNull(), // 'core' | 'incubating'
  iconName: text('icon_name').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  orientation: text('orientation').notNull().default('vertical'),           // 'vertical' | 'horizontal'
  domainApplicability: text('domain_applicability').notNull().default('healthcare'), // 'healthcare' | 'life_sciences'
  leadId: text('lead_id').references(() => teamMembers.id),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').$defaultFn(() => new Date().toISOString()),
})

export const subCapabilities = sqliteTable('sub_capabilities', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  capabilityId: text('capability_id').notNull().references(() => capabilities.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  domain: text('domain').notNull().default('healthcare'),  // 'healthcare' | 'life_sciences'
  maturity: text('maturity').notNull().default('core'),  // 'core' | 'incubating'
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').$defaultFn(() => new Date().toISOString()),
})

export const projectCapabilities = sqliteTable('project_capabilities', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  subCapabilityId: text('sub_capability_id').notNull().references(() => subCapabilities.id, { onDelete: 'cascade' }),
  isPrimary: integer('is_primary').notNull().default(0), // 1 = primary
})

export const teamMemberCapabilities = sqliteTable('team_member_capabilities', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  teamMemberId: text('team_member_id').notNull().references(() => teamMembers.id, { onDelete: 'cascade' }),
  subCapabilityId: text('sub_capability_id').notNull().references(() => subCapabilities.id, { onDelete: 'cascade' }),
  role: text('role').notNull().default('practitioner'), // 'champion' | 'practitioner'
  market: text('market'),                               // GeographicMarket[] | null — required for champions (stored as JSON)
  competencyLevel: text('competency_level'),            // 'emerging' | 'proficient' | 'advanced' | 'expert' | null
  notes: text('notes').notNull().default(''),
  // domainFocus removed in migration 0003 — domain is now intrinsic to the sub-capability record
})

export const capabilityAssets = sqliteTable('capability_assets', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  capabilityId: text('capability_id').notNull().references(() => capabilities.id, { onDelete: 'cascade' }),
  subCapabilityId: text('sub_capability_id').references(() => subCapabilities.id), // nullable
  name: text('name').notNull(),
  type: text('type').notNull(), // 'methodology' | 'proposal_template' | 'case_study' | 'thought_leadership' | 'benchmark_data' | 'model' | 'training_material'
  description: text('description').notNull().default(''),
  filePath: text('file_path').notNull().default(''),
  uploadedById: text('uploaded_by_id').references(() => teamMembers.id),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').$defaultFn(() => new Date().toISOString()),
})

// ─── BD Sprint ────────────────────────────────────────────────────────────────

export const bdSprints = sqliteTable('bd_sprints', {
  id:          text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  weekLabel:   text('week_label').notNull(),   // "Week of 30 March 2026"
  weekStart:   text('week_start').notNull(),   // ISO date of Monday
  status:      text('status').notNull().default('active'), // 'active' | 'completed'
  createdAt:   text('created_at').$defaultFn(() => new Date().toISOString()),
  completedAt: text('completed_at'),
})

export const bdSprintItems = sqliteTable('bd_sprint_items', {
  id:        text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  sprintId:  text('sprint_id').notNull().references(() => bdSprints.id),
  projectId: text('project_id').notNull().references(() => projects.id),
  rank:      integer('rank').notNull(),       // 1-based, unique within sprint
  bdAsk:     text('bd_ask').notNull().default(''),
  addedAt:   text('added_at').$defaultFn(() => new Date().toISOString()),
})
