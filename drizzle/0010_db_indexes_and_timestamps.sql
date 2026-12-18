ALTER TABLE "project_notes" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "project_questions" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "project_sources" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
CREATE INDEX "project_notes_project_created_idx" ON "project_notes" USING btree ("project_id","created_at","id");--> statement-breakpoint
CREATE INDEX "project_notes_project_source_idx" ON "project_notes" USING btree ("project_id","source_id");--> statement-breakpoint
CREATE INDEX "project_notes_project_question_idx" ON "project_notes" USING btree ("project_id","question_id");--> statement-breakpoint
CREATE INDEX "project_questions_project_status_idx" ON "project_questions" USING btree ("project_id","status");--> statement-breakpoint
CREATE INDEX "project_requirement_questions_project_question_idx" ON "project_requirement_questions" USING btree ("project_id","question_id");--> statement-breakpoint
CREATE INDEX "project_requirements_project_source_idx" ON "project_requirements" USING btree ("project_id","source_id");--> statement-breakpoint
CREATE INDEX "projects_created_at_id_idx" ON "projects" USING btree ("created_at","id");