CREATE TABLE "project_attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"requirement_id" integer,
	"title" text NOT NULL,
	"file_name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"data_base64" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_attachments_size_valid" CHECK ("project_attachments"."size_bytes" > 0 AND "project_attachments"."size_bytes" <= 5242880)
);
--> statement-breakpoint
ALTER TABLE "project_requirements" ADD COLUMN "measurements" jsonb;--> statement-breakpoint
ALTER TABLE "project_requirements" ADD COLUMN "checklist" jsonb;--> statement-breakpoint
ALTER TABLE "project_requirements" ADD COLUMN "custom_tables" jsonb;--> statement-breakpoint
ALTER TABLE "project_attachments" ADD CONSTRAINT "project_attachments_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_attachments" ADD CONSTRAINT "project_attachments_project_requirement_fk" FOREIGN KEY ("project_id","requirement_id") REFERENCES "public"."project_requirements"("project_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "project_attachments_project_created_idx" ON "project_attachments" USING btree ("project_id","created_at","id");--> statement-breakpoint
CREATE INDEX "project_attachments_project_requirement_idx" ON "project_attachments" USING btree ("project_id","requirement_id");