CREATE TABLE "payments"."entitlement_source_heads" (
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"source_version" bigint NOT NULL,
	"consumer_id" text NOT NULL,
	"content_hash" text NOT NULL,
	"snapshot_hash" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "entitlement_source_heads_source_kind_source_id_pk" PRIMARY KEY("source_kind","source_id"),
	CONSTRAINT "entitlement_source_head_version" CHECK ("payments"."entitlement_source_heads"."source_version" between 1 and 9007199254740991),
	CONSTRAINT "entitlement_source_head_hashes" CHECK ("payments"."entitlement_source_heads"."content_hash" ~ '^[a-f0-9]{64}$' and "payments"."entitlement_source_heads"."snapshot_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE TABLE "payments"."entitlement_source_snapshots" (
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"source_version" bigint NOT NULL,
	"consumer_id" text NOT NULL,
	"event_id" uuid NOT NULL,
	"content_hash" text NOT NULL,
	"snapshot_hash" text NOT NULL,
	"body" jsonb NOT NULL,
	"captured_at" timestamp with time zone NOT NULL,
	CONSTRAINT "entitlement_source_snapshots_source_kind_source_id_source_version_pk" PRIMARY KEY("source_kind","source_id","source_version"),
	CONSTRAINT "entitlement_source_snapshots_event_id_unique" UNIQUE("event_id"),
	CONSTRAINT "entitlement_source_snapshot_kind" CHECK ("payments"."entitlement_source_snapshots"."source_kind" in ('payment','subscription')),
	CONSTRAINT "entitlement_source_snapshot_version" CHECK ("payments"."entitlement_source_snapshots"."source_version" between 1 and 9007199254740991),
	CONSTRAINT "entitlement_source_snapshot_hashes" CHECK ("payments"."entitlement_source_snapshots"."content_hash" ~ '^[a-f0-9]{64}$' and "payments"."entitlement_source_snapshots"."snapshot_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "entitlement_source_snapshot_body" CHECK ((jsonb_typeof("payments"."entitlement_source_snapshots"."body")='object' and "payments"."entitlement_source_snapshots"."body"->'version'='1'::jsonb and octet_length("payments"."entitlement_source_snapshots"."body"::text)<=3145728) is true),
	CONSTRAINT "entitlement_source_snapshot_time" CHECK (isfinite("payments"."entitlement_source_snapshots"."captured_at"))
);
--> statement-breakpoint
ALTER TABLE "payments"."entitlement_source_heads" ADD CONSTRAINT "entitlement_source_heads_source_kind_source_id_source_version_entitlement_source_snapshots_source_kind_source_id_source_version_fk" FOREIGN KEY ("source_kind","source_id","source_version") REFERENCES "payments"."entitlement_source_snapshots"("source_kind","source_id","source_version") ON DELETE no action ON UPDATE no action;