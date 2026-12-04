CREATE TABLE "members"."lesson_question_group_messages" (
	"group_id" uuid NOT NULL,
	"message_id" uuid NOT NULL,
	CONSTRAINT "lesson_question_group_messages_group_id_message_id_pk" PRIMARY KEY("group_id","message_id")
);
--> statement-breakpoint
CREATE TABLE "members"."lesson_question_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"course_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"subject" text NOT NULL,
	"start_second" integer,
	"end_second" integer,
	"decision" text,
	"decided_by_user_id" uuid,
	"decided_by_name" text,
	"decided_at" timestamp with time zone,
	"editorial_item_id" uuid,
	"created_by_user_id" uuid NOT NULL,
	"created_by_name" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_question_groups_subject_check" CHECK (char_length("members"."lesson_question_groups"."subject") between 3 and 200),
	CONSTRAINT "lesson_question_groups_window_check" CHECK (("members"."lesson_question_groups"."start_second" is null) = ("members"."lesson_question_groups"."end_second" is null) and ("members"."lesson_question_groups"."start_second" is null or ("members"."lesson_question_groups"."start_second" between 0 and 86400 and "members"."lesson_question_groups"."end_second" between "members"."lesson_question_groups"."start_second" and 86400))),
	CONSTRAINT "lesson_question_groups_decision_check" CHECK (("members"."lesson_question_groups"."decision" is null and "members"."lesson_question_groups"."decided_at" is null and "members"."lesson_question_groups"."decided_by_user_id" is null and "members"."lesson_question_groups"."decided_by_name" is null) or ("members"."lesson_question_groups"."decision" in ('explicacao','correcao','sem_mudanca') and "members"."lesson_question_groups"."decided_at" is not null and "members"."lesson_question_groups"."decided_by_user_id" is not null and "members"."lesson_question_groups"."decided_by_name" is not null)),
	CONSTRAINT "lesson_question_groups_version_check" CHECK ("members"."lesson_question_groups"."version" >= 1)
);
--> statement-breakpoint
ALTER TABLE "members"."learning_conversation_messages" ADD COLUMN "video_second" integer;--> statement-breakpoint
ALTER TABLE "members"."lesson_question_group_messages" ADD CONSTRAINT "lesson_question_group_messages_group_id_lesson_question_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "members"."lesson_question_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."lesson_question_group_messages" ADD CONSTRAINT "lesson_question_group_messages_message_id_learning_conversation_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "members"."learning_conversation_messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."lesson_question_groups" ADD CONSTRAINT "lesson_question_groups_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "members"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."lesson_question_groups" ADD CONSTRAINT "lesson_question_groups_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "members"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."lesson_question_groups" ADD CONSTRAINT "lesson_question_groups_editorial_item_id_editorial_items_id_fk" FOREIGN KEY ("editorial_item_id") REFERENCES "members"."editorial_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lesson_question_group_messages_message_uq" ON "members"."lesson_question_group_messages" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "lesson_question_groups_lesson_idx" ON "members"."lesson_question_groups" USING btree ("lesson_id","created_at");