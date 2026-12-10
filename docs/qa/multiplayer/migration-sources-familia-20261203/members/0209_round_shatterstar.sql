CREATE TABLE "members"."independent_entitlement_access_heads" (
	"entitlement_id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"grant_hash" text NOT NULL,
	"definition_hash" text NOT NULL,
	"normalizer_version" integer NOT NULL,
	"normalizer_hash" text NOT NULL,
	"admin_version" integer NOT NULL,
	"entitlement_version" integer NOT NULL,
	"status" text NOT NULL,
	"expires_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"normalized_at" timestamp with time zone NOT NULL,
	CONSTRAINT "independent_access_versions" CHECK (("members"."independent_entitlement_access_heads"."normalizer_version">=1 and "members"."independent_entitlement_access_heads"."admin_version">=0 and "members"."independent_entitlement_access_heads"."entitlement_version">="members"."independent_entitlement_access_heads"."admin_version" and "members"."independent_entitlement_access_heads"."status" in ('active','revoked','expired','pending')) is true),
	CONSTRAINT "independent_access_hashes" CHECK (("members"."independent_entitlement_access_heads"."grant_hash" ~ '^[a-f0-9]{64}$' and "members"."independent_entitlement_access_heads"."definition_hash" ~ '^[a-f0-9]{64}$' and "members"."independent_entitlement_access_heads"."normalizer_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "independent_access_dates" CHECK (isfinite("members"."independent_entitlement_access_heads"."normalized_at") and "members"."independent_entitlement_access_heads"."normalized_at">='0100-01-01'::timestamptz and "members"."independent_entitlement_access_heads"."normalized_at"<'10000-01-01'::timestamptz and date_trunc('milliseconds',"members"."independent_entitlement_access_heads"."normalized_at")="members"."independent_entitlement_access_heads"."normalized_at"
    and ("members"."independent_entitlement_access_heads"."expires_at" is null or (isfinite("members"."independent_entitlement_access_heads"."expires_at") and "members"."independent_entitlement_access_heads"."expires_at">='0100-01-01'::timestamptz and "members"."independent_entitlement_access_heads"."expires_at"<'10000-01-01'::timestamptz and date_trunc('milliseconds',"members"."independent_entitlement_access_heads"."expires_at")="members"."independent_entitlement_access_heads"."expires_at"))
    and ("members"."independent_entitlement_access_heads"."revoked_at" is null or (isfinite("members"."independent_entitlement_access_heads"."revoked_at") and "members"."independent_entitlement_access_heads"."revoked_at">='0100-01-01'::timestamptz and "members"."independent_entitlement_access_heads"."revoked_at"<'10000-01-01'::timestamptz and date_trunc('milliseconds',"members"."independent_entitlement_access_heads"."revoked_at")="members"."independent_entitlement_access_heads"."revoked_at")))
);
--> statement-breakpoint
CREATE TABLE "members"."independent_entitlement_grants" (
	"entitlement_id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"record_hash" text NOT NULL,
	"record" jsonb NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL,
	CONSTRAINT "independent_grant_identity_uq" UNIQUE("entitlement_id","record_hash"),
	CONSTRAINT "independent_grant_hash" CHECK ("members"."independent_entitlement_grants"."record_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "independent_grant_body" CHECK ((jsonb_typeof("members"."independent_entitlement_grants"."record")='object' and "members"."independent_entitlement_grants"."record"->'version'='1'::jsonb and octet_length("members"."independent_entitlement_grants"."record"::text)<=32768) is true),
	CONSTRAINT "independent_grant_date" CHECK (isfinite("members"."independent_entitlement_grants"."recorded_at") and "members"."independent_entitlement_grants"."recorded_at">='0100-01-01'::timestamptz and "members"."independent_entitlement_grants"."recorded_at"<'10000-01-01'::timestamptz and date_trunc('milliseconds',"members"."independent_entitlement_grants"."recorded_at")="members"."independent_entitlement_grants"."recorded_at")
);
--> statement-breakpoint
ALTER TABLE "members"."independent_entitlement_access_heads" ADD CONSTRAINT "independent_access_original_fk" FOREIGN KEY ("entitlement_id","grant_hash") REFERENCES "members"."independent_entitlement_grants"("entitlement_id","record_hash") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."independent_entitlement_access_heads" ADD CONSTRAINT "independent_access_definition_fk" FOREIGN KEY ("definition_hash") REFERENCES "members"."entitlement_access_definitions"("definition_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."independent_entitlement_grants" ADD CONSTRAINT "independent_grant_entitlement_fk" FOREIGN KEY ("entitlement_id") REFERENCES "members"."entitlements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "independent_access_owner_idx" ON "members"."independent_entitlement_access_heads" USING btree ("account_id","entitlement_id");--> statement-breakpoint
CREATE INDEX "independent_grant_owner_idx" ON "members"."independent_entitlement_grants" USING btree ("account_id","entitlement_id");