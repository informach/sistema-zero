CREATE TABLE "helpdesk"."team_hours" (
	"user_id" uuid NOT NULL,
	"user_name" text NOT NULL,
	"week_start" date NOT NULL,
	"front" text NOT NULL,
	"hours_tenths" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "team_hours_user_id_week_start_front_pk" PRIMARY KEY("user_id","week_start","front"),
	CONSTRAINT "team_hours_monday_ck" CHECK (extract(isodow from "helpdesk"."team_hours"."week_start") = 1),
	CONSTRAINT "team_hours_front_ck" CHECK ("helpdesk"."team_hours"."front" in ('caixa', 'conteudo', 'gravacao', 'familias', 'gestao', 'outros')),
	CONSTRAINT "team_hours_tenths_ck" CHECK ("helpdesk"."team_hours"."hours_tenths" between 0 and 600)
);
--> statement-breakpoint
CREATE INDEX "team_hours_week_idx" ON "helpdesk"."team_hours" USING btree ("week_start");