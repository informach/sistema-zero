CREATE SCHEMA "ai";
--> statement-breakpoint
CREATE TABLE "ai"."calls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"use" varchar(32) NOT NULL,
	"consumer" varchar(32) NOT NULL,
	"funding" varchar(8) NOT NULL,
	"provider" varchar(16) NOT NULL,
	"model" varchar(160) NOT NULL,
	"status" varchar(12) NOT NULL,
	"estimate_micro_usd" bigint NOT NULL,
	"actual_micro_usd" bigint,
	"estimated" boolean DEFAULT false NOT NULL,
	"input_tokens" integer,
	"output_tokens" integer,
	"generation_id" varchar(128),
	"reason" varchar(24),
	"duration_ms" integer,
	"expires_at" timestamp with time zone NOT NULL,
	"settled_at" timestamp with time zone,
	CONSTRAINT "calls_status_ck" CHECK ("ai"."calls"."status" in ('reserved', 'confirmed', 'uncertain', 'rejected')),
	CONSTRAINT "calls_funding_ck" CHECK ("ai"."calls"."funding" in ('platform', 'family')),
	CONSTRAINT "calls_provider_ck" CHECK ("ai"."calls"."provider" in ('openai', 'anthropic', 'openrouter')),
	CONSTRAINT "calls_estimate_ck" CHECK ("ai"."calls"."estimate_micro_usd" >= 0 and "ai"."calls"."estimate_micro_usd" <= 1000000000),
	CONSTRAINT "calls_actual_ck" CHECK ("ai"."calls"."actual_micro_usd" is null or ("ai"."calls"."actual_micro_usd" >= 0 and "ai"."calls"."actual_micro_usd" <= 1000000000))
);
--> statement-breakpoint
CREATE TABLE "ai"."provider_pauses" (
	"provider" varchar(16) PRIMARY KEY NOT NULL,
	"until" timestamp with time zone NOT NULL,
	"reason" varchar(16) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "provider_pauses_reason_ck" CHECK ("ai"."provider_pauses"."reason" in ('quota', 'auth'))
);
--> statement-breakpoint
CREATE TABLE "ai"."settings" (
	"id" smallint PRIMARY KEY NOT NULL,
	"document" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" varchar(120),
	CONSTRAINT "settings_single_row_ck" CHECK ("ai"."settings"."id" = 1)
);
--> statement-breakpoint
CREATE INDEX "calls_provider_created_idx" ON "ai"."calls" USING btree ("provider","created_at");--> statement-breakpoint
CREATE INDEX "calls_reserved_idx" ON "ai"."calls" USING btree ("expires_at") WHERE "ai"."calls"."status" = 'reserved';