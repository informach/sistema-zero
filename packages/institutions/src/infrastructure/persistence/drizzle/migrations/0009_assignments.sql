CREATE TABLE "institutions"."assignment_recipients" (
	"assignment_id" uuid NOT NULL,
	"institution_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"enrollment_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assignment_recipients_pk" PRIMARY KEY("assignment_id","profile_id")
);
--> statement-breakpoint
CREATE TABLE "institutions"."assignment_results" (
	"assignment_id" uuid NOT NULL,
	"institution_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"cutoff_at" timestamp with time zone NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"lessons_total" smallint NOT NULL,
	"lessons_done" smallint NOT NULL,
	"objectives_total" smallint NOT NULL,
	"objectives_passed" smallint NOT NULL,
	"quizzes_total" smallint NOT NULL,
	"quizzes_passed" smallint NOT NULL,
	"quiz_best_score" smallint,
	"verifications" integer NOT NULL,
	"lessons_done_at" timestamp with time zone,
	"objectives_met_at" timestamp with time zone,
	"did_lessons" boolean NOT NULL,
	"met_objectives" boolean,
	"on_time" boolean,
	"done_before_start" boolean NOT NULL,
	"grade" numeric(3, 1),
	CONSTRAINT "assignment_results_pk" PRIMARY KEY("assignment_id","profile_id"),
	CONSTRAINT "assignment_results_counts_check" CHECK ("institutions"."assignment_results"."lessons_done" between 0 and "institutions"."assignment_results"."lessons_total" and "institutions"."assignment_results"."objectives_passed" between 0 and "institutions"."assignment_results"."objectives_total" and "institutions"."assignment_results"."quizzes_passed" between 0 and "institutions"."assignment_results"."quizzes_total" and "institutions"."assignment_results"."verifications" >= 0),
	CONSTRAINT "assignment_results_quiz_score_check" CHECK (("institutions"."assignment_results"."quiz_best_score" is null) = ("institutions"."assignment_results"."quizzes_total" = 0) and ("institutions"."assignment_results"."quiz_best_score" is null or "institutions"."assignment_results"."quiz_best_score" between 0 and 100)),
	CONSTRAINT "assignment_results_grade_check" CHECK ("institutions"."assignment_results"."grade" is null or "institutions"."assignment_results"."grade" between 0 and 10),
	CONSTRAINT "assignment_results_did_lessons_check" CHECK ("institutions"."assignment_results"."did_lessons" = ("institutions"."assignment_results"."lessons_total" > 0 and "institutions"."assignment_results"."lessons_done" = "institutions"."assignment_results"."lessons_total")),
	CONSTRAINT "assignment_results_met_objectives_check" CHECK (("institutions"."assignment_results"."met_objectives" is null) = ("institutions"."assignment_results"."objectives_total" = 0)),
	CONSTRAINT "assignment_results_dates_check" CHECK (("institutions"."assignment_results"."lessons_done_at" is null or "institutions"."assignment_results"."did_lessons") and ("institutions"."assignment_results"."objectives_met_at" is null or "institutions"."assignment_results"."met_objectives" = true))
);
--> statement-breakpoint
CREATE TABLE "institutions"."assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"status" text DEFAULT 'rascunho' NOT NULL,
	"ended_reason" text,
	"request_id" uuid,
	"created_by" uuid NOT NULL,
	"created_by_name" varchar(160),
	"created_by_role" text NOT NULL,
	"lesson_set_id" uuid NOT NULL,
	"lesson_set_title" varchar(120) NOT NULL,
	"course_id" uuid NOT NULL,
	"course_title" varchar(160) NOT NULL,
	"lesson_ids" uuid[] NOT NULL,
	"lessons" jsonb NOT NULL,
	"draft_profile_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"plan_profile_id" uuid,
	"starts_at" timestamp with time zone,
	"due_at" timestamp with time zone,
	"passed_at" timestamp with time zone,
	"accept_late" boolean DEFAULT true NOT NULL,
	"grading" boolean DEFAULT false NOT NULL,
	"objective" varchar(120),
	"weekly_lessons" smallint,
	"review_on" date,
	"focus_skills" text[] DEFAULT '{}'::text[] NOT NULL,
	"ended_at" timestamp with time zone,
	"ended_by" uuid,
	"results_recorded_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"result_attempts" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assignments_id_institution_uq" UNIQUE("id","institution_id"),
	CONSTRAINT "assignments_kind_check" CHECK ("institutions"."assignments"."kind" in ('tarefa','plano')),
	CONSTRAINT "assignments_status_check" CHECK ("institutions"."assignments"."status" in ('rascunho','ativa','encerrada')),
	CONSTRAINT "assignments_ended_reason_check" CHECK ("institutions"."assignments"."ended_reason" is null or "institutions"."assignments"."ended_reason" in ('encerrada','descartada')),
	CONSTRAINT "assignments_created_by_role_check" CHECK ("institutions"."assignments"."created_by_role" in ('gestao','coordenacao','professor','profissional')),
	CONSTRAINT "assignments_lesson_ids_check" CHECK (cardinality("institutions"."assignments"."lesson_ids") between 1 and 12),
	CONSTRAINT "assignments_plan_profile_check" CHECK (("institutions"."assignments"."kind" = 'plano') = ("institutions"."assignments"."plan_profile_id" is not null)),
	CONSTRAINT "assignments_plan_check" CHECK ("institutions"."assignments"."kind" <> 'plano' or ("institutions"."assignments"."due_at" is null and "institutions"."assignments"."grading" = false and "institutions"."assignments"."accept_late" = false)),
	CONSTRAINT "assignments_task_check" CHECK ("institutions"."assignments"."kind" <> 'tarefa' or ("institutions"."assignments"."objective" is null and "institutions"."assignments"."weekly_lessons" is null and "institutions"."assignments"."review_on" is null and cardinality("institutions"."assignments"."focus_skills") = 0)),
	CONSTRAINT "assignments_objective_check" CHECK ("institutions"."assignments"."objective" is null or (char_length("institutions"."assignments"."objective") between 3 and 120 and "institutions"."assignments"."objective" = btrim("institutions"."assignments"."objective"))),
	CONSTRAINT "assignments_weekly_lessons_check" CHECK ("institutions"."assignments"."weekly_lessons" is null or "institutions"."assignments"."weekly_lessons" between 1 and 7),
	CONSTRAINT "assignments_focus_skills_check" CHECK (cardinality("institutions"."assignments"."focus_skills") <= 3 and "institutions"."assignments"."focus_skills" <@ array['planejar','dividir','passos','testar','persistir','criar']::text[]),
	CONSTRAINT "assignments_due_check" CHECK ("institutions"."assignments"."due_at" is null or "institutions"."assignments"."starts_at" is null or "institutions"."assignments"."due_at" > "institutions"."assignments"."starts_at"),
	CONSTRAINT "assignments_draft_check" CHECK ("institutions"."assignments"."status" <> 'rascunho' or "institutions"."assignments"."passed_at" is null),
	CONSTRAINT "assignments_active_check" CHECK ("institutions"."assignments"."status" <> 'ativa' or ("institutions"."assignments"."passed_at" is not null and "institutions"."assignments"."starts_at" is not null)),
	CONSTRAINT "assignments_draft_profiles_check" CHECK ((cardinality("institutions"."assignments"."draft_profile_ids") = 0 or "institutions"."assignments"."status" = 'rascunho') and cardinality("institutions"."assignments"."draft_profile_ids") <= 60),
	CONSTRAINT "assignments_ended_at_check" CHECK (("institutions"."assignments"."status" = 'encerrada') = ("institutions"."assignments"."ended_at" is not null)),
	CONSTRAINT "assignments_ended_reason_presence_check" CHECK (("institutions"."assignments"."status" = 'encerrada') = ("institutions"."assignments"."ended_reason" is not null)),
	CONSTRAINT "assignments_closed_check" CHECK ("institutions"."assignments"."closed_at" is null or "institutions"."assignments"."results_recorded_at" is not null),
	CONSTRAINT "assignments_result_attempts_check" CHECK ("institutions"."assignments"."result_attempts" >= 0)
);
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_recipients" ADD CONSTRAINT "assignment_recipients_assignment_fk" FOREIGN KEY ("assignment_id","institution_id") REFERENCES "institutions"."assignments"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."assignment_recipients" ADD CONSTRAINT "assignment_recipients_enrollment_fk" FOREIGN KEY ("enrollment_id","institution_id") REFERENCES "institutions"."enrollments"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."assignment_results" ADD CONSTRAINT "assignment_results_assignment_fk" FOREIGN KEY ("assignment_id","institution_id") REFERENCES "institutions"."assignments"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."assignment_results" ADD CONSTRAINT "assignment_results_recipient_fk" FOREIGN KEY ("assignment_id","profile_id") REFERENCES "institutions"."assignment_recipients"("assignment_id","profile_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."assignments" ADD CONSTRAINT "assignments_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "assignment_recipients_profile_idx" ON "institutions"."assignment_recipients" USING btree ("institution_id","profile_id");--> statement-breakpoint
CREATE UNIQUE INDEX "assignments_request_uq" ON "institutions"."assignments" USING btree ("institution_id","request_id") WHERE "institutions"."assignments"."request_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "assignments_open_plan_uq" ON "institutions"."assignments" USING btree ("institution_id","plan_profile_id") WHERE "institutions"."assignments"."kind" = 'plano' and "institutions"."assignments"."status" in ('rascunho','ativa');--> statement-breakpoint
CREATE INDEX "assignments_institution_idx" ON "institutions"."assignments" USING btree ("institution_id","created_at");--> statement-breakpoint
CREATE INDEX "assignments_cycle_idx" ON "institutions"."assignments" USING btree ("status","due_at") WHERE "institutions"."assignments"."results_recorded_at" is null;