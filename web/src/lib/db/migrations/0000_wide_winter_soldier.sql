CREATE TABLE `account_actions` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`description` text NOT NULL,
	`action_type` text NOT NULL,
	`owner` text DEFAULT '',
	`target_date` text,
	`status` text DEFAULT 'pending',
	`created_at` text,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `account_focus_areas` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`area_text` text NOT NULL,
	`sort_order` integer DEFAULT 0,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `account_team` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`person_id` text,
	`person_name` text NOT NULL,
	`role` text NOT NULL,
	`title` text DEFAULT '',
	`sort_order` integer DEFAULT 0,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`person_id`) REFERENCES `team_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`market_id` text NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`tier` text NOT NULL,
	`right_to_win` text,
	`overview` text DEFAULT '',
	`differentiation` text DEFAULT '',
	`competitive_notes` text DEFAULT '',
	`revenue_potential_near_usd` real,
	`revenue_potential_3yr_usd` real,
	`created_at` text,
	`updated_at` text,
	FOREIGN KEY (`market_id`) REFERENCES `markets`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `bd_sprint_items` (
	`id` text PRIMARY KEY NOT NULL,
	`sprint_id` text NOT NULL,
	`project_id` text NOT NULL,
	`rank` integer NOT NULL,
	`bd_ask` text DEFAULT '' NOT NULL,
	`added_at` text,
	FOREIGN KEY (`sprint_id`) REFERENCES `bd_sprints`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `bd_sprints` (
	`id` text PRIMARY KEY NOT NULL,
	`week_label` text NOT NULL,
	`week_start` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text,
	`completed_at` text
);
--> statement-breakpoint
CREATE TABLE `capabilities` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`maturity` text NOT NULL,
	`icon_name` text DEFAULT '' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`orientation` text DEFAULT 'vertical' NOT NULL,
	`domain_applicability` text DEFAULT 'healthcare' NOT NULL,
	`lead_id` text,
	`created_at` text,
	`updated_at` text,
	FOREIGN KEY (`lead_id`) REFERENCES `team_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `capabilities_slug_unique` ON `capabilities` (`slug`);--> statement-breakpoint
CREATE TABLE `capability_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`capability_id` text NOT NULL,
	`sub_capability_id` text,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`file_path` text DEFAULT '' NOT NULL,
	`uploaded_by_id` text,
	`created_at` text,
	`updated_at` text,
	FOREIGN KEY (`capability_id`) REFERENCES `capabilities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sub_capability_id`) REFERENCES `sub_capabilities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`uploaded_by_id`) REFERENCES `team_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `market_priorities` (
	`id` text PRIMARY KEY NOT NULL,
	`market_id` text NOT NULL,
	`year` integer NOT NULL,
	`priority_type` text NOT NULL,
	`label` text NOT NULL,
	`description` text DEFAULT '',
	`sort_order` integer DEFAULT 0,
	FOREIGN KEY (`market_id`) REFERENCES `markets`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `market_team` (
	`id` text PRIMARY KEY NOT NULL,
	`market_id` text NOT NULL,
	`person_id` text,
	`person_name` text NOT NULL,
	`role` text NOT NULL,
	`sort_order` integer DEFAULT 0,
	FOREIGN KEY (`market_id`) REFERENCES `markets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`person_id`) REFERENCES `team_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `markets` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`flag_emoji` text NOT NULL,
	`strategy_trends` text DEFAULT '[]',
	`consulting_implications` text DEFAULT '[]',
	`year` integer,
	`updated_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `markets_code_unique` ON `markets` (`code`);--> statement-breakpoint
CREATE TABLE `opportunity_team` (
	`id` text PRIMARY KEY NOT NULL,
	`opportunity_id` text NOT NULL,
	`team_member_id` text NOT NULL,
	`role_on_opportunity` text DEFAULT 'Support' NOT NULL,
	`allocation_pct` integer,
	`start_date` text,
	`end_date` text,
	`created_at` text,
	FOREIGN KEY (`opportunity_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`team_member_id`) REFERENCES `team_members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `opportunity_team_member_idx` ON `opportunity_team` (`team_member_id`);--> statement-breakpoint
CREATE INDEX `opportunity_team_opportunity_idx` ON `opportunity_team` (`opportunity_id`);--> statement-breakpoint
CREATE TABLE `project_capabilities` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`sub_capability_id` text NOT NULL,
	`is_primary` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sub_capability_id`) REFERENCES `sub_capabilities`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `project_delivery` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`internal_code` text DEFAULT '' NOT NULL,
	`delivery_status` text DEFAULT 'Not Started' NOT NULL,
	`rag_status` text DEFAULT 'Green' NOT NULL,
	`start_date` text,
	`end_date` text,
	`project_manager_id` text,
	`client_delivery_contact` text DEFAULT '' NOT NULL,
	`revenue_invoiced_to_date_usd` real DEFAULT 0 NOT NULL,
	`won_date` text,
	`delivery_notes` text DEFAULT '' NOT NULL,
	`created_at` text,
	`updated_at` text,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`project_manager_id`) REFERENCES `team_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `project_delivery_project_id_unique` ON `project_delivery` (`project_id`);--> statement-breakpoint
CREATE TABLE `project_team_allocation` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`team_member_id` text NOT NULL,
	`allocation_pct` integer DEFAULT 0 NOT NULL,
	`role_on_project` text DEFAULT '' NOT NULL,
	`start_date` text,
	`end_date` text,
	`created_at` text,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`team_member_id`) REFERENCES `team_members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `project_team_allocation_member_idx` ON `project_team_allocation` (`team_member_id`);--> statement-breakpoint
CREATE INDEX `project_team_allocation_project_idx` ON `project_team_allocation` (`project_id`);--> statement-breakpoint
CREATE TABLE `projects` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`client` text NOT NULL,
	`location` text NOT NULL,
	`stage` text NOT NULL,
	`archived` integer DEFAULT false NOT NULL,
	`estimated_probability_pct` integer NOT NULL,
	`probability_category` text NOT NULL,
	`practice_revenue_share_pct` real NOT NULL,
	`revenue_fixed` text DEFAULT '[]' NOT NULL,
	`revenue_variable_schedule` text DEFAULT '[]' NOT NULL,
	`revenue_variable_success_metric` text DEFAULT '' NOT NULL,
	`variable_revenue_confidence_pct` integer DEFAULT 100 NOT NULL,
	`likely_competitor` text DEFAULT '' NOT NULL,
	`assigned_bd_resource` text DEFAULT '' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` text,
	`updated_at` text,
	`account_id` text,
	`expected_start_date` text,
	`expected_duration` text,
	`rfp_release_date` text,
	`rfp_submission_date` text,
	`rfp_document_link` text,
	`proposal_commercial_link` text,
	`proposal_technical_link` text
);
--> statement-breakpoint
CREATE INDEX `projects_stage_idx` ON `projects` (`stage`);--> statement-breakpoint
CREATE INDEX `projects_account_id_idx` ON `projects` (`account_id`);--> statement-breakpoint
CREATE TABLE `stakeholders` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`parent_id` text,
	`name` text NOT NULL,
	`title` text DEFAULT '',
	`engagement_status` text NOT NULL,
	`areas_of_collaboration` text DEFAULT '[]',
	`is_priority_focus` integer DEFAULT 0,
	`notes` text DEFAULT '',
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `sub_capabilities` (
	`id` text PRIMARY KEY NOT NULL,
	`capability_id` text NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`domain` text DEFAULT 'healthcare' NOT NULL,
	`maturity` text DEFAULT 'core' NOT NULL,
	`created_at` text,
	`updated_at` text,
	FOREIGN KEY (`capability_id`) REFERENCES `capabilities`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sub_capabilities_slug_unique` ON `sub_capabilities` (`slug`);--> statement-breakpoint
CREATE TABLE `team_member_capabilities` (
	`id` text PRIMARY KEY NOT NULL,
	`team_member_id` text NOT NULL,
	`sub_capability_id` text NOT NULL,
	`role` text DEFAULT 'practitioner' NOT NULL,
	`market` text,
	`competency_level` text,
	`notes` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`team_member_id`) REFERENCES `team_members`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sub_capability_id`) REFERENCES `sub_capabilities`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `team_member_files` (
	`id` text PRIMARY KEY NOT NULL,
	`member_id` text NOT NULL,
	`label` text NOT NULL,
	`file_path` text NOT NULL,
	`file_type` text DEFAULT 'other' NOT NULL,
	`uploaded_at` text,
	FOREIGN KEY (`member_id`) REFERENCES `team_members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `team_members` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`level` text NOT NULL,
	`sort_order` integer DEFAULT 0,
	`additional_title` text,
	`bio` text,
	`email` text,
	`photo_url` text,
	`linkedin_url` text,
	`start_date` text,
	`base_market` text
);
