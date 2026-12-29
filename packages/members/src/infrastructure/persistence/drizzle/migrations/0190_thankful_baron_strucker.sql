CREATE TABLE "members"."learning_conversation_messages" (
	"id" uuid PRIMARY KEY NOT NULL,
	"sequence" integer NOT NULL,
	"conversation_id" uuid NOT NULL,
	"author_role" "members"."teacher_message_role" NOT NULL,
	"author_id" uuid,
	"author_name" text,
	"body" varchar(8000) NOT NULL,
	"spoken" boolean NOT NULL,
	"help_context" jsonb,
	"request" jsonb,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "learning_conversation_messages_sequence_check" CHECK ("members"."learning_conversation_messages"."sequence">0)
);
--> statement-breakpoint
CREATE TABLE "members"."learning_conversation_staff_reads" (
	"conversation_id" uuid NOT NULL,
	"staff_user_id" uuid NOT NULL,
	"read_at" timestamp with time zone NOT NULL,
	"read_sequence" integer NOT NULL,
	CONSTRAINT "learning_conversation_staff_reads_conversation_id_staff_user_id_pk" PRIMARY KEY("conversation_id","staff_user_id"),
	CONSTRAINT "learning_conversation_staff_reads_sequence_check" CHECK ("members"."learning_conversation_staff_reads"."read_sequence">=0)
);
--> statement-breakpoint
CREATE TABLE "members"."learning_conversations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"audience" "members"."course_audience" NOT NULL,
	"scope_key" varchar(200) NOT NULL,
	"context_type" "members"."teacher_thread_context" NOT NULL,
	"context_ref" varchar(500),
	"broadcast_id" uuid,
	"workflow_status" text NOT NULL,
	"last_message_sequence" integer NOT NULL,
	"student_read_sequence" integer NOT NULL,
	"course_id" uuid,
	"lesson_id" uuid,
	"title" text,
	"last_message_at" timestamp with time zone NOT NULL,
	"student_last_read_at" timestamp with time zone,
	"teacher_last_read_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "learning_conversations_subject_check" CHECK ("members"."learning_conversations"."subject_kind" in ('adult_account','learner_profile') and ("members"."learning_conversations"."subject_kind"<>'adult_account' or "members"."learning_conversations"."creator_account_snapshot_id"="members"."learning_conversations"."subject_id") and ("members"."learning_conversations"."subject_kind"<>'learner_profile' or "members"."learning_conversations"."audience"='kids')),
	CONSTRAINT "learning_conversations_context_check" CHECK (("members"."learning_conversations"."context_type"='general' and "members"."learning_conversations"."context_ref" is null) or ("members"."learning_conversations"."context_type"<>'general' and "members"."learning_conversations"."context_ref" is not null and length("members"."learning_conversations"."context_ref")>0)),
	CONSTRAINT "learning_conversations_scope_check" CHECK ("members"."learning_conversations"."scope_key" ~ '^[a-z0-9][a-z0-9:._/-]*$'),
	CONSTRAINT "learning_conversations_workflow_check" CHECK ("members"."learning_conversations"."workflow_status" in ('waiting_teacher','waiting_student','resolved')),
	CONSTRAINT "learning_conversations_sequence_check" CHECK ("members"."learning_conversations"."last_message_sequence">=0 and "members"."learning_conversations"."student_read_sequence">=0 and "members"."learning_conversations"."student_read_sequence"<="members"."learning_conversations"."last_message_sequence")
);
--> statement-breakpoint
ALTER TABLE "members"."learning_conversation_messages" ADD CONSTRAINT "learning_conversation_messages_conversation_id_learning_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "members"."learning_conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_conversation_staff_reads" ADD CONSTRAINT "learning_conversation_staff_reads_conversation_id_learning_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "members"."learning_conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "learning_conversation_messages_sequence_uq" ON "members"."learning_conversation_messages" USING btree ("conversation_id","sequence");--> statement-breakpoint
CREATE INDEX "learning_conversation_messages_role_idx" ON "members"."learning_conversation_messages" USING btree ("conversation_id","author_role","sequence");--> statement-breakpoint
CREATE INDEX "learning_conversation_staff_reads_staff_idx" ON "members"."learning_conversation_staff_reads" USING btree ("staff_user_id","read_at");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_conversations_context_uq" ON "members"."learning_conversations" USING btree ("subject_kind","subject_id","audience","scope_key","context_type","context_ref") WHERE "members"."learning_conversations"."context_type"<>'general';--> statement-breakpoint
CREATE INDEX "learning_conversations_subject_latest_idx" ON "members"."learning_conversations" USING btree ("subject_kind","subject_id","audience","last_message_at");--> statement-breakpoint
CREATE INDEX "learning_conversations_latest_idx" ON "members"."learning_conversations" USING btree ("last_message_at");