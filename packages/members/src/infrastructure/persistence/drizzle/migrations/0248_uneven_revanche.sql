CREATE TABLE "members"."purchase_source_periods" (
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"period_starts_at" timestamp with time zone NOT NULL,
	"period_ends_at" timestamp with time zone NOT NULL,
	"pricing_mode" text NOT NULL,
	"base_source_id" uuid,
	"additional_profiles" integer,
	"operation_id" uuid NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL,
	CONSTRAINT "purchase_source_periods_pk" PRIMARY KEY("source_kind","source_id","period_starts_at"),
	CONSTRAINT "purchase_source_periods_kind_check" CHECK ("members"."purchase_source_periods"."source_kind" = 'purchase'),
	CONSTRAINT "purchase_source_periods_interval_check" CHECK ("members"."purchase_source_periods"."period_ends_at" > "members"."purchase_source_periods"."period_starts_at"),
	CONSTRAINT "purchase_source_periods_mode_check" CHECK ("members"."purchase_source_periods"."pricing_mode" in ('one_time', 'subscription')),
	CONSTRAINT "purchase_source_periods_extra_check" CHECK (("members"."purchase_source_periods"."base_source_id" is null and "members"."purchase_source_periods"."additional_profiles" is null) or ("members"."purchase_source_periods"."base_source_id" is not null and "members"."purchase_source_periods"."base_source_id" <> "members"."purchase_source_periods"."source_id" and "members"."purchase_source_periods"."additional_profiles" between 1 and 100))
);
--> statement-breakpoint
ALTER TABLE "members"."purchase_source_periods" ADD CONSTRAINT "purchase_source_periods_source_fk" FOREIGN KEY ("source_kind","source_id") REFERENCES "members"."access_grant_sources"("kind","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "purchase_source_periods_base_idx" ON "members"."purchase_source_periods" USING btree ("base_source_id","period_ends_at");