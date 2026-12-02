ALTER TABLE "projects" ADD COLUMN "next_requirement_number" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "project_requirements" ADD COLUMN "code_number" integer;--> statement-breakpoint
WITH numbered AS (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "project_id" ORDER BY "created_at" ASC, "id" ASC) AS rn
  FROM "project_requirements"
)
UPDATE "project_requirements" r
SET "code_number" = numbered.rn
FROM numbered
WHERE r."id" = numbered."id";--> statement-breakpoint
UPDATE "projects" p
SET "next_requirement_number" = COALESCE(
  (SELECT MAX(r."code_number") + 1 FROM "project_requirements" r WHERE r."project_id" = p."id"),
  1
);--> statement-breakpoint
ALTER TABLE "project_requirements" ALTER COLUMN "code_number" SET NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "project_requirements_project_code_unique" ON "project_requirements" USING btree ("project_id","code_number");--> statement-breakpoint
ALTER TABLE "project_requirements" ADD CONSTRAINT "project_requirements_code_number_positive" CHECK ("project_requirements"."code_number" >= 1);--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_next_requirement_number_positive" CHECK ("projects"."next_requirement_number" >= 1);
