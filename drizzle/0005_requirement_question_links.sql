CREATE TABLE "project_requirement_questions" (
	"project_id" uuid NOT NULL,
	"requirement_id" integer NOT NULL,
	"question_id" uuid NOT NULL,
	CONSTRAINT "project_requirement_questions_pk" PRIMARY KEY("project_id","requirement_id","question_id")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "project_requirements_project_id_id_unique" ON "project_requirements" USING btree ("project_id","id");
--> statement-breakpoint
ALTER TABLE "project_requirement_questions" ADD CONSTRAINT "project_requirement_questions_requirement_fk" FOREIGN KEY ("project_id","requirement_id") REFERENCES "public"."project_requirements"("project_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_requirement_questions" ADD CONSTRAINT "project_requirement_questions_question_fk" FOREIGN KEY ("project_id","question_id") REFERENCES "public"."project_questions"("project_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
