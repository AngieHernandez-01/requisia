ALTER TABLE "project_requirements" ADD COLUMN "priority" text;--> statement-breakpoint
ALTER TABLE "project_requirements" ADD COLUMN "priority_rationale" text;--> statement-breakpoint
ALTER TABLE "project_requirements" ADD CONSTRAINT "project_requirements_priority_pair_valid" CHECK ((
    ("project_requirements"."priority" IS NULL AND "project_requirements"."priority_rationale" IS NULL)
    OR
    ("project_requirements"."priority" IS NOT NULL AND "project_requirements"."priority_rationale" IS NOT NULL
      AND "project_requirements"."priority" IN ('must', 'should', 'could', 'wont')
      AND "project_requirements"."priority_rationale" ~ '[^[:space:]]')
  ));