CREATE TABLE "members"."financial_entitlement_source_heads" (
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"consumer_id" text NOT NULL,
	"source_version" bigint NOT NULL,
	"event_id" uuid NOT NULL,
	"snapshot_hash" text NOT NULL,
	"input_hash" text NOT NULL,
	"contract_hash" text NOT NULL,
	"snapshot" jsonb NOT NULL,
	"source_observed_at" timestamp with time zone NOT NULL,
	"deletion_fenced_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "financial_entitlement_source_heads_source_kind_source_id_pk" PRIMARY KEY("source_kind","source_id"),
	CONSTRAINT "financial_entitlement_source_identity" CHECK ("members"."financial_entitlement_source_heads"."source_kind" in ('payment','subscription') and length("members"."financial_entitlement_source_heads"."consumer_id") between 1 and 1024 and "members"."financial_entitlement_source_heads"."source_version" between 1 and 9007199254740991),
	CONSTRAINT "financial_entitlement_source_hashes" CHECK ("members"."financial_entitlement_source_heads"."snapshot_hash" ~ '^[a-f0-9]{64}$' and "members"."financial_entitlement_source_heads"."input_hash" ~ '^[a-f0-9]{64}$' and "members"."financial_entitlement_source_heads"."contract_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "financial_entitlement_source_snapshot" CHECK ((jsonb_typeof("members"."financial_entitlement_source_heads"."snapshot")='object' and "members"."financial_entitlement_source_heads"."snapshot"->'version'='1'::jsonb and octet_length("members"."financial_entitlement_source_heads"."snapshot"::text)<=3145728) is true),
	CONSTRAINT "financial_entitlement_source_dates" CHECK (isfinite("members"."financial_entitlement_source_heads"."source_observed_at") and isfinite("members"."financial_entitlement_source_heads"."created_at") and isfinite("members"."financial_entitlement_source_heads"."updated_at") and ("members"."financial_entitlement_source_heads"."deletion_fenced_at" is null or isfinite("members"."financial_entitlement_source_heads"."deletion_fenced_at")))
);
--> statement-breakpoint
ALTER TABLE "members"."financial_entitlement_source_heads" ADD CONSTRAINT "financial_entitlement_source_heads_event_id_hosting_inbox_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "members"."hosting_inbox"("event_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "financial_entitlement_source_account_idx" ON "members"."financial_entitlement_source_heads" USING btree ("account_id");