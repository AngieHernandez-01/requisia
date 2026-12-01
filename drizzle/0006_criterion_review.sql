ALTER TABLE "project_requirements" ADD COLUMN "criterion_review_state" text DEFAULT 'not_requested' NOT NULL;--> statement-breakpoint
ALTER TABLE "project_requirements" ADD COLUMN "criterion_review_revision" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "project_requirements" ADD CONSTRAINT "project_requirements_criterion_review_state_valid" CHECK ("project_requirements"."criterion_review_state" IN ('not_requested', 'pending', 'reviewed'));--> statement-breakpoint
ALTER TABLE "project_requirements" ADD CONSTRAINT "project_requirements_criterion_review_revision_nonnegative" CHECK ("project_requirements"."criterion_review_revision" >= 0);--> statement-breakpoint
ALTER TABLE "project_requirements" ADD CONSTRAINT "project_requirements_criterion_review_requires_criterion" CHECK ((
    "project_requirements"."criterion_review_state" = 'not_requested' OR (
      "project_requirements"."acceptance_criterion" IS NOT NULL AND "project_requirements"."acceptance_criterion" ~ '[^[:space:]]'
    )
  ));