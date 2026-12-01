ALTER TABLE "project_questions" DROP CONSTRAINT "project_questions_open_only";--> statement-breakpoint
ALTER TABLE "project_questions" ADD COLUMN "answer" text;--> statement-breakpoint
ALTER TABLE "project_questions" ADD COLUMN "resolved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "project_questions" ADD CONSTRAINT "project_questions_resolution_state_valid" CHECK ((
    ("project_questions"."status" = 'open' AND "project_questions"."answer" IS NULL AND "project_questions"."resolved_at" IS NULL)
    OR
    ("project_questions"."status" = 'resolved' AND "project_questions"."answer" IS NOT NULL AND "project_questions"."answer" ~ '[^[:space:]]' AND "project_questions"."resolved_at" IS NOT NULL)
  ));