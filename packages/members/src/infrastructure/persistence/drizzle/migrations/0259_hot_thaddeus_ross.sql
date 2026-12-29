CREATE TABLE "members"."activity_measurements" (
	"activity_id" uuid NOT NULL,
	"revision_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"step_id" uuid NOT NULL,
	"stage" text NOT NULL,
	"day" date NOT NULL,
	"after_completion" boolean NOT NULL,
	"rounds" integer NOT NULL,
	"correct_rounds" integer NOT NULL,
	"first_try_rounds" integer NOT NULL,
	"seconds" integer NOT NULL,
	"time_reports" integer NOT NULL,
	CONSTRAINT "activity_measurements_pk" PRIMARY KEY("revision_id","variant_id","step_id","day","after_completion"),
	CONSTRAINT "activity_measurements_counts_check" CHECK ("members"."activity_measurements"."first_try_rounds" >= 0 and "members"."activity_measurements"."first_try_rounds" <= "members"."activity_measurements"."correct_rounds" and "members"."activity_measurements"."correct_rounds" <= "members"."activity_measurements"."rounds" and "members"."activity_measurements"."seconds" >= 0 and "members"."activity_measurements"."time_reports" >= 0),
	CONSTRAINT "activity_measurements_stage_check" CHECK ("members"."activity_measurements"."stage" in ('explore', 'create', 'test', 'play', 'close'))
);
--> statement-breakpoint
CREATE INDEX "activity_measurements_activity_idx" ON "members"."activity_measurements" USING btree ("activity_id","day");