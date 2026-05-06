CREATE TABLE "account_actions" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"description" text NOT NULL,
	"action_type" text NOT NULL,
	"owner" text DEFAULT '',
	"target_date" text,
	"status" text DEFAULT 'pending',
	"created_at" text
);
--> statement-breakpoint
CREATE TABLE "account_focus_areas" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"area_text" text NOT NULL,
	"sort_order" integer DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE "account_team" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"person_id" text,
	"person_name" text NOT NULL,
	"role" text NOT NULL,
	"title" text DEFAULT '',
	"sort_order" integer DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"market_id" text NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"tier" text NOT NULL,
	"right_to_win" text,
	"overview" text DEFAULT '',
	"differentiation" text DEFAULT '',
	"competitive_notes" text DEFAULT '',
	"revenue_potential_near_usd" double precision,
	"revenue_potential_3yr_usd" double precision,
	"created_at" text,
	"updated_at" text
);
--> statement-breakpoint
CREATE TABLE "bd_sprint_items" (
	"id" text PRIMARY KEY NOT NULL,
	"sprint_id" text NOT NULL,
	"project_id" text NOT NULL,
	"rank" integer NOT NULL,
	"bd_ask" text DEFAULT '' NOT NULL,
	"added_at" text
);
--> statement-breakpoint
CREATE TABLE "bd_sprints" (
	"id" text PRIMARY KEY NOT NULL,
	"week_label" text NOT NULL,
	"week_start" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" text,
	"completed_at" text
);
--> statement-breakpoint
CREATE TABLE "capabilities" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"maturity" text NOT NULL,
	"icon_name" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"orientation" text DEFAULT 'vertical' NOT NULL,
	"domain_applicability" text DEFAULT 'healthcare' NOT NULL,
	"lead_id" text,
	"created_at" text,
	"updated_at" text,
	CONSTRAINT "capabilities_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "capability_assets" (
	"id" text PRIMARY KEY NOT NULL,
	"capability_id" text NOT NULL,
	"sub_capability_id" text,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"file_path" text DEFAULT '' NOT NULL,
	"uploaded_by_id" text,
	"created_at" text,
	"updated_at" text
);
--> statement-breakpoint
CREATE TABLE "market_priorities" (
	"id" text PRIMARY KEY NOT NULL,
	"market_id" text NOT NULL,
	"year" integer NOT NULL,
	"priority_type" text NOT NULL,
	"label" text NOT NULL,
	"description" text DEFAULT '',
	"sort_order" integer DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE "market_team" (
	"id" text PRIMARY KEY NOT NULL,
	"market_id" text NOT NULL,
	"person_id" text,
	"person_name" text NOT NULL,
	"role" text NOT NULL,
	"sort_order" integer DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE "markets" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"flag_emoji" text NOT NULL,
	"strategy_trends" text DEFAULT '[]',
	"consulting_implications" text DEFAULT '[]',
	"year" integer,
	"updated_at" text,
	CONSTRAINT "markets_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "opportunity_team" (
	"id" text PRIMARY KEY NOT NULL,
	"opportunity_id" text NOT NULL,
	"team_member_id" text NOT NULL,
	"role_on_opportunity" text DEFAULT 'Support' NOT NULL,
	"allocation_pct" integer,
	"start_date" text,
	"end_date" text,
	"created_at" text
);
--> statement-breakpoint
CREATE TABLE "project_capabilities" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"sub_capability_id" text NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_delivery" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"internal_code" text DEFAULT '' NOT NULL,
	"delivery_status" text DEFAULT 'Not Started' NOT NULL,
	"rag_status" text DEFAULT 'Green' NOT NULL,
	"start_date" text,
	"end_date" text,
	"project_manager_id" text,
	"client_delivery_contact" text DEFAULT '' NOT NULL,
	"revenue_invoiced_to_date_usd" double precision DEFAULT 0 NOT NULL,
	"won_date" text,
	"delivery_notes" text DEFAULT '' NOT NULL,
	"created_at" text,
	"updated_at" text,
	CONSTRAINT "project_delivery_project_id_unique" UNIQUE("project_id")
);
--> statement-breakpoint
CREATE TABLE "project_team_allocation" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"team_member_id" text NOT NULL,
	"allocation_pct" integer DEFAULT 0 NOT NULL,
	"role_on_project" text DEFAULT '' NOT NULL,
	"start_date" text,
	"end_date" text,
	"created_at" text
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"client" text NOT NULL,
	"location" text NOT NULL,
	"stage" text NOT NULL,
	"archived" boolean DEFAULT false NOT NULL,
	"estimated_probability_pct" integer NOT NULL,
	"probability_category" text NOT NULL,
	"practice_revenue_share_pct" double precision NOT NULL,
	"revenue_fixed" text DEFAULT '[]' NOT NULL,
	"revenue_variable_schedule" text DEFAULT '[]' NOT NULL,
	"revenue_variable_success_metric" text DEFAULT '' NOT NULL,
	"variable_revenue_confidence_pct" integer DEFAULT 100 NOT NULL,
	"likely_competitor" text DEFAULT '' NOT NULL,
	"assigned_bd_resource" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" text,
	"updated_at" text,
	"account_id" text,
	"expected_start_date" text,
	"expected_duration" text,
	"rfp_release_date" text,
	"rfp_submission_date" text,
	"rfp_document_link" text,
	"proposal_commercial_link" text,
	"proposal_technical_link" text
);
--> statement-breakpoint
CREATE TABLE "stakeholders" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"parent_id" text,
	"name" text NOT NULL,
	"title" text DEFAULT '',
	"engagement_status" text NOT NULL,
	"areas_of_collaboration" text DEFAULT '[]',
	"is_priority_focus" boolean DEFAULT false,
	"notes" text DEFAULT ''
);
--> statement-breakpoint
CREATE TABLE "sub_capabilities" (
	"id" text PRIMARY KEY NOT NULL,
	"capability_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"domain" text DEFAULT 'healthcare' NOT NULL,
	"maturity" text DEFAULT 'core' NOT NULL,
	"created_at" text,
	"updated_at" text,
	CONSTRAINT "sub_capabilities_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "team_member_capabilities" (
	"id" text PRIMARY KEY NOT NULL,
	"team_member_id" text NOT NULL,
	"sub_capability_id" text NOT NULL,
	"role" text DEFAULT 'practitioner' NOT NULL,
	"market" text,
	"competency_level" text,
	"notes" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "team_member_files" (
	"id" text PRIMARY KEY NOT NULL,
	"member_id" text NOT NULL,
	"label" text NOT NULL,
	"file_path" text NOT NULL,
	"file_type" text DEFAULT 'other' NOT NULL,
	"uploaded_at" text
);
--> statement-breakpoint
CREATE TABLE "team_members" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"level" text NOT NULL,
	"sort_order" integer DEFAULT 0,
	"additional_title" text,
	"bio" text,
	"email" text,
	"photo_url" text,
	"linkedin_url" text,
	"start_date" text,
	"base_market" text
);
--> statement-breakpoint
ALTER TABLE "account_actions" ADD CONSTRAINT "account_actions_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account_focus_areas" ADD CONSTRAINT "account_focus_areas_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account_team" ADD CONSTRAINT "account_team_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account_team" ADD CONSTRAINT "account_team_person_id_team_members_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."team_members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bd_sprint_items" ADD CONSTRAINT "bd_sprint_items_sprint_id_bd_sprints_id_fk" FOREIGN KEY ("sprint_id") REFERENCES "public"."bd_sprints"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bd_sprint_items" ADD CONSTRAINT "bd_sprint_items_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "capabilities" ADD CONSTRAINT "capabilities_lead_id_team_members_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."team_members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "capability_assets" ADD CONSTRAINT "capability_assets_capability_id_capabilities_id_fk" FOREIGN KEY ("capability_id") REFERENCES "public"."capabilities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "capability_assets" ADD CONSTRAINT "capability_assets_sub_capability_id_sub_capabilities_id_fk" FOREIGN KEY ("sub_capability_id") REFERENCES "public"."sub_capabilities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "capability_assets" ADD CONSTRAINT "capability_assets_uploaded_by_id_team_members_id_fk" FOREIGN KEY ("uploaded_by_id") REFERENCES "public"."team_members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_priorities" ADD CONSTRAINT "market_priorities_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_team" ADD CONSTRAINT "market_team_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_team" ADD CONSTRAINT "market_team_person_id_team_members_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."team_members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunity_team" ADD CONSTRAINT "opportunity_team_opportunity_id_projects_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunity_team" ADD CONSTRAINT "opportunity_team_team_member_id_team_members_id_fk" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_capabilities" ADD CONSTRAINT "project_capabilities_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_capabilities" ADD CONSTRAINT "project_capabilities_sub_capability_id_sub_capabilities_id_fk" FOREIGN KEY ("sub_capability_id") REFERENCES "public"."sub_capabilities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_delivery" ADD CONSTRAINT "project_delivery_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_delivery" ADD CONSTRAINT "project_delivery_project_manager_id_team_members_id_fk" FOREIGN KEY ("project_manager_id") REFERENCES "public"."team_members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_team_allocation" ADD CONSTRAINT "project_team_allocation_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_team_allocation" ADD CONSTRAINT "project_team_allocation_team_member_id_team_members_id_fk" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stakeholders" ADD CONSTRAINT "stakeholders_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_capabilities" ADD CONSTRAINT "sub_capabilities_capability_id_capabilities_id_fk" FOREIGN KEY ("capability_id") REFERENCES "public"."capabilities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_member_capabilities" ADD CONSTRAINT "team_member_capabilities_team_member_id_team_members_id_fk" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_member_capabilities" ADD CONSTRAINT "team_member_capabilities_sub_capability_id_sub_capabilities_id_fk" FOREIGN KEY ("sub_capability_id") REFERENCES "public"."sub_capabilities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_member_files" ADD CONSTRAINT "team_member_files_member_id_team_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."team_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "opportunity_team_member_idx" ON "opportunity_team" USING btree ("team_member_id");--> statement-breakpoint
CREATE INDEX "opportunity_team_opportunity_idx" ON "opportunity_team" USING btree ("opportunity_id");--> statement-breakpoint
CREATE INDEX "project_team_allocation_member_idx" ON "project_team_allocation" USING btree ("team_member_id");--> statement-breakpoint
CREATE INDEX "project_team_allocation_project_idx" ON "project_team_allocation" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "projects_stage_idx" ON "projects" USING btree ("stage");--> statement-breakpoint
CREATE INDEX "projects_account_id_idx" ON "projects" USING btree ("account_id");