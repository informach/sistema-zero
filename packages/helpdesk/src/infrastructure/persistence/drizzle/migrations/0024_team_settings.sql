CREATE TABLE "helpdesk"."team_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"usd_brl_rate_cents" integer NOT NULL,
	"updated_by" uuid NOT NULL,
	"updated_by_name" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "team_settings_key_ck" CHECK ("helpdesk"."team_settings"."key" = 'equipe'),
	CONSTRAINT "team_settings_rate_ck" CHECK ("helpdesk"."team_settings"."usd_brl_rate_cents" between 100 and 5000)
);
