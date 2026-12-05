CREATE TABLE "members"."entitlement_access_reconciliations" (
	"entitlement_id" uuid PRIMARY KEY NOT NULL,
	"record_version" integer NOT NULL,
	"account_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"entitlement_version" integer NOT NULL,
	"status" text NOT NULL,
	"expires_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"original_snapshot_hash" text NOT NULL,
	"access_revision" bigint NOT NULL,
	"access_snapshot_hash" text NOT NULL,
	"state_hash" text NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL,
	CONSTRAINT "entitlement_access_reconciliation_state" CHECK (("members"."entitlement_access_reconciliations"."record_version"=1 and "members"."entitlement_access_reconciliations"."source_kind" in ('payment','subscription') and "members"."entitlement_access_reconciliations"."status" in ('active','revoked','expired','pending') and "members"."entitlement_access_reconciliations"."entitlement_version">=0 and "members"."entitlement_access_reconciliations"."access_revision" between 1 and 9007199254740991) is true),
	CONSTRAINT "entitlement_access_reconciliation_hashes" CHECK (("members"."entitlement_access_reconciliations"."original_snapshot_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_reconciliations"."access_snapshot_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_reconciliations"."state_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "entitlement_access_reconciliation_dates" CHECK (isfinite("members"."entitlement_access_reconciliations"."recorded_at") and "members"."entitlement_access_reconciliations"."recorded_at">='0100-01-01'::timestamptz and "members"."entitlement_access_reconciliations"."recorded_at"<'10000-01-01'::timestamptz and date_trunc('milliseconds',"members"."entitlement_access_reconciliations"."recorded_at")="members"."entitlement_access_reconciliations"."recorded_at"
    and ("members"."entitlement_access_reconciliations"."expires_at" is null or (isfinite("members"."entitlement_access_reconciliations"."expires_at") and "members"."entitlement_access_reconciliations"."expires_at">='0100-01-01'::timestamptz and "members"."entitlement_access_reconciliations"."expires_at"<'10000-01-01'::timestamptz and date_trunc('milliseconds',"members"."entitlement_access_reconciliations"."expires_at")="members"."entitlement_access_reconciliations"."expires_at"))
    and ("members"."entitlement_access_reconciliations"."revoked_at" is null or (isfinite("members"."entitlement_access_reconciliations"."revoked_at") and "members"."entitlement_access_reconciliations"."revoked_at">='0100-01-01'::timestamptz and "members"."entitlement_access_reconciliations"."revoked_at"<'10000-01-01'::timestamptz and date_trunc('milliseconds',"members"."entitlement_access_reconciliations"."revoked_at")="members"."entitlement_access_reconciliations"."revoked_at")))
);
--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_reconciliations" ADD CONSTRAINT "entitlement_access_reconciliation_entitlement_fk" FOREIGN KEY ("entitlement_id") REFERENCES "members"."entitlements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_reconciliations" ADD CONSTRAINT "entitlement_access_reconciliation_head_fk" FOREIGN KEY ("entitlement_id","access_revision","access_snapshot_hash") REFERENCES "members"."entitlement_access_heads"("entitlement_id","revision","snapshot_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "entitlement_access_reconciliation_account_idx" ON "members"."entitlement_access_reconciliations" USING btree ("account_id","entitlement_id");