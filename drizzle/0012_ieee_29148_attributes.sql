ALTER TABLE "project_requirements" ADD COLUMN "nfr_category" text;--> statement-breakpoint
ALTER TABLE "project_requirements" ADD COLUMN "verification_method" text;--> statement-breakpoint
ALTER TABLE "project_requirements" ADD CONSTRAINT "project_requirements_nfr_category_valid" CHECK ((
    "project_requirements"."nfr_category" IS NULL OR (
      "project_requirements"."kind" = 'non_functional'
      AND "project_requirements"."nfr_category" IN ('performance', 'security', 'usability', 'reliability', 'maintainability', 'compatibility')
    )
  ));--> statement-breakpoint
ALTER TABLE "project_requirements" ADD CONSTRAINT "project_requirements_verification_method_valid" CHECK ((
    "project_requirements"."verification_method" IS NULL OR "project_requirements"."verification_method" IN ('test', 'inspection', 'demonstration', 'analysis')
  ));