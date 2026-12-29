CREATE TABLE "members"."access_decision_audit" (
	"id" uuid PRIMARY KEY NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"resource" jsonb NOT NULL,
	"action" text NOT NULL,
	"decision" jsonb NOT NULL,
	"decided_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members"."access_grant_sources" (
	"kind" text NOT NULL,
	"id" uuid NOT NULL,
	"version" integer NOT NULL,
	"state" text NOT NULL,
	"beneficiary_kind" text NOT NULL,
	"beneficiary_id" uuid NOT NULL,
	"profile_capacity" integer,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "access_grant_sources_kind_id_pk" PRIMARY KEY("kind","id"),
	CONSTRAINT "access_sources_owner_uq" UNIQUE("kind","id","beneficiary_kind","beneficiary_id"),
	CONSTRAINT "access_sources_version_check" CHECK ("members"."access_grant_sources"."version" > 0),
	CONSTRAINT "access_sources_kind_check" CHECK ("members"."access_grant_sources"."kind" in ('purchase', 'scholarship', 'manual', 'legacy', 'work_continuity', 'institution_contract', 'institution_link')),
	CONSTRAINT "access_sources_state_check" CHECK ("members"."access_grant_sources"."state" in ('confirmed', 'revoked')),
	CONSTRAINT "access_sources_capacity_check" CHECK (("members"."access_grant_sources"."beneficiary_kind" = 'profile' and "members"."access_grant_sources"."profile_capacity" is null) or ("members"."access_grant_sources"."beneficiary_kind" in ('family', 'institution') and "members"."access_grant_sources"."profile_capacity" between 1 and 100000))
);
--> statement-breakpoint
CREATE TABLE "members"."access_grants" (
	"id" uuid PRIMARY KEY NOT NULL,
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"source_version" integer NOT NULL,
	"beneficiary_kind" text NOT NULL,
	"beneficiary_id" uuid NOT NULL,
	"resource" jsonb NOT NULL,
	"actions" jsonb NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"policy_version" text NOT NULL,
	"status" text NOT NULL,
	CONSTRAINT "access_grants_version_check" CHECK ("members"."access_grants"."source_version" > 0),
	CONSTRAINT "access_grants_state_check" CHECK ("members"."access_grants"."status" in ('active', 'revoked')),
	CONSTRAINT "access_grants_interval_check" CHECK ("members"."access_grants"."ends_at" is null or "members"."access_grants"."ends_at" > "members"."access_grants"."starts_at"),
	CONSTRAINT "access_grants_actions_check" CHECK (jsonb_typeof("members"."access_grants"."actions") = 'array' and jsonb_array_length("members"."access_grants"."actions") between 1 and 10),
	CONSTRAINT "access_grants_resource_check" CHECK (jsonb_typeof("members"."access_grants"."resource") = 'object' and "members"."access_grants"."resource"->>'kind' <> 'profile_native')
);
--> statement-breakpoint
CREATE TABLE "members"."access_rights_operations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"result_version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members"."profile_allocations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"beneficiary_kind" text NOT NULL,
	"beneficiary_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"state" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	CONSTRAINT "profile_allocations_owner_check" CHECK ("members"."profile_allocations"."beneficiary_kind" in ('family', 'institution')),
	CONSTRAINT "profile_allocations_state_check" CHECK (("members"."profile_allocations"."state" = 'active' and "members"."profile_allocations"."ends_at" is null) or ("members"."profile_allocations"."state" = 'ended' and "members"."profile_allocations"."ends_at" is not null)),
	CONSTRAINT "profile_allocations_version_check" CHECK ("members"."profile_allocations"."version" > 0),
	CONSTRAINT "profile_allocations_interval_check" CHECK ("members"."profile_allocations"."ends_at" is null or "members"."profile_allocations"."ends_at" >= "members"."profile_allocations"."starts_at")
);
--> statement-breakpoint
ALTER TABLE "members"."access_grants" ADD CONSTRAINT "access_grants_source_owner_fk" FOREIGN KEY ("source_kind","source_id","beneficiary_kind","beneficiary_id") REFERENCES "members"."access_grant_sources"("kind","id","beneficiary_kind","beneficiary_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."profile_allocations" ADD CONSTRAINT "profile_allocations_source_owner_fk" FOREIGN KEY ("source_kind","source_id","beneficiary_kind","beneficiary_id") REFERENCES "members"."access_grant_sources"("kind","id","beneficiary_kind","beneficiary_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "access_decision_audit_profile_idx" ON "members"."access_decision_audit" USING btree ("profile_id","decided_at");--> statement-breakpoint
CREATE INDEX "access_sources_beneficiary_idx" ON "members"."access_grant_sources" USING btree ("beneficiary_kind","beneficiary_id");--> statement-breakpoint
CREATE INDEX "access_grants_beneficiary_idx" ON "members"."access_grants" USING btree ("beneficiary_kind","beneficiary_id");--> statement-breakpoint
CREATE INDEX "access_grants_source_idx" ON "members"."access_grants" USING btree ("source_kind","source_id");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_allocations_active_uq" ON "members"."profile_allocations" USING btree ("source_kind","source_id","profile_id") WHERE "members"."profile_allocations"."state" = 'active';--> statement-breakpoint
CREATE INDEX "profile_allocations_profile_idx" ON "members"."profile_allocations" USING btree ("profile_id","state");