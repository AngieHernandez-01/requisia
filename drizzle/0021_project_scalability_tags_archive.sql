ALTER TABLE "projects" ADD COLUMN "tags" text[];--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "projects_user_created_id_idx" ON "projects" USING btree ("user_id","created_at","id");