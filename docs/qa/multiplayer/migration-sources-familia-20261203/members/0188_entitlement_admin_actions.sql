CREATE TABLE "members"."entitlement_admin_actions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"entitlement_id" uuid NOT NULL,
	"owner_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"source_kind" text NOT NULL,
	"source_id" text NOT NULL,
	"previous_version" integer NOT NULL,
	"resulting_version" integer NOT NULL,
	"action" text NOT NULL,
	"effective_at" timestamp with time zone NOT NULL,
	"previous_status" text NOT NULL,
	"previous_expires_at" timestamp with time zone,
	"previous_revoked_at" timestamp with time zone,
	"resulting_status" text NOT NULL,
	"resulting_expires_at" timestamp with time zone,
	"resulting_revoked_at" timestamp with time zone,
	"snapshot_hash" text NOT NULL,
	"payload_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "entitlement_admin_action_version_uq" UNIQUE("entitlement_id","resulting_version"),
	CONSTRAINT "entitlement_admin_action_identity" CHECK ("members"."entitlement_admin_actions"."source_kind" in ('payment','subscription','manual') and length("members"."entitlement_admin_actions"."source_id") between 1 and 4096 and "members"."entitlement_admin_actions"."action" in ('revoke','expire','extend')),
	CONSTRAINT "entitlement_admin_action_versions" CHECK ("members"."entitlement_admin_actions"."previous_version" >= 0 and "members"."entitlement_admin_actions"."resulting_version"::bigint="members"."entitlement_admin_actions"."previous_version"::bigint+1),
	CONSTRAINT "entitlement_admin_action_status" CHECK ("members"."entitlement_admin_actions"."previous_status" in ('active','revoked','expired','pending') and "members"."entitlement_admin_actions"."resulting_status" in ('active','revoked','expired','pending')),
	CONSTRAINT "entitlement_admin_action_hashes" CHECK ("members"."entitlement_admin_actions"."snapshot_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_admin_actions"."payload_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "entitlement_admin_action_dates" CHECK (isfinite("members"."entitlement_admin_actions"."effective_at") and isfinite("members"."entitlement_admin_actions"."created_at") and ("members"."entitlement_admin_actions"."previous_expires_at" is null or isfinite("members"."entitlement_admin_actions"."previous_expires_at")) and ("members"."entitlement_admin_actions"."previous_revoked_at" is null or isfinite("members"."entitlement_admin_actions"."previous_revoked_at")) and ("members"."entitlement_admin_actions"."resulting_expires_at" is null or isfinite("members"."entitlement_admin_actions"."resulting_expires_at")) and ("members"."entitlement_admin_actions"."resulting_revoked_at" is null or isfinite("members"."entitlement_admin_actions"."resulting_revoked_at")))
);
--> statement-breakpoint
CREATE INDEX "entitlement_admin_action_owner_idx" ON "members"."entitlement_admin_actions" USING btree ("owner_id","effective_at");--> statement-breakpoint
CREATE INDEX "entitlement_admin_action_source_idx" ON "members"."entitlement_admin_actions" USING btree ("source_kind","source_id");