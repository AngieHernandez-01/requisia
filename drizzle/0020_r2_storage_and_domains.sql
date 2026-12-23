ALTER TABLE "projects" DROP CONSTRAINT "projects_domain_valid";--> statement-breakpoint
ALTER TABLE "project_attachments" ALTER COLUMN "data_base64" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "project_attachments" ADD COLUMN "storage_key" text;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_domain_valid" CHECK ("projects"."domain" IN ('software', 'architecture', 'engineering', 'design_3d', 'games_media', 'marketing_content', 'events_production', 'education_course', 'health', 'business', 'academic', 'personal', 'custom'));