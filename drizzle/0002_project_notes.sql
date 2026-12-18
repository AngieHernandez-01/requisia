CREATE UNIQUE INDEX "project_questions_project_id_id_unique" ON "project_questions" USING btree ("project_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "project_sources_project_id_id_unique" ON "project_sources" USING btree ("project_id","id");--> statement-breakpoint
CREATE TABLE "project_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"body" text NOT NULL,
	"source_id" uuid,
	"question_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "project_notes" ADD CONSTRAINT "project_notes_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_notes" ADD CONSTRAINT "project_notes_project_source_fk" FOREIGN KEY ("project_id","source_id") REFERENCES "public"."project_sources"("project_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_notes" ADD CONSTRAINT "project_notes_project_question_fk" FOREIGN KEY ("project_id","question_id") REFERENCES "public"."project_questions"("project_id","id") ON DELETE no action ON UPDATE no action;
