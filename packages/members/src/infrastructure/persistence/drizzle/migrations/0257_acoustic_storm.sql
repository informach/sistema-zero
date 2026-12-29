CREATE TABLE "members"."activity_demo_private_objects" (
	"id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"demo_id" uuid NOT NULL,
	"step_id" uuid NOT NULL,
	"sha256" text NOT NULL,
	"storage_key" text NOT NULL,
	"issued_at" timestamp (6) with time zone NOT NULL,
	"committed_at" timestamp (6) with time zone,
	"operation_id" uuid,
	"intent_hash" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"claim_token" uuid,
	"claimed_at" timestamp (6) with time zone,
	"lease_until" timestamp (6) with time zone,
	"not_before" timestamp (6) with time zone NOT NULL,
	"completed_at" timestamp (6) with time zone,
	"tombstone_sha256" text,
	"tombstone_etag" text,
	CONSTRAINT "demo_private_object_key_uq" UNIQUE("storage_key"),
	CONSTRAINT "demo_private_object_key_ck" CHECK ("members"."activity_demo_private_objects"."storage_key"=concat('activity-demos/v2/',"members"."activity_demo_private_objects"."account_id"::text,'/',"members"."activity_demo_private_objects"."demo_id"::text,'/',"members"."activity_demo_private_objects"."id"::text,'/',"members"."activity_demo_private_objects"."step_id"::text,'/',"members"."activity_demo_private_objects"."sha256",'.json') and "members"."activity_demo_private_objects"."sha256" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "demo_private_object_state_ck" CHECK ("members"."activity_demo_private_objects"."attempts">=0 and ("members"."activity_demo_private_objects"."operation_id" is null)=("members"."activity_demo_private_objects"."intent_hash" is null) and ("members"."activity_demo_private_objects"."claim_token" is null)=("members"."activity_demo_private_objects"."claimed_at" is null) and ("members"."activity_demo_private_objects"."claim_token" is null)=("members"."activity_demo_private_objects"."lease_until" is null) and ("members"."activity_demo_private_objects"."completed_at" is null)=("members"."activity_demo_private_objects"."tombstone_sha256" is null) and ("members"."activity_demo_private_objects"."completed_at" is null)=("members"."activity_demo_private_objects"."tombstone_etag" is null) and ("members"."activity_demo_private_objects"."attempts"=0 or "members"."activity_demo_private_objects"."operation_id" is not null) and ("members"."activity_demo_private_objects"."completed_at" is null or "members"."activity_demo_private_objects"."attempts">0))
);
--> statement-breakpoint
CREATE TABLE "members"."activity_demo_private_operations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid,
	"kind" text NOT NULL,
	"request_hash" text NOT NULL,
	"manifest_hash" text NOT NULL,
	"manifest" jsonb NOT NULL,
	"emission_evidence" jsonb,
	"state" text NOT NULL,
	"legacy_hold" integer DEFAULT 0 NOT NULL,
	"sql_record" jsonb,
	"sql_removed_at" timestamp (6) with time zone NOT NULL,
	"confirmed_at" timestamp (6) with time zone,
	CONSTRAINT "demo_private_operation_owner_uq" UNIQUE("id","account_id"),
	CONSTRAINT "demo_private_operation_kind_ck" CHECK ("members"."activity_demo_private_operations"."kind" in ('emission_cut','adult_removal','legacy_account','retention') and ("members"."activity_demo_private_operations"."kind"='emission_cut')=("members"."activity_demo_private_operations"."account_id" is null) and ("members"."activity_demo_private_operations"."kind"='emission_cut')=("members"."activity_demo_private_operations"."emission_evidence" is not null) and ("members"."activity_demo_private_operations"."kind"<>'emission_cut' or ("members"."activity_demo_private_operations"."id"='d36c047e-1b55-4e88-b8d3-b77e44d8a777'::uuid and "members"."activity_demo_private_operations"."state"='confirmed' and "members"."activity_demo_private_operations"."manifest"='[]'::jsonb))),
	CONSTRAINT "demo_private_operation_state_ck" CHECK ("members"."activity_demo_private_operations"."state" in ('private_pending','confirmed') and ("members"."activity_demo_private_operations"."state"='confirmed')=("members"."activity_demo_private_operations"."confirmed_at" is not null) and "members"."activity_demo_private_operations"."legacy_hold">=0 and ("members"."activity_demo_private_operations"."state"<>'confirmed' or "members"."activity_demo_private_operations"."legacy_hold"=0)),
	CONSTRAINT "demo_private_operation_hash_ck" CHECK ("members"."activity_demo_private_operations"."request_hash" ~ '^[0-9a-f]{64}$' and "members"."activity_demo_private_operations"."manifest_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "members"."activity_demo_private_objects" ADD CONSTRAINT "demo_private_object_operation_owner_fk" FOREIGN KEY ("operation_id","account_id") REFERENCES "members"."activity_demo_private_operations"("id","account_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "demo_private_object_owner_idx" ON "members"."activity_demo_private_objects" USING btree ("account_id","demo_id");--> statement-breakpoint
CREATE INDEX "demo_private_object_queue_idx" ON "members"."activity_demo_private_objects" USING btree ("not_before","id");