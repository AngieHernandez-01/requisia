ALTER TABLE "project_requirements" ADD COLUMN "lifecycle_state" text DEFAULT 'draft' NOT NULL;--> statement-breakpoint
ALTER TABLE "project_requirements" ADD COLUMN "objective_id" text;--> statement-breakpoint
ALTER TABLE "project_requirements" ADD COLUMN "dependencies" jsonb;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "governance" jsonb;--> statement-breakpoint
ALTER TABLE "project_requirements" ADD CONSTRAINT "project_requirements_lifecycle_state_valid" CHECK ("project_requirements"."lifecycle_state" IN ('draft', 'in_review', 'approved', 'implemented', 'verified'));