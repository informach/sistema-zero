CREATE TABLE "members"."activity_attempt_objects" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_kind" text NOT NULL,
	"owner_id" uuid NOT NULL,
	"writer_profile_id" uuid NOT NULL,
	"step_id" uuid NOT NULL,
	"sha256" text NOT NULL,
	"storage_key" text NOT NULL,
	"issued_at" timestamp (6) with time zone NOT NULL,
	"committed_at" timestamp (6) with time zone,
	"retire_reason" text,
	"intent_hash" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"claim_token" uuid,
	"claimed_at" timestamp (6) with time zone,
	"lease_until" timestamp (6) with time zone,
	"not_before" timestamp (6) with time zone NOT NULL,
	"completed_at" timestamp (6) with time zone,
	"tombstone_sha256" text,
	"tombstone_etag" text,
	CONSTRAINT "attempt_object_key_uq" UNIQUE("storage_key"),
	CONSTRAINT "attempt_object_key_ck" CHECK ("members"."activity_attempt_objects"."storage_key"=concat('activity-attempts/v2/',"members"."activity_attempt_objects"."owner_id"::text,'/',"members"."activity_attempt_objects"."id"::text,'/',"members"."activity_attempt_objects"."step_id"::text,'/',"members"."activity_attempt_objects"."sha256",'.json') and "members"."activity_attempt_objects"."sha256" ~ '^[0-9a-f]{64}$' and "members"."activity_attempt_objects"."owner_kind" in ('attempt','shared')),
	CONSTRAINT "attempt_object_state_ck" CHECK ("members"."activity_attempt_objects"."attempts">=0 and ("members"."activity_attempt_objects"."retire_reason" is null)=("members"."activity_attempt_objects"."intent_hash" is null) and ("members"."activity_attempt_objects"."retire_reason" is null or "members"."activity_attempt_objects"."retire_reason" in ('abandoned','removal')) and ("members"."activity_attempt_objects"."claim_token" is null)=("members"."activity_attempt_objects"."claimed_at" is null) and ("members"."activity_attempt_objects"."claim_token" is null)=("members"."activity_attempt_objects"."lease_until" is null) and ("members"."activity_attempt_objects"."completed_at" is null)=("members"."activity_attempt_objects"."tombstone_sha256" is null) and ("members"."activity_attempt_objects"."completed_at" is null)=("members"."activity_attempt_objects"."tombstone_etag" is null) and ("members"."activity_attempt_objects"."attempts"=0 or "members"."activity_attempt_objects"."retire_reason" is not null) and ("members"."activity_attempt_objects"."completed_at" is null or "members"."activity_attempt_objects"."attempts">0))
);
--> statement-breakpoint
CREATE INDEX "attempt_object_owner_idx" ON "members"."activity_attempt_objects" USING btree ("owner_kind","owner_id");--> statement-breakpoint
CREATE INDEX "attempt_object_abandon_idx" ON "members"."activity_attempt_objects" USING btree ("issued_at","id") WHERE "members"."activity_attempt_objects"."committed_at" is null and "members"."activity_attempt_objects"."retire_reason" is null;--> statement-breakpoint
CREATE INDEX "attempt_object_queue_idx" ON "members"."activity_attempt_objects" USING btree ("not_before","id") WHERE "members"."activity_attempt_objects"."retire_reason" is not null and "members"."activity_attempt_objects"."completed_at" is null;