CREATE TABLE "members"."entitlement_access_heads" (
	"entitlement_id" uuid NOT NULL,
	"revision" bigint NOT NULL,
	"event_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"financial_version" bigint NOT NULL,
	"financial_input_hash" text NOT NULL,
	"original_snapshot_hash" text NOT NULL,
	"contract_hash" text NOT NULL,
	"binding_hash" text NOT NULL,
	"dependency_hash" text NOT NULL,
	"content_hash" text NOT NULL,
	"snapshot_hash" text NOT NULL,
	"licensed_definition_hash" text NOT NULL,
	"manual_definition_hash" text,
	"admin_version" bigint,
	"course_policy_version" bigint,
	"normalizer_version" integer NOT NULL,
	"normalizer_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "entitlement_access_heads_entitlement_id_pk" PRIMARY KEY("entitlement_id"),
	CONSTRAINT "entitlement_access_head_versions" CHECK ("members"."entitlement_access_heads"."revision" between 1 and 9007199254740991 and "members"."entitlement_access_heads"."financial_version" between 1 and 9007199254740991 and ("members"."entitlement_access_heads"."admin_version" is null or "members"."entitlement_access_heads"."admin_version" between 0 and 9007199254740991) and ("members"."entitlement_access_heads"."course_policy_version" is null or "members"."entitlement_access_heads"."course_policy_version" between 0 and 9007199254740991) and "members"."entitlement_access_heads"."normalizer_version">0),
	CONSTRAINT "entitlement_access_head_identity" CHECK ("members"."entitlement_access_heads"."source_kind" in ('payment','subscription')),
	CONSTRAINT "entitlement_access_head_hashes" CHECK ("members"."entitlement_access_heads"."financial_input_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."original_snapshot_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."contract_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."binding_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."dependency_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."content_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."snapshot_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."normalizer_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "entitlement_access_head_dates" CHECK (isfinite("members"."entitlement_access_heads"."created_at") and isfinite("members"."entitlement_access_heads"."updated_at") and "members"."entitlement_access_heads"."created_at">='0100-01-01'::timestamptz and "members"."entitlement_access_heads"."updated_at"<'10000-01-01'::timestamptz and "members"."entitlement_access_heads"."updated_at">="members"."entitlement_access_heads"."created_at")
);
--> statement-breakpoint
CREATE TABLE "members"."entitlement_access_snapshots" (
	"entitlement_id" uuid NOT NULL,
	"revision" bigint NOT NULL,
	"event_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"financial_version" bigint NOT NULL,
	"financial_input_hash" text NOT NULL,
	"original_snapshot_hash" text NOT NULL,
	"contract_hash" text NOT NULL,
	"binding_hash" text NOT NULL,
	"dependency_hash" text NOT NULL,
	"content_hash" text NOT NULL,
	"snapshot_hash" text NOT NULL,
	"licensed_definition_hash" text NOT NULL,
	"manual_definition_hash" text,
	"admin_version" bigint,
	"course_policy_version" bigint,
	"normalizer_version" integer NOT NULL,
	"normalizer_hash" text NOT NULL,
	"snapshot" jsonb NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL,
	CONSTRAINT "entitlement_access_snapshots_entitlement_id_revision_pk" PRIMARY KEY("entitlement_id","revision"),
	CONSTRAINT "entitlement_access_snapshot_event_uq" UNIQUE("event_id"),
	CONSTRAINT "entitlement_access_snapshot_proof_uq" UNIQUE("entitlement_id","revision","snapshot_hash"),
	CONSTRAINT "entitlement_access_snapshot_versions" CHECK ("members"."entitlement_access_snapshots"."revision" between 1 and 9007199254740991 and "members"."entitlement_access_snapshots"."financial_version" between 1 and 9007199254740991 and ("members"."entitlement_access_snapshots"."admin_version" is null or "members"."entitlement_access_snapshots"."admin_version" between 0 and 9007199254740991) and ("members"."entitlement_access_snapshots"."course_policy_version" is null or "members"."entitlement_access_snapshots"."course_policy_version" between 0 and 9007199254740991) and "members"."entitlement_access_snapshots"."normalizer_version">0),
	CONSTRAINT "entitlement_access_snapshot_identity" CHECK ("members"."entitlement_access_snapshots"."source_kind" in ('payment','subscription')),
	CONSTRAINT "entitlement_access_snapshot_hashes" CHECK ("members"."entitlement_access_snapshots"."financial_input_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_snapshots"."original_snapshot_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_snapshots"."contract_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_snapshots"."binding_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_snapshots"."dependency_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_snapshots"."content_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_snapshots"."snapshot_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_snapshots"."normalizer_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "entitlement_access_snapshot_body" CHECK ((jsonb_typeof("members"."entitlement_access_snapshots"."snapshot")='object' and octet_length("members"."entitlement_access_snapshots"."snapshot"::text)<=16384 and "members"."entitlement_access_snapshots"."snapshot"->'version'='1'::jsonb and "members"."entitlement_access_snapshots"."snapshot"->'revision'=to_jsonb("members"."entitlement_access_snapshots"."revision") and "members"."entitlement_access_snapshots"."snapshot"->>'eventId'="members"."entitlement_access_snapshots"."event_id"::text and "members"."entitlement_access_snapshots"."snapshot"->>'snapshotHash'="members"."entitlement_access_snapshots"."snapshot_hash") is true),
	CONSTRAINT "entitlement_access_snapshot_date" CHECK (isfinite("members"."entitlement_access_snapshots"."recorded_at") and "members"."entitlement_access_snapshots"."recorded_at">='0100-01-01'::timestamptz and "members"."entitlement_access_snapshots"."recorded_at"<'10000-01-01'::timestamptz)
);
--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_heads" ADD CONSTRAINT "entitlement_access_heads_licensed_definition_hash_entitlement_access_definitions_definition_hash_fk" FOREIGN KEY ("licensed_definition_hash") REFERENCES "members"."entitlement_access_definitions"("definition_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_heads" ADD CONSTRAINT "entitlement_access_heads_manual_definition_hash_entitlement_access_definitions_definition_hash_fk" FOREIGN KEY ("manual_definition_hash") REFERENCES "members"."entitlement_access_definitions"("definition_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_heads" ADD CONSTRAINT "entitlement_access_head_entitlement_fk" FOREIGN KEY ("entitlement_id") REFERENCES "members"."entitlements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_heads" ADD CONSTRAINT "entitlement_access_head_snapshot_fk" FOREIGN KEY ("entitlement_id","revision","snapshot_hash") REFERENCES "members"."entitlement_access_snapshots"("entitlement_id","revision","snapshot_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_heads" ADD CONSTRAINT "entitlement_access_head_current_financial_fk" FOREIGN KEY ("source_kind","source_id","financial_version","financial_input_hash") REFERENCES "members"."financial_entitlement_source_heads"("source_kind","source_id","source_version","input_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_snapshots" ADD CONSTRAINT "entitlement_access_snapshots_licensed_definition_hash_entitlement_access_definitions_definition_hash_fk" FOREIGN KEY ("licensed_definition_hash") REFERENCES "members"."entitlement_access_definitions"("definition_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_snapshots" ADD CONSTRAINT "entitlement_access_snapshots_manual_definition_hash_entitlement_access_definitions_definition_hash_fk" FOREIGN KEY ("manual_definition_hash") REFERENCES "members"."entitlement_access_definitions"("definition_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "entitlement_access_head_account_idx" ON "members"."entitlement_access_heads" USING btree ("account_id","entitlement_id");--> statement-breakpoint
CREATE INDEX "entitlement_access_head_source_idx" ON "members"."entitlement_access_heads" USING btree ("source_kind","source_id");--> statement-breakpoint
CREATE INDEX "entitlement_access_snapshot_account_idx" ON "members"."entitlement_access_snapshots" USING btree ("account_id","recorded_at");