CREATE TABLE "helpdesk"."weekly_agreements" (
	"id" uuid PRIMARY KEY NOT NULL,
	"week_start" date NOT NULL,
	"text" text NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"owner_name" text NOT NULL,
	"due_on" date,
	"state" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_by_name" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_by" uuid NOT NULL,
	"updated_by_name" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "weekly_agreements_monday_ck" CHECK (extract(isodow from "helpdesk"."weekly_agreements"."week_start") = 1),
	CONSTRAINT "weekly_agreements_text_ck" CHECK (char_length("helpdesk"."weekly_agreements"."text") between 3 and 300),
	CONSTRAINT "weekly_agreements_state_ck" CHECK ("helpdesk"."weekly_agreements"."state" in ('aberto', 'feito', 'cancelado'))
);
--> statement-breakpoint
CREATE TABLE "helpdesk"."weekly_learnings" (
	"id" uuid PRIMARY KEY NOT NULL,
	"week_start" date NOT NULL,
	"text" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_by_name" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "weekly_learnings_monday_ck" CHECK (extract(isodow from "helpdesk"."weekly_learnings"."week_start") = 1),
	CONSTRAINT "weekly_learnings_text_ck" CHECK (char_length("helpdesk"."weekly_learnings"."text") between 3 and 500)
);
--> statement-breakpoint
CREATE TABLE "helpdesk"."weekly_reviews" (
	"week_start" date PRIMARY KEY NOT NULL,
	"signals" jsonb NOT NULL,
	"closed_by" uuid NOT NULL,
	"closed_by_name" text NOT NULL,
	"closed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "weekly_reviews_monday_ck" CHECK (extract(isodow from "helpdesk"."weekly_reviews"."week_start") = 1),
	CONSTRAINT "weekly_reviews_signals_ck" CHECK (jsonb_typeof("helpdesk"."weekly_reviews"."signals") = 'object')
);
--> statement-breakpoint
CREATE INDEX "weekly_agreements_week_idx" ON "helpdesk"."weekly_agreements" USING btree ("week_start");--> statement-breakpoint
CREATE INDEX "weekly_agreements_open_idx" ON "helpdesk"."weekly_agreements" USING btree ("state","week_start");--> statement-breakpoint
CREATE INDEX "weekly_learnings_week_idx" ON "helpdesk"."weekly_learnings" USING btree ("week_start");