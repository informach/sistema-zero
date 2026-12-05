CREATE TABLE "members"."hosting_inbox" (
	"event_id" uuid PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"aggregate_id" text NOT NULL,
	"source_version" bigint NOT NULL,
	"payload_hash" text NOT NULL,
	"received_at" timestamp with time zone NOT NULL,
	"processed_at" timestamp with time zone,
	"outcome" text,
	CONSTRAINT "hosting_inbox_source" CHECK (("members"."hosting_inbox"."source" ~ '^[a-z][a-z0-9.-]{0,47}$' and length("members"."hosting_inbox"."aggregate_id") between 1 and 160 and "members"."hosting_inbox"."source_version" between 1 and 9007199254740991) is true),
	CONSTRAINT "hosting_inbox_hash" CHECK (("members"."hosting_inbox"."payload_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "hosting_inbox_outcome" CHECK ((("members"."hosting_inbox"."processed_at" is null and "members"."hosting_inbox"."outcome" is null) or ("members"."hosting_inbox"."processed_at" is not null and "members"."hosting_inbox"."outcome" in ('applied','obsolete'))) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."hosting_outbox" (
	"event_id" uuid PRIMARY KEY NOT NULL,
	"aggregate_id" uuid NOT NULL,
	"aggregate_version" bigint NOT NULL,
	"kind" text NOT NULL,
	"payload" jsonb NOT NULL,
	"payload_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"available_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"lease_owner" uuid,
	"lease_until" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	CONSTRAINT "hosting_outbox_version" CHECK (("members"."hosting_outbox"."aggregate_version" between 1 and 9007199254740991) is true),
	CONSTRAINT "hosting_outbox_kind" CHECK (("members"."hosting_outbox"."kind" ~ '^[a-z][a-z0-9.-]{0,95}$') is true),
	CONSTRAINT "hosting_outbox_payload" CHECK ((jsonb_typeof("members"."hosting_outbox"."payload") = 'object' and octet_length("members"."hosting_outbox"."payload"::text) <= 65536 and "members"."hosting_outbox"."payload_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "hosting_outbox_attempts" CHECK (("members"."hosting_outbox"."attempts" between 0 and 2147483647) is true),
	CONSTRAINT "hosting_outbox_lease" CHECK ((("members"."hosting_outbox"."lease_owner" is null) = ("members"."hosting_outbox"."lease_until" is null)) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."studio_hosting_intervals" (
	"id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"source_kind" text NOT NULL,
	"source_id" text NOT NULL,
	"source_version" bigint NOT NULL,
	"capability" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"status" text NOT NULL,
	"revoked_at" timestamp with time zone,
	"evidence_hash" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "studio_hosting_interval_source_uq" UNIQUE("profile_id","source_kind","source_id","source_version","capability","starts_at"),
	CONSTRAINT "studio_hosting_interval_source" CHECK (("members"."studio_hosting_intervals"."source_kind" in ('purchase','subscription','manual','institution') and length("members"."studio_hosting_intervals"."source_id") between 1 and 160 and "members"."studio_hosting_intervals"."source_version" between 1 and 9007199254740991) is true),
	CONSTRAINT "studio_hosting_interval_capability" CHECK (("members"."studio_hosting_intervals"."capability" in ('single-player','multiplayer')) is true),
	CONSTRAINT "studio_hosting_interval_dates" CHECK (("members"."studio_hosting_intervals"."ends_at" is null or "members"."studio_hosting_intervals"."ends_at" > "members"."studio_hosting_intervals"."starts_at") is true),
	CONSTRAINT "studio_hosting_interval_status" CHECK ((("members"."studio_hosting_intervals"."status" = 'confirmed' and "members"."studio_hosting_intervals"."revoked_at" is null) or ("members"."studio_hosting_intervals"."status" = 'revoked' and "members"."studio_hosting_intervals"."revoked_at" is not null)) is true),
	CONSTRAINT "studio_hosting_interval_evidence" CHECK (("members"."studio_hosting_intervals"."evidence_hash" ~ '^[a-f0-9]{64}$') is true)
);
--> statement-breakpoint
CREATE TABLE "members"."studio_hosting_projection" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"policy_version" bigint NOT NULL,
	"rights_epoch" bigint NOT NULL,
	"single_player_allowed" boolean NOT NULL,
	"multiplayer_allowed" boolean NOT NULL,
	"single_player_end" timestamp with time zone,
	"multiplayer_end" timestamp with time zone,
	"recheck_at" timestamp with time zone NOT NULL,
	"interval_ids" uuid[] NOT NULL,
	"projection_hash" text NOT NULL,
	"deletion_fenced_at" timestamp with time zone,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "studio_hosting_projection_versions" CHECK (("members"."studio_hosting_projection"."policy_version" between 1 and 9007199254740991 and "members"."studio_hosting_projection"."rights_epoch" between 0 and 9007199254740991) is true),
	CONSTRAINT "studio_hosting_projection_fence" CHECK (("members"."studio_hosting_projection"."deletion_fenced_at" is null or (not "members"."studio_hosting_projection"."single_player_allowed" and not "members"."studio_hosting_projection"."multiplayer_allowed")) is true),
	CONSTRAINT "studio_hosting_projection_hash" CHECK (("members"."studio_hosting_projection"."projection_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "studio_hosting_projection_intervals" CHECK ((cardinality("members"."studio_hosting_projection"."interval_ids") <= 4096 and array_position("members"."studio_hosting_projection"."interval_ids",null) is null) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."studio_publication_bindings" (
	"publication_id" uuid NOT NULL,
	"revision" text NOT NULL,
	"account_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"audience" text NOT NULL,
	"ownership_version" bigint NOT NULL,
	"receipt_id" uuid NOT NULL,
	"receipt_hash" text NOT NULL,
	"space_kind" text NOT NULL,
	"space_id" uuid,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "studio_publication_bindings_publication_id_revision_pk" PRIMARY KEY("publication_id","revision"),
	CONSTRAINT "studio_publication_receipt_uq" UNIQUE("receipt_id"),
	CONSTRAINT "studio_publication_binding_version" CHECK (("members"."studio_publication_bindings"."ownership_version" between 1 and 9007199254740991) is true),
	CONSTRAINT "studio_publication_binding_revision" CHECK ((length("members"."studio_publication_bindings"."revision") between 1 and 160) is true),
	CONSTRAINT "studio_publication_binding_audience" CHECK (("members"."studio_publication_bindings"."audience" in ('kids','adult')) is true),
	CONSTRAINT "studio_publication_binding_receipt" CHECK (("members"."studio_publication_bindings"."receipt_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "studio_publication_binding_space" CHECK ((("members"."studio_publication_bindings"."space_kind" = 'public' and "members"."studio_publication_bindings"."space_id" is null) or ("members"."studio_publication_bindings"."space_kind" in ('family','institution') and "members"."studio_publication_bindings"."space_id" is not null)) is true)
);
--> statement-breakpoint
CREATE INDEX "hosting_inbox_aggregate_idx" ON "members"."hosting_inbox" USING btree ("source","aggregate_id","source_version");--> statement-breakpoint
CREATE INDEX "hosting_inbox_pending_idx" ON "members"."hosting_inbox" USING btree ("received_at") WHERE "members"."hosting_inbox"."processed_at" is null;--> statement-breakpoint
CREATE INDEX "hosting_outbox_ready_idx" ON "members"."hosting_outbox" USING btree ("available_at") WHERE "members"."hosting_outbox"."delivered_at" is null;--> statement-breakpoint
CREATE INDEX "hosting_outbox_lease_idx" ON "members"."hosting_outbox" USING btree ("lease_until") WHERE "members"."hosting_outbox"."delivered_at" is null;--> statement-breakpoint
CREATE INDEX "hosting_outbox_aggregate_idx" ON "members"."hosting_outbox" USING btree ("aggregate_id","aggregate_version");--> statement-breakpoint
CREATE INDEX "studio_hosting_interval_resolve_idx" ON "members"."studio_hosting_intervals" USING btree ("profile_id","capability","starts_at","ends_at");--> statement-breakpoint
CREATE INDEX "studio_hosting_interval_account_idx" ON "members"."studio_hosting_intervals" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "studio_hosting_interval_source_idx" ON "members"."studio_hosting_intervals" USING btree ("source_kind","source_id","source_version");--> statement-breakpoint
CREATE INDEX "studio_hosting_projection_account_idx" ON "members"."studio_hosting_projection" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "studio_hosting_projection_recheck_idx" ON "members"."studio_hosting_projection" USING btree ("recheck_at");--> statement-breakpoint
CREATE INDEX "studio_publication_binding_account_idx" ON "members"."studio_publication_bindings" USING btree ("account_id","profile_id");--> statement-breakpoint
CREATE INDEX "studio_publication_binding_profile_idx" ON "members"."studio_publication_bindings" USING btree ("profile_id","created_at");