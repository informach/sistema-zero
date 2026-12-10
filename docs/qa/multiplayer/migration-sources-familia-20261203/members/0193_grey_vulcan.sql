CREATE TABLE "members"."studio_hosting_source_heads" (
	"source_kind" text NOT NULL,
	"source_id" text NOT NULL,
	"source_version" bigint NOT NULL,
	"event_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"beneficiary_profile_id" uuid,
	"definition_hash" text NOT NULL,
	"dependency_hash" text NOT NULL,
	"content_hash" text NOT NULL,
	"snapshot_hash" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "studio_hosting_source_heads_source_kind_source_id_pk" PRIMARY KEY("source_kind","source_id"),
	CONSTRAINT "studio_hosting_source_head_identity" CHECK (("members"."studio_hosting_source_heads"."source_kind" in ('purchase','subscription','manual','institution-license') and length("members"."studio_hosting_source_heads"."source_id") between 1 and 160 and "members"."studio_hosting_source_heads"."source_version" between 1 and 9007199254740991 and "members"."studio_hosting_source_heads"."status" in ('resolved','review')) is true),
	CONSTRAINT "studio_hosting_source_head_hashes" CHECK (("members"."studio_hosting_source_heads"."definition_hash" ~ '^[a-f0-9]{64}$' and "members"."studio_hosting_source_heads"."dependency_hash" ~ '^[a-f0-9]{64}$' and "members"."studio_hosting_source_heads"."content_hash" ~ '^[a-f0-9]{64}$' and "members"."studio_hosting_source_heads"."snapshot_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "studio_hosting_source_head_dates" CHECK ((isfinite("members"."studio_hosting_source_heads"."created_at") and isfinite("members"."studio_hosting_source_heads"."updated_at") and "members"."studio_hosting_source_heads"."updated_at">="members"."studio_hosting_source_heads"."created_at" and "members"."studio_hosting_source_heads"."created_at">='0100-01-01'::timestamptz and "members"."studio_hosting_source_heads"."updated_at"<'10000-01-01'::timestamptz) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."studio_hosting_source_snapshots" (
	"source_kind" text NOT NULL,
	"source_id" text NOT NULL,
	"source_version" bigint NOT NULL,
	"event_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"definition_hash" text NOT NULL,
	"dependency_hash" text NOT NULL,
	"content_hash" text NOT NULL,
	"snapshot_hash" text NOT NULL,
	"status" text NOT NULL,
	"snapshot" jsonb NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL,
	CONSTRAINT "studio_hosting_source_snapshots_source_kind_source_id_source_version_pk" PRIMARY KEY("source_kind","source_id","source_version"),
	CONSTRAINT "studio_hosting_source_event_uq" UNIQUE("event_id"),
	CONSTRAINT "studio_hosting_source_snapshot_identity" CHECK (("members"."studio_hosting_source_snapshots"."source_kind" in ('purchase','subscription','manual','institution-license') and length("members"."studio_hosting_source_snapshots"."source_id") between 1 and 160 and "members"."studio_hosting_source_snapshots"."source_version" between 1 and 9007199254740991) is true),
	CONSTRAINT "studio_hosting_source_snapshot_hashes" CHECK (("members"."studio_hosting_source_snapshots"."definition_hash" ~ '^[a-f0-9]{64}$' and "members"."studio_hosting_source_snapshots"."dependency_hash" ~ '^[a-f0-9]{64}$' and "members"."studio_hosting_source_snapshots"."content_hash" ~ '^[a-f0-9]{64}$' and "members"."studio_hosting_source_snapshots"."snapshot_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "studio_hosting_source_snapshot_body" CHECK ((
    jsonb_typeof("members"."studio_hosting_source_snapshots"."snapshot")='object' and octet_length("members"."studio_hosting_source_snapshots"."snapshot"::text)<=3145728
    and "members"."studio_hosting_source_snapshots"."snapshot"->'version'='1'::jsonb
    and "members"."studio_hosting_source_snapshots"."snapshot"->>'eventId'="members"."studio_hosting_source_snapshots"."event_id"::text
    and "members"."studio_hosting_source_snapshots"."snapshot"->'sourceVersion'=to_jsonb("members"."studio_hosting_source_snapshots"."source_version")
    and "members"."studio_hosting_source_snapshots"."snapshot"#>>'{definition,accountId}'="members"."studio_hosting_source_snapshots"."account_id"::text
    and "members"."studio_hosting_source_snapshots"."snapshot"#>>'{definition,source,kind}'="members"."studio_hosting_source_snapshots"."source_kind"
    and "members"."studio_hosting_source_snapshots"."snapshot"#>>'{definition,source,id}'="members"."studio_hosting_source_snapshots"."source_id"
    and "members"."studio_hosting_source_snapshots"."snapshot"->>'definitionHash'="members"."studio_hosting_source_snapshots"."definition_hash"
    and "members"."studio_hosting_source_snapshots"."snapshot"->>'dependencyHash'="members"."studio_hosting_source_snapshots"."dependency_hash"
    and "members"."studio_hosting_source_snapshots"."snapshot"->>'contentHash'="members"."studio_hosting_source_snapshots"."content_hash"
    and jsonb_typeof("members"."studio_hosting_source_snapshots"."snapshot"->'dependencies')='array' and jsonb_array_length("members"."studio_hosting_source_snapshots"."snapshot"->'dependencies') between 1 and 512
    and jsonb_typeof("members"."studio_hosting_source_snapshots"."snapshot"->'watermarks')='array' and jsonb_array_length("members"."studio_hosting_source_snapshots"."snapshot"->'watermarks') between 1 and 512
    and "members"."studio_hosting_source_snapshots"."snapshot"#>>'{resolution,status}'="members"."studio_hosting_source_snapshots"."status"
    and (("members"."studio_hosting_source_snapshots"."status"='resolved' and jsonb_typeof("members"."studio_hosting_source_snapshots"."snapshot"#>'{resolution,intervals}')='array'
      and jsonb_array_length("members"."studio_hosting_source_snapshots"."snapshot"#>'{resolution,intervals}')<=4096)
      or ("members"."studio_hosting_source_snapshots"."status"='review' and "members"."studio_hosting_source_snapshots"."snapshot"#>'{resolution,intervals}' is null
      and "members"."studio_hosting_source_snapshots"."snapshot"#>'{resolution,effectiveAt}' is null))
  ) is true),
	CONSTRAINT "studio_hosting_source_snapshot_date" CHECK ((isfinite("members"."studio_hosting_source_snapshots"."recorded_at") and "members"."studio_hosting_source_snapshots"."recorded_at">='0100-01-01'::timestamptz and "members"."studio_hosting_source_snapshots"."recorded_at"<'10000-01-01'::timestamptz) is true)
);
--> statement-breakpoint
ALTER TABLE "members"."studio_hosting_source_heads" ADD CONSTRAINT "studio_hosting_source_head_snapshot_fk" FOREIGN KEY ("source_kind","source_id","source_version") REFERENCES "members"."studio_hosting_source_snapshots"("source_kind","source_id","source_version") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "studio_hosting_source_head_account_idx" ON "members"."studio_hosting_source_heads" USING btree ("account_id","beneficiary_profile_id");--> statement-breakpoint
CREATE INDEX "studio_hosting_source_history_account_idx" ON "members"."studio_hosting_source_snapshots" USING btree ("account_id","recorded_at");