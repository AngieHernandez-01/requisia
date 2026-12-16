ALTER TABLE "project_requirements" DROP CONSTRAINT "project_requirements_nfr_category_valid";--> statement-breakpoint
ALTER TABLE "project_requirements" ADD COLUMN "priority_data" jsonb;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "domain" text DEFAULT 'software' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "methodology" text DEFAULT 'hybrid' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "export_standard" text DEFAULT 'iso29148' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "prioritization_method" text DEFAULT 'moscow' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "custom_prioritization" jsonb;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "writing_syntax" text DEFAULT 'free' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "enabled_tools" jsonb;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "glossary" jsonb;--> statement-breakpoint
ALTER TABLE "project_requirements" ADD CONSTRAINT "project_requirements_nfr_category_valid" CHECK ((
    "project_requirements"."nfr_category" IS NULL OR (
      "project_requirements"."kind" = 'non_functional'
      AND "project_requirements"."nfr_category" IN (
        'functional_suitability',
        'performance',
        'compatibility',
        'interaction',
        'usability',
        'reliability',
        'security',
        'maintainability',
        'flexibility',
        'safety'
      )
    )
  ));--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_domain_valid" CHECK ("projects"."domain" IN ('software', 'architecture', 'engineering', 'health', 'business', 'academic', 'custom'));--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_methodology_valid" CHECK ("projects"."methodology" IN ('predictive', 'scrum', 'kanban', 'hybrid', 'volere', 'technical'));--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_export_standard_valid" CHECK ("projects"."export_standard" IN ('iso29148', 'ieee830', 'agile', 'volere', 'technical_sheet'));--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_prioritization_method_valid" CHECK ("projects"."prioritization_method" IN ('moscow', 'rag', 'eisenhower', 'impact_effort', 'rice', 'wsjf', 'kano', 'expert_judgment', 'weighted_matrix', 'simple', 'custom'));--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_writing_syntax_valid" CHECK ("projects"."writing_syntax" IN ('free', 'ears', 'user_story'));