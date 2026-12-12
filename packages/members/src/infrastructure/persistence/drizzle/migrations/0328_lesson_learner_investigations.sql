CREATE TABLE "members"."lesson_learner_investigations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"section_id" uuid,
	"caso" text NOT NULL,
	"esperava" text NOT NULL,
	"hipotese" text NOT NULL,
	"rotulo" text NOT NULL,
	"mudanca" text NOT NULL,
	"resultado" text NOT NULL,
	"estado" text NOT NULL,
	"spoken" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "lesson_learner_investigations_rotulo_check" CHECK ("members"."lesson_learner_investigations"."rotulo" in ('sei', 'suponho', 'vou-verificar')),
	CONSTRAINT "lesson_learner_investigations_estado_check" CHECK ("members"."lesson_learner_investigations"."estado" in ('aberta', 'confirmada', 'ainda-nao')),
	CONSTRAINT "lesson_learner_investigations_text_check" CHECK (char_length("members"."lesson_learner_investigations"."hipotese") between 1 and 280 and char_length("members"."lesson_learner_investigations"."caso") <= 280 and char_length("members"."lesson_learner_investigations"."esperava") <= 280 and char_length("members"."lesson_learner_investigations"."mudanca") <= 280 and char_length("members"."lesson_learner_investigations"."resultado") <= 280)
);
--> statement-breakpoint
ALTER TABLE "members"."lesson_learner_notes" DROP CONSTRAINT "lesson_learner_notes_kind_check";--> statement-breakpoint
ALTER TABLE "members"."lesson_learner_investigations" ADD CONSTRAINT "lesson_learner_investigations_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "members"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lesson_learner_investigations_recent_idx" ON "members"."lesson_learner_investigations" USING btree ("profile_id","updated_at");--> statement-breakpoint
ALTER TABLE "members"."lesson_learner_notes" ADD CONSTRAINT "lesson_learner_notes_kind_check" CHECK ("members"."lesson_learner_notes"."kind" in ('reflexao', 'previsao', 'aprendi', 'aprendi_sei', 'aprendi_suponho', 'aprendi_verificar'));