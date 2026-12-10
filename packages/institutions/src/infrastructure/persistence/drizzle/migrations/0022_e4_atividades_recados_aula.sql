CREATE TABLE "institutions"."assignment_instructions" (
	"assignment_id" uuid NOT NULL,
	"institution_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"body" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assignment_instructions_pk" PRIMARY KEY("assignment_id","version"),
	CONSTRAINT "assignment_instructions_version_check" CHECK ("institutions"."assignment_instructions"."version" >= 1),
	CONSTRAINT "assignment_instructions_body_check" CHECK (char_length("institutions"."assignment_instructions"."body") between 1 and 2000)
);
--> statement-breakpoint
CREATE TABLE "institutions"."assignment_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"thread_id" uuid NOT NULL,
	"author_kind" text NOT NULL,
	"author_user_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_by_student_at" timestamp with time zone,
	"read_by_teacher_at" timestamp with time zone,
	CONSTRAINT "assignment_messages_author_kind_check" CHECK ("institutions"."assignment_messages"."author_kind" in ('professor','aluno')),
	CONSTRAINT "assignment_messages_body_check" CHECK (char_length("institutions"."assignment_messages"."body") between 1 and 2000),
	CONSTRAINT "assignment_messages_read_check" CHECK (("institutions"."assignment_messages"."read_by_student_at" is null or "institutions"."assignment_messages"."author_kind" = 'professor') and ("institutions"."assignment_messages"."read_by_teacher_at" is null or "institutions"."assignment_messages"."author_kind" = 'aluno'))
);
--> statement-breakpoint
CREATE TABLE "institutions"."assignment_students" (
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"assignment_id" uuid NOT NULL,
	"institution_id" uuid NOT NULL,
	"class_enrollment_id" uuid NOT NULL,
	"content_revision_id" uuid NOT NULL,
	"instruction_version" integer NOT NULL,
	"seen_instruction_version" integer,
	"first_opened_at" timestamp with time zone,
	"late_join" boolean DEFAULT false NOT NULL,
	"added_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assignment_students_pk" PRIMARY KEY("assignment_id","class_enrollment_id"),
	CONSTRAINT "assignment_students_id_uq" UNIQUE("id"),
	CONSTRAINT "assignment_students_target_uq" UNIQUE("assignment_id","class_enrollment_id","institution_id"),
	CONSTRAINT "assignment_students_versions_check" CHECK ("institutions"."assignment_students"."instruction_version" >= 0 and ("institutions"."assignment_students"."seen_instruction_version" is null or "institutions"."assignment_students"."seen_instruction_version" >= 0)),
	CONSTRAINT "assignment_students_opened_check" CHECK (("institutions"."assignment_students"."seen_instruction_version" is null) = ("institutions"."assignment_students"."first_opened_at" is null))
);
--> statement-breakpoint
CREATE TABLE "institutions"."assignment_threads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"assignment_id" uuid NOT NULL,
	"class_enrollment_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assignment_threads_id_institution_uq" UNIQUE("id","institution_id"),
	CONSTRAINT "assignment_threads_target_uq" UNIQUE("assignment_id","class_enrollment_id")
);
--> statement-breakpoint
CREATE TABLE "institutions"."class_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"class_id" uuid NOT NULL,
	"assignment_id" uuid,
	"opened_by" uuid NOT NULL,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closes_at" timestamp with time zone NOT NULL,
	"closed_at" timestamp with time zone,
	"closed_by" uuid,
	"zappy_window" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "class_sessions_closes_check" CHECK ("institutions"."class_sessions"."closes_at" > "institutions"."class_sessions"."opened_at" and "institutions"."class_sessions"."closes_at" <= "institutions"."class_sessions"."opened_at" + interval '240 minutes'),
	CONSTRAINT "class_sessions_closed_check" CHECK ("institutions"."class_sessions"."closed_at" is null or "institutions"."class_sessions"."closed_at" >= "institutions"."class_sessions"."opened_at"),
	CONSTRAINT "class_sessions_zappy_check" CHECK ("institutions"."class_sessions"."closed_at" is null or "institutions"."class_sessions"."zappy_window" = false)
);
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_instructions" ADD CONSTRAINT "assignment_instructions_assignment_fk" FOREIGN KEY ("assignment_id","institution_id") REFERENCES "institutions"."assignments"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."assignment_messages" ADD CONSTRAINT "assignment_messages_thread_fk" FOREIGN KEY ("thread_id","institution_id") REFERENCES "institutions"."assignment_threads"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."assignment_students" ADD CONSTRAINT "assignment_students_assignment_fk" FOREIGN KEY ("assignment_id","institution_id") REFERENCES "institutions"."assignments"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."assignment_students" ADD CONSTRAINT "assignment_students_enrollment_fk" FOREIGN KEY ("class_enrollment_id","institution_id") REFERENCES "institutions"."class_enrollments"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."assignment_threads" ADD CONSTRAINT "assignment_threads_student_fk" FOREIGN KEY ("assignment_id","class_enrollment_id","institution_id") REFERENCES "institutions"."assignment_students"("assignment_id","class_enrollment_id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."class_sessions" ADD CONSTRAINT "class_sessions_class_fk" FOREIGN KEY ("class_id","institution_id") REFERENCES "institutions"."classes"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."class_sessions" ADD CONSTRAINT "class_sessions_assignment_fk" FOREIGN KEY ("assignment_id","institution_id") REFERENCES "institutions"."assignments"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "assignment_messages_thread_idx" ON "institutions"."assignment_messages" USING btree ("thread_id","created_at");--> statement-breakpoint
CREATE INDEX "assignment_students_enrollment_idx" ON "institutions"."assignment_students" USING btree ("institution_id","class_enrollment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "class_sessions_open_uq" ON "institutions"."class_sessions" USING btree ("class_id") WHERE "institutions"."class_sessions"."closed_at" is null;--> statement-breakpoint
CREATE INDEX "class_sessions_class_idx" ON "institutions"."class_sessions" USING btree ("institution_id","class_id","opened_at");