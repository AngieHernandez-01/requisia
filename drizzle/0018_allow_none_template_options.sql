ALTER TABLE "projects" DROP CONSTRAINT "projects_methodology_valid";--> statement-breakpoint
ALTER TABLE "projects" DROP CONSTRAINT "projects_export_standard_valid";--> statement-breakpoint
ALTER TABLE "projects" DROP CONSTRAINT "projects_prioritization_method_valid";--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_methodology_valid" CHECK ("projects"."methodology" IN ('predictive', 'scrum', 'kanban', 'hybrid', 'volere', 'technical', 'none'));--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_export_standard_valid" CHECK ("projects"."export_standard" IN ('iso29148', 'ieee830', 'agile', 'volere', 'technical_sheet', 'none'));--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_prioritization_method_valid" CHECK ("projects"."prioritization_method" IN ('moscow', 'rag', 'eisenhower', 'impact_effort', 'rice', 'wsjf', 'kano', 'expert_judgment', 'weighted_matrix', 'simple', 'custom', 'none'));