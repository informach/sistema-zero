CREATE TABLE "members"."entitlement_access_definitions" (
	"definition_hash" text PRIMARY KEY NOT NULL,
	"status" text NOT NULL,
	"reason" text,
	"interval_count" integer NOT NULL,
	"body" text NOT NULL,
	"sealed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "entitlement_access_definition_hash" CHECK ("members"."entitlement_access_definitions"."definition_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "entitlement_access_definition_bounds" CHECK ("members"."entitlement_access_definitions"."interval_count" between 0 and 4096 and octet_length("members"."entitlement_access_definitions"."body") between 1 and 524288),
	CONSTRAINT "entitlement_access_definition_status" CHECK ((("members"."entitlement_access_definitions"."status"='resolved' and "members"."entitlement_access_definitions"."reason" is null) or ("members"."entitlement_access_definitions"."status"='review' and "members"."entitlement_access_definitions"."interval_count"=0 and "members"."entitlement_access_definitions"."reason" ~ '^[a-z][a-z0-9-]{0,199}$')) is true),
	CONSTRAINT "entitlement_access_definition_date" CHECK (isfinite("members"."entitlement_access_definitions"."created_at") and "members"."entitlement_access_definitions"."created_at">='0100-01-01'::timestamptz and "members"."entitlement_access_definitions"."created_at"<'10000-01-01'::timestamptz)
);
--> statement-breakpoint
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
	CONSTRAINT "entitlement_access_head_proof_uq" UNIQUE("entitlement_id","revision","snapshot_hash"),
	CONSTRAINT "entitlement_access_head_versions" CHECK ("members"."entitlement_access_heads"."revision" between 1 and 9007199254740991 and "members"."entitlement_access_heads"."financial_version" between 1 and 9007199254740991 and ("members"."entitlement_access_heads"."admin_version" is null or "members"."entitlement_access_heads"."admin_version" between 0 and 9007199254740991) and ("members"."entitlement_access_heads"."course_policy_version" is null or "members"."entitlement_access_heads"."course_policy_version" between 0 and 9007199254740991) and "members"."entitlement_access_heads"."normalizer_version">0),
	CONSTRAINT "entitlement_access_head_identity" CHECK ("members"."entitlement_access_heads"."source_kind" in ('payment','subscription')),
	CONSTRAINT "entitlement_access_head_hashes" CHECK ("members"."entitlement_access_heads"."financial_input_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."original_snapshot_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."contract_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."binding_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."dependency_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."content_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."snapshot_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_access_heads"."normalizer_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "entitlement_access_head_dates" CHECK (isfinite("members"."entitlement_access_heads"."created_at") and isfinite("members"."entitlement_access_heads"."updated_at") and "members"."entitlement_access_heads"."created_at">='0100-01-01'::timestamptz and "members"."entitlement_access_heads"."updated_at"<'10000-01-01'::timestamptz and "members"."entitlement_access_heads"."updated_at">="members"."entitlement_access_heads"."created_at")
);
--> statement-breakpoint
CREATE TABLE "members"."entitlement_access_intervals" (
	"definition_hash" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	CONSTRAINT "entitlement_access_intervals_definition_hash_starts_at_pk" PRIMARY KEY("definition_hash","starts_at"),
	CONSTRAINT "entitlement_access_interval_dates" CHECK (isfinite("members"."entitlement_access_intervals"."starts_at") and "members"."entitlement_access_intervals"."starts_at">='0100-01-01'::timestamptz and "members"."entitlement_access_intervals"."starts_at"<'10000-01-01'::timestamptz and date_trunc('milliseconds',"members"."entitlement_access_intervals"."starts_at")="members"."entitlement_access_intervals"."starts_at" and ("members"."entitlement_access_intervals"."ends_at" is null or (isfinite("members"."entitlement_access_intervals"."ends_at") and "members"."entitlement_access_intervals"."ends_at">"members"."entitlement_access_intervals"."starts_at" and "members"."entitlement_access_intervals"."ends_at"<'10000-01-01'::timestamptz and date_trunc('milliseconds',"members"."entitlement_access_intervals"."ends_at")="members"."entitlement_access_intervals"."ends_at")))
);
--> statement-breakpoint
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
CREATE TABLE "members"."entitlement_admin_actions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"record_version" integer DEFAULT 1 NOT NULL,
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
	"requested_expires_at" timestamp with time zone,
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
	CONSTRAINT "entitlement_admin_action_record_version" CHECK ("members"."entitlement_admin_actions"."record_version" in (1,2)),
	CONSTRAINT "entitlement_admin_action_identity" CHECK ("members"."entitlement_admin_actions"."source_kind" in ('payment','subscription','manual') and length("members"."entitlement_admin_actions"."source_id") between 1 and 4096 and "members"."entitlement_admin_actions"."action" in ('revoke','expire','extend')),
	CONSTRAINT "entitlement_admin_action_versions" CHECK ("members"."entitlement_admin_actions"."previous_version" >= 0 and "members"."entitlement_admin_actions"."resulting_version"::bigint="members"."entitlement_admin_actions"."previous_version"::bigint+1),
	CONSTRAINT "entitlement_admin_action_status" CHECK ("members"."entitlement_admin_actions"."previous_status" in ('active','revoked','expired','pending') and "members"."entitlement_admin_actions"."resulting_status" in ('active','revoked','expired','pending')),
	CONSTRAINT "entitlement_admin_action_hashes" CHECK ("members"."entitlement_admin_actions"."snapshot_hash" ~ '^[a-f0-9]{64}$' and "members"."entitlement_admin_actions"."payload_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "entitlement_admin_action_dates" CHECK (isfinite("members"."entitlement_admin_actions"."effective_at") and isfinite("members"."entitlement_admin_actions"."created_at") and ("members"."entitlement_admin_actions"."previous_expires_at" is null or isfinite("members"."entitlement_admin_actions"."previous_expires_at")) and ("members"."entitlement_admin_actions"."previous_revoked_at" is null or isfinite("members"."entitlement_admin_actions"."previous_revoked_at")) and ("members"."entitlement_admin_actions"."resulting_expires_at" is null or isfinite("members"."entitlement_admin_actions"."resulting_expires_at")) and ("members"."entitlement_admin_actions"."resulting_revoked_at" is null or isfinite("members"."entitlement_admin_actions"."resulting_revoked_at")))
);
--> statement-breakpoint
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
	CONSTRAINT "financial_entitlement_source_current_proof_uq" UNIQUE("source_kind","source_id","source_version","input_hash"),
	CONSTRAINT "financial_entitlement_source_identity" CHECK ("members"."financial_entitlement_source_heads"."source_kind" in ('payment','subscription') and length("members"."financial_entitlement_source_heads"."consumer_id") between 1 and 1024 and "members"."financial_entitlement_source_heads"."source_version" between 1 and 9007199254740991),
	CONSTRAINT "financial_entitlement_source_hashes" CHECK ("members"."financial_entitlement_source_heads"."snapshot_hash" ~ '^[a-f0-9]{64}$' and "members"."financial_entitlement_source_heads"."input_hash" ~ '^[a-f0-9]{64}$' and "members"."financial_entitlement_source_heads"."contract_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "financial_entitlement_source_snapshot" CHECK ((jsonb_typeof("members"."financial_entitlement_source_heads"."snapshot")='object' and "members"."financial_entitlement_source_heads"."snapshot"->'version'='1'::jsonb and octet_length("members"."financial_entitlement_source_heads"."snapshot"::text)<=3145728) is true),
	CONSTRAINT "financial_entitlement_source_dates" CHECK (isfinite("members"."financial_entitlement_source_heads"."source_observed_at") and isfinite("members"."financial_entitlement_source_heads"."created_at") and isfinite("members"."financial_entitlement_source_heads"."updated_at") and ("members"."financial_entitlement_source_heads"."deletion_fenced_at" is null or isfinite("members"."financial_entitlement_source_heads"."deletion_fenced_at")))
);
--> statement-breakpoint
CREATE TABLE "members"."financial_notification_sources" (
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"consumer_id" text NOT NULL,
	"token" uuid,
	"event_id" uuid,
	"lease_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT date_trunc('milliseconds',now()) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT date_trunc('milliseconds',now()) NOT NULL,
	CONSTRAINT "financial_notification_sources_source_kind_source_id_pk" PRIMARY KEY("source_kind","source_id"),
	CONSTRAINT "financial_notification_source_owner_uq" UNIQUE("source_kind","source_id","consumer_id"),
	CONSTRAINT "financial_notification_source_token_uq" UNIQUE("token"),
	CONSTRAINT "financial_notification_source_identity" CHECK ("members"."financial_notification_sources"."source_kind" in ('payment','subscription') and length("members"."financial_notification_sources"."consumer_id") between 1 and 1024 and octet_length("members"."financial_notification_sources"."consumer_id")=length("members"."financial_notification_sources"."consumer_id") and "members"."financial_notification_sources"."consumer_id" ~ '^[!-~]+$'),
	CONSTRAINT "financial_notification_source_lease" CHECK ((("members"."financial_notification_sources"."token" is null)=("members"."financial_notification_sources"."event_id" is null) and ("members"."financial_notification_sources"."token" is null)=("members"."financial_notification_sources"."lease_until" is null) and ("members"."financial_notification_sources"."lease_until" is null or (isfinite("members"."financial_notification_sources"."lease_until") and "members"."financial_notification_sources"."lease_until">"members"."financial_notification_sources"."updated_at" and "members"."financial_notification_sources"."lease_until"<="members"."financial_notification_sources"."updated_at"+interval '75 seconds'))) is true),
	CONSTRAINT "financial_notification_source_dates" CHECK (isfinite("members"."financial_notification_sources"."created_at") and isfinite("members"."financial_notification_sources"."updated_at") and "members"."financial_notification_sources"."updated_at">="members"."financial_notification_sources"."created_at")
);
--> statement-breakpoint
CREATE TABLE "members"."financial_source_notifications" (
	"event_id" uuid PRIMARY KEY NOT NULL,
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"consumer_id" text NOT NULL,
	"source_version" bigint NOT NULL,
	"snapshot_hash" text NOT NULL,
	"state" text DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone DEFAULT date_trunc('milliseconds',now()),
	"last_attempt_at" timestamp with time zone,
	"last_reason" text,
	"outcome" text,
	"observed_source_version" bigint,
	"received_at" timestamp with time zone DEFAULT date_trunc('milliseconds',now()) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT date_trunc('milliseconds',now()) NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "financial_notification_source_version_uq" UNIQUE("source_kind","source_id","source_version"),
	CONSTRAINT "financial_notification_identity" CHECK ("members"."financial_source_notifications"."source_kind" in ('payment','subscription') and length("members"."financial_source_notifications"."consumer_id") between 1 and 1024 and octet_length("members"."financial_source_notifications"."consumer_id")=length("members"."financial_source_notifications"."consumer_id") and "members"."financial_source_notifications"."consumer_id" ~ '^[!-~]+$' and "members"."financial_source_notifications"."source_version" between 1 and 9007199254740991 and "members"."financial_source_notifications"."snapshot_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "financial_notification_attempts" CHECK ("members"."financial_source_notifications"."attempts">=0),
	CONSTRAINT "financial_notification_state" CHECK (("members"."financial_source_notifications"."state" in ('pending','completed','review') and (("members"."financial_source_notifications"."state"='pending')=("members"."financial_source_notifications"."next_attempt_at" is not null)) and (("members"."financial_source_notifications"."state"='completed')=("members"."financial_source_notifications"."completed_at" is not null)) and (("members"."financial_source_notifications"."state"='completed')=("members"."financial_source_notifications"."outcome" is not null)) and (("members"."financial_source_notifications"."state"='completed')=("members"."financial_source_notifications"."observed_source_version" is not null))) is true),
	CONSTRAINT "financial_notification_outcome" CHECK ("members"."financial_source_notifications"."outcome" is null or "members"."financial_source_notifications"."outcome" in ('applied','refreshed','obsolete','account-deleted')),
	CONSTRAINT "financial_notification_reason" CHECK ("members"."financial_source_notifications"."last_reason" is null or "members"."financial_source_notifications"."last_reason" in ('ORIGINAL_REQUIRED','SOURCE_BINDING_REQUIRED','BUYER_REQUIRED','FIRST_DELIVERY_REQUIRED','FINANCING_REQUIRED','PEER_UNAVAILABLE','CONTRACT_CONFLICT','ACCOUNT_INACTIVE','ATTEMPT_LIMIT')),
	CONSTRAINT "financial_notification_observed_version" CHECK ("members"."financial_source_notifications"."observed_source_version" is null or "members"."financial_source_notifications"."observed_source_version" between "members"."financial_source_notifications"."source_version" and 9007199254740991),
	CONSTRAINT "financial_notification_dates" CHECK ((isfinite("members"."financial_source_notifications"."received_at") and isfinite("members"."financial_source_notifications"."updated_at") and "members"."financial_source_notifications"."updated_at">="members"."financial_source_notifications"."received_at" and ("members"."financial_source_notifications"."last_attempt_at" is null or (isfinite("members"."financial_source_notifications"."last_attempt_at") and "members"."financial_source_notifications"."last_attempt_at">="members"."financial_source_notifications"."received_at" and "members"."financial_source_notifications"."last_attempt_at"<="members"."financial_source_notifications"."updated_at")) and ("members"."financial_source_notifications"."next_attempt_at" is null or (isfinite("members"."financial_source_notifications"."next_attempt_at") and "members"."financial_source_notifications"."next_attempt_at">="members"."financial_source_notifications"."received_at" and "members"."financial_source_notifications"."next_attempt_at"<="members"."financial_source_notifications"."updated_at"+interval '15 minutes')) and ("members"."financial_source_notifications"."completed_at" is null or (isfinite("members"."financial_source_notifications"."completed_at") and "members"."financial_source_notifications"."completed_at">="members"."financial_source_notifications"."received_at" and "members"."financial_source_notifications"."completed_at"<="members"."financial_source_notifications"."updated_at"))) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."financial_source_refresh_claims" (
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"token" uuid,
	"lease_until" timestamp with time zone,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "financial_source_refresh_claims_source_kind_source_id_pk" PRIMARY KEY("source_kind","source_id"),
	CONSTRAINT "financial_refresh_source_kind" CHECK ("members"."financial_source_refresh_claims"."source_kind" in ('payment','subscription')),
	CONSTRAINT "financial_refresh_lease_pair" CHECK (("members"."financial_source_refresh_claims"."token" is null)=("members"."financial_source_refresh_claims"."lease_until" is null)),
	CONSTRAINT "financial_refresh_dates" CHECK ((
      isfinite("members"."financial_source_refresh_claims"."updated_at") and "members"."financial_source_refresh_claims"."updated_at">='0100-01-01'::timestamptz and "members"."financial_source_refresh_claims"."updated_at"<'10000-01-01'::timestamptz
      and isfinite("members"."financial_source_refresh_claims"."next_attempt_at") and "members"."financial_source_refresh_claims"."next_attempt_at">="members"."financial_source_refresh_claims"."updated_at"
      and "members"."financial_source_refresh_claims"."next_attempt_at"<="members"."financial_source_refresh_claims"."updated_at"+interval '20 seconds'
      and ("members"."financial_source_refresh_claims"."lease_until" is null or (isfinite("members"."financial_source_refresh_claims"."lease_until")
        and "members"."financial_source_refresh_claims"."lease_until">"members"."financial_source_refresh_claims"."updated_at" and "members"."financial_source_refresh_claims"."lease_until"<="members"."financial_source_refresh_claims"."updated_at"+interval '20 seconds'))
    ) is true)
);
--> statement-breakpoint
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
CREATE TABLE "members"."studio_publication_subject_bindings" (
	"publication_id" uuid NOT NULL,
	"revision" text NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"subject_generation_created_at" text NOT NULL,
	"ownership_version" bigint NOT NULL,
	"receipt_id" uuid NOT NULL,
	"receipt_hash" text NOT NULL,
	"receipt" jsonb NOT NULL,
	"created_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "studio_publication_subject_bindings_publication_id_revision_pk" PRIMARY KEY("publication_id","revision"),
	CONSTRAINT "studio_subject_binding_receipt_uq" UNIQUE("receipt_id"),
	CONSTRAINT "studio_subject_binding_version_uq" UNIQUE("publication_id","ownership_version"),
	CONSTRAINT "studio_subject_binding_namespace_ck" CHECK ("members"."studio_publication_subject_bindings"."subject_kind" in ('adult_account','learner_profile')),
	CONSTRAINT "studio_subject_binding_version_ck" CHECK ("members"."studio_publication_subject_bindings"."ownership_version" between 1 and 9007199254740991),
	CONSTRAINT "studio_subject_binding_hashes_ck" CHECK ("members"."studio_publication_subject_bindings"."revision" ~ '^[a-f0-9]{64}$' and "members"."studio_publication_subject_bindings"."receipt_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "studio_subject_binding_generation_ck" CHECK ("members"."studio_publication_subject_bindings"."subject_generation_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}Z$'),
	CONSTRAINT "studio_subject_binding_receipt_ck" CHECK ((jsonb_typeof("members"."studio_publication_subject_bindings"."receipt")='object' and "members"."studio_publication_subject_bindings"."receipt"->>'version'='2' and octet_length("members"."studio_publication_subject_bindings"."receipt"::text)<=16384) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."purchase_fulfillment_contracts" (
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"contract_hash" text NOT NULL,
	"fulfillment" jsonb NOT NULL,
	"access_policy" jsonb NOT NULL,
	"terms_version" text NOT NULL,
	"billing_interval_months" integer,
	"purchased_at" timestamp with time zone NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	"fulfilled_at" timestamp with time zone,
	CONSTRAINT "purchase_fulfillment_contracts_source_kind_source_id_pk" PRIMARY KEY("source_kind","source_id"),
	CONSTRAINT "purchase_fulfillment_identity" CHECK (("members"."purchase_fulfillment_contracts"."source_kind" in ('payment','subscription') and "members"."purchase_fulfillment_contracts"."contract_hash" ~ '^[a-f0-9]{64}$' and length("members"."purchase_fulfillment_contracts"."terms_version") between 1 and 200) is true),
	CONSTRAINT "purchase_fulfillment_payload" CHECK ((jsonb_typeof("members"."purchase_fulfillment_contracts"."fulfillment")='object' and "members"."purchase_fulfillment_contracts"."fulfillment"->'version'='1'::jsonb and octet_length("members"."purchase_fulfillment_contracts"."fulfillment"::text)<=65536) is true),
	CONSTRAINT "purchase_fulfillment_source_policy" CHECK ((jsonb_typeof("members"."purchase_fulfillment_contracts"."access_policy")='object' and
    (("members"."purchase_fulfillment_contracts"."source_kind"='subscription' and "members"."purchase_fulfillment_contracts"."access_policy"->>'mode'='billing_cycle' and "members"."purchase_fulfillment_contracts"."billing_interval_months" between 1 and 1200)
    or ("members"."purchase_fulfillment_contracts"."source_kind"='payment' and "members"."purchase_fulfillment_contracts"."access_policy"->>'mode' in ('fixed','lifetime') and "members"."purchase_fulfillment_contracts"."billing_interval_months" is null))) is true),
	CONSTRAINT "purchase_fulfillment_completed" CHECK (("members"."purchase_fulfillment_contracts"."fulfilled_at" is null or "members"."purchase_fulfillment_contracts"."fulfilled_at">="members"."purchase_fulfillment_contracts"."captured_at") is true),
	CONSTRAINT "purchase_fulfillment_policy_shape" CHECK ((
    "members"."purchase_fulfillment_contracts"."access_policy" ?& array['mode','durationValue','durationUnit']
    and ("members"."purchase_fulfillment_contracts"."access_policy" - array['mode','durationValue','durationUnit'])='{}'::jsonb
    and (("members"."purchase_fulfillment_contracts"."access_policy"->>'mode' in ('lifetime','billing_cycle') and "members"."purchase_fulfillment_contracts"."access_policy"->'durationValue'='null'::jsonb and "members"."purchase_fulfillment_contracts"."access_policy"->'durationUnit'='null'::jsonb)
    or ("members"."purchase_fulfillment_contracts"."access_policy"->>'mode'='fixed' and "members"."purchase_fulfillment_contracts"."access_policy"->>'durationUnit' in ('days','months')
      and case when jsonb_typeof("members"."purchase_fulfillment_contracts"."access_policy"->'durationValue')='number' then
        ("members"."purchase_fulfillment_contracts"."access_policy"->>'durationValue')::numeric between 1 and 2000000000
        and ("members"."purchase_fulfillment_contracts"."access_policy"->>'durationValue')::numeric=trunc(("members"."purchase_fulfillment_contracts"."access_policy"->>'durationValue')::numeric)
      else false end))) is true),
	CONSTRAINT "purchase_fulfillment_finite_dates" CHECK ((isfinite("members"."purchase_fulfillment_contracts"."purchased_at") and isfinite("members"."purchase_fulfillment_contracts"."captured_at") and ("members"."purchase_fulfillment_contracts"."fulfilled_at" is null or isfinite("members"."purchase_fulfillment_contracts"."fulfilled_at"))) is true)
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
	"source_event_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"projection_hash" text NOT NULL,
	"deletion_fenced_at" timestamp with time zone,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "studio_hosting_projection_versions" CHECK (("members"."studio_hosting_projection"."policy_version" between 1 and 9007199254740991 and "members"."studio_hosting_projection"."rights_epoch" between 0 and 9007199254740991) is true),
	CONSTRAINT "studio_hosting_projection_fence" CHECK (("members"."studio_hosting_projection"."deletion_fenced_at" is null or (not "members"."studio_hosting_projection"."single_player_allowed" and not "members"."studio_hosting_projection"."multiplayer_allowed")) is true),
	CONSTRAINT "studio_hosting_projection_hash" CHECK (("members"."studio_hosting_projection"."projection_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "studio_hosting_projection_intervals" CHECK ((cardinality("members"."studio_hosting_projection"."interval_ids") <= 4096 and array_position("members"."studio_hosting_projection"."interval_ids",null) is null) is true),
	CONSTRAINT "studio_hosting_projection_sources" CHECK ((cardinality("members"."studio_hosting_projection"."source_event_ids") <= 4096 and array_position("members"."studio_hosting_projection"."source_event_ids",null) is null) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."studio_hosting_source_heads" (
	"source_kind" text NOT NULL,
	"source_id" text NOT NULL,
	"source_version" bigint NOT NULL,
	"event_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"beneficiary_profile_id" uuid,
	"definition_hash" text NOT NULL,
	"dependency_hash" text NOT NULL,
	"content_hash" text NOT NULL,
	"snapshot_hash" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "studio_hosting_source_heads_source_kind_source_id_pk" PRIMARY KEY("source_kind","source_id"),
	CONSTRAINT "studio_hosting_source_head_identity" CHECK (("members"."studio_hosting_source_heads"."source_kind" in ('purchase','subscription','manual','institution-license') and length("members"."studio_hosting_source_heads"."source_id") between 1 and 160 and "members"."studio_hosting_source_heads"."source_version" between 1 and 9007199254740991 and "members"."studio_hosting_source_heads"."status" in ('resolved','review')) is true),
	CONSTRAINT "studio_hosting_source_head_hashes" CHECK (("members"."studio_hosting_source_heads"."definition_hash" ~ '^[a-f0-9]{64}$' and "members"."studio_hosting_source_heads"."dependency_hash" ~ '^[a-f0-9]{64}$' and "members"."studio_hosting_source_heads"."content_hash" ~ '^[a-f0-9]{64}$' and "members"."studio_hosting_source_heads"."snapshot_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "studio_hosting_source_head_dates" CHECK ((isfinite("members"."studio_hosting_source_heads"."created_at") and isfinite("members"."studio_hosting_source_heads"."updated_at") and "members"."studio_hosting_source_heads"."updated_at">="members"."studio_hosting_source_heads"."created_at" and "members"."studio_hosting_source_heads"."created_at">='0100-01-01'::timestamptz and "members"."studio_hosting_source_heads"."updated_at"<'10000-01-01'::timestamptz) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."studio_hosting_source_snapshots" (
	"source_kind" text NOT NULL,
	"source_id" text NOT NULL,
	"source_version" bigint NOT NULL,
	"event_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"definition_hash" text NOT NULL,
	"dependency_hash" text NOT NULL,
	"content_hash" text NOT NULL,
	"snapshot_hash" text NOT NULL,
	"status" text NOT NULL,
	"snapshot" jsonb NOT NULL,
	"snapshot_bytes" integer GENERATED ALWAYS AS (octet_length("snapshot"::text)) STORED,
	"recorded_at" timestamp with time zone NOT NULL,
	CONSTRAINT "studio_hosting_source_snapshots_source_kind_source_id_source_version_pk" PRIMARY KEY("source_kind","source_id","source_version"),
	CONSTRAINT "studio_hosting_source_event_uq" UNIQUE("event_id"),
	CONSTRAINT "studio_hosting_source_snapshot_identity" CHECK (("members"."studio_hosting_source_snapshots"."source_kind" in ('purchase','subscription','manual','institution-license') and length("members"."studio_hosting_source_snapshots"."source_id") between 1 and 160 and "members"."studio_hosting_source_snapshots"."source_version" between 1 and 9007199254740991) is true),
	CONSTRAINT "studio_hosting_source_snapshot_hashes" CHECK (("members"."studio_hosting_source_snapshots"."definition_hash" ~ '^[a-f0-9]{64}$' and "members"."studio_hosting_source_snapshots"."dependency_hash" ~ '^[a-f0-9]{64}$' and "members"."studio_hosting_source_snapshots"."content_hash" ~ '^[a-f0-9]{64}$' and "members"."studio_hosting_source_snapshots"."snapshot_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "studio_hosting_source_snapshot_body" CHECK ((
    jsonb_typeof("members"."studio_hosting_source_snapshots"."snapshot")='object' and octet_length("members"."studio_hosting_source_snapshots"."snapshot"::text)<=3145728
    and "members"."studio_hosting_source_snapshots"."snapshot"->'version'='1'::jsonb
    and "members"."studio_hosting_source_snapshots"."snapshot"->>'eventId'="members"."studio_hosting_source_snapshots"."event_id"::text
    and "members"."studio_hosting_source_snapshots"."snapshot"->'sourceVersion'=to_jsonb("members"."studio_hosting_source_snapshots"."source_version")
    and "members"."studio_hosting_source_snapshots"."snapshot"#>>'{definition,accountId}'="members"."studio_hosting_source_snapshots"."account_id"::text
    and "members"."studio_hosting_source_snapshots"."snapshot"#>>'{definition,source,kind}'="members"."studio_hosting_source_snapshots"."source_kind"
    and "members"."studio_hosting_source_snapshots"."snapshot"#>>'{definition,source,id}'="members"."studio_hosting_source_snapshots"."source_id"
    and "members"."studio_hosting_source_snapshots"."snapshot"->>'definitionHash'="members"."studio_hosting_source_snapshots"."definition_hash"
    and "members"."studio_hosting_source_snapshots"."snapshot"->>'dependencyHash'="members"."studio_hosting_source_snapshots"."dependency_hash"
    and "members"."studio_hosting_source_snapshots"."snapshot"->>'contentHash'="members"."studio_hosting_source_snapshots"."content_hash"
    and jsonb_typeof("members"."studio_hosting_source_snapshots"."snapshot"->'dependencies')='array' and jsonb_array_length("members"."studio_hosting_source_snapshots"."snapshot"->'dependencies') between 1 and 512
    and jsonb_typeof("members"."studio_hosting_source_snapshots"."snapshot"->'watermarks')='array' and jsonb_array_length("members"."studio_hosting_source_snapshots"."snapshot"->'watermarks') between 1 and 512
    and "members"."studio_hosting_source_snapshots"."snapshot"#>>'{resolution,status}'="members"."studio_hosting_source_snapshots"."status"
    and (("members"."studio_hosting_source_snapshots"."status"='resolved' and jsonb_typeof("members"."studio_hosting_source_snapshots"."snapshot"#>'{resolution,intervals}')='array'
      and jsonb_array_length("members"."studio_hosting_source_snapshots"."snapshot"#>'{resolution,intervals}')<=4096)
      or ("members"."studio_hosting_source_snapshots"."status"='review' and "members"."studio_hosting_source_snapshots"."snapshot"#>'{resolution,intervals}' is null
      and "members"."studio_hosting_source_snapshots"."snapshot"#>'{resolution,effectiveAt}' is null))
  ) is true),
	CONSTRAINT "studio_hosting_source_snapshot_date" CHECK ((isfinite("members"."studio_hosting_source_snapshots"."recorded_at") and "members"."studio_hosting_source_snapshots"."recorded_at">='0100-01-01'::timestamptz and "members"."studio_hosting_source_snapshots"."recorded_at"<'10000-01-01'::timestamptz) is true)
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
	CONSTRAINT "studio_publication_owner_version_uq" UNIQUE("publication_id","ownership_version"),
	CONSTRAINT "studio_publication_binding_version" CHECK (("members"."studio_publication_bindings"."ownership_version" between 1 and 9007199254740991) is true),
	CONSTRAINT "studio_publication_binding_revision" CHECK ((length("members"."studio_publication_bindings"."revision") between 1 and 160) is true),
	CONSTRAINT "studio_publication_binding_audience" CHECK (("members"."studio_publication_bindings"."audience" in ('kids','adult')) is true),
	CONSTRAINT "studio_publication_binding_receipt" CHECK (("members"."studio_publication_bindings"."receipt_hash" ~ '^[a-f0-9]{64}$') is true),
	CONSTRAINT "studio_publication_binding_space" CHECK ((("members"."studio_publication_bindings"."space_kind" = 'public' and "members"."studio_publication_bindings"."space_id" is null) or ("members"."studio_publication_bindings"."space_kind" in ('family','institution') and "members"."studio_publication_bindings"."space_id" is not null)) is true)
);
--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_heads" ADD CONSTRAINT "entitlement_access_heads_licensed_definition_hash_entitlement_access_definitions_definition_hash_fk" FOREIGN KEY ("licensed_definition_hash") REFERENCES "members"."entitlement_access_definitions"("definition_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_heads" ADD CONSTRAINT "entitlement_access_heads_manual_definition_hash_entitlement_access_definitions_definition_hash_fk" FOREIGN KEY ("manual_definition_hash") REFERENCES "members"."entitlement_access_definitions"("definition_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_heads" ADD CONSTRAINT "entitlement_access_head_entitlement_fk" FOREIGN KEY ("entitlement_id") REFERENCES "members"."entitlements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_heads" ADD CONSTRAINT "entitlement_access_head_snapshot_fk" FOREIGN KEY ("entitlement_id","revision","snapshot_hash") REFERENCES "members"."entitlement_access_snapshots"("entitlement_id","revision","snapshot_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_heads" ADD CONSTRAINT "entitlement_access_head_current_financial_fk" FOREIGN KEY ("source_kind","source_id","financial_version","financial_input_hash") REFERENCES "members"."financial_entitlement_source_heads"("source_kind","source_id","source_version","input_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_intervals" ADD CONSTRAINT "entitlement_access_intervals_definition_hash_entitlement_access_definitions_definition_hash_fk" FOREIGN KEY ("definition_hash") REFERENCES "members"."entitlement_access_definitions"("definition_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_reconciliations" ADD CONSTRAINT "entitlement_access_reconciliation_entitlement_fk" FOREIGN KEY ("entitlement_id") REFERENCES "members"."entitlements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_reconciliations" ADD CONSTRAINT "entitlement_access_reconciliation_head_fk" FOREIGN KEY ("entitlement_id","access_revision","access_snapshot_hash") REFERENCES "members"."entitlement_access_heads"("entitlement_id","revision","snapshot_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_snapshots" ADD CONSTRAINT "entitlement_access_snapshots_licensed_definition_hash_entitlement_access_definitions_definition_hash_fk" FOREIGN KEY ("licensed_definition_hash") REFERENCES "members"."entitlement_access_definitions"("definition_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_snapshots" ADD CONSTRAINT "entitlement_access_snapshots_manual_definition_hash_entitlement_access_definitions_definition_hash_fk" FOREIGN KEY ("manual_definition_hash") REFERENCES "members"."entitlement_access_definitions"("definition_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."financial_entitlement_source_heads" ADD CONSTRAINT "financial_entitlement_source_heads_event_id_hosting_inbox_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "members"."hosting_inbox"("event_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."financial_notification_sources" ADD CONSTRAINT "financial_notification_sources_event_id_financial_source_notifications_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "members"."financial_source_notifications"("event_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."financial_source_notifications" ADD CONSTRAINT "financial_notification_source_owner_fk" FOREIGN KEY ("source_kind","source_id","consumer_id") REFERENCES "members"."financial_notification_sources"("source_kind","source_id","consumer_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."financial_source_refresh_claims" ADD CONSTRAINT "financial_refresh_source_fk" FOREIGN KEY ("source_kind","source_id") REFERENCES "members"."financial_entitlement_source_heads"("source_kind","source_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."independent_entitlement_access_heads" ADD CONSTRAINT "independent_access_original_fk" FOREIGN KEY ("entitlement_id","grant_hash") REFERENCES "members"."independent_entitlement_grants"("entitlement_id","record_hash") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."independent_entitlement_access_heads" ADD CONSTRAINT "independent_access_definition_fk" FOREIGN KEY ("definition_hash") REFERENCES "members"."entitlement_access_definitions"("definition_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."independent_entitlement_grants" ADD CONSTRAINT "independent_grant_entitlement_fk" FOREIGN KEY ("entitlement_id") REFERENCES "members"."entitlements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."studio_hosting_source_heads" ADD CONSTRAINT "studio_hosting_source_head_snapshot_fk" FOREIGN KEY ("source_kind","source_id","source_version") REFERENCES "members"."studio_hosting_source_snapshots"("source_kind","source_id","source_version") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "entitlement_access_head_account_idx" ON "members"."entitlement_access_heads" USING btree ("account_id","entitlement_id");--> statement-breakpoint
CREATE INDEX "entitlement_access_head_source_idx" ON "members"."entitlement_access_heads" USING btree ("source_kind","source_id");--> statement-breakpoint
CREATE INDEX "entitlement_access_reconciliation_account_idx" ON "members"."entitlement_access_reconciliations" USING btree ("account_id","entitlement_id");--> statement-breakpoint
CREATE INDEX "entitlement_access_snapshot_account_idx" ON "members"."entitlement_access_snapshots" USING btree ("account_id","recorded_at");--> statement-breakpoint
CREATE INDEX "entitlement_admin_action_owner_idx" ON "members"."entitlement_admin_actions" USING btree ("owner_id","effective_at");--> statement-breakpoint
CREATE INDEX "entitlement_admin_action_source_idx" ON "members"."entitlement_admin_actions" USING btree ("source_kind","source_id");--> statement-breakpoint
CREATE INDEX "financial_entitlement_source_account_idx" ON "members"."financial_entitlement_source_heads" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "financial_notification_lease_event_idx" ON "members"."financial_notification_sources" USING btree ("event_id") WHERE "members"."financial_notification_sources"."event_id" is not null;--> statement-breakpoint
CREATE INDEX "financial_notification_due_idx" ON "members"."financial_source_notifications" USING btree ("next_attempt_at","source_kind","source_id","source_version") WHERE "members"."financial_source_notifications"."state"='pending';--> statement-breakpoint
CREATE INDEX "hosting_inbox_aggregate_idx" ON "members"."hosting_inbox" USING btree ("source","aggregate_id","source_version");--> statement-breakpoint
CREATE INDEX "hosting_inbox_pending_idx" ON "members"."hosting_inbox" USING btree ("received_at") WHERE "members"."hosting_inbox"."processed_at" is null;--> statement-breakpoint
CREATE INDEX "hosting_outbox_ready_idx" ON "members"."hosting_outbox" USING btree ("available_at") WHERE "members"."hosting_outbox"."delivered_at" is null;--> statement-breakpoint
CREATE INDEX "hosting_outbox_lease_idx" ON "members"."hosting_outbox" USING btree ("lease_until") WHERE "members"."hosting_outbox"."delivered_at" is null;--> statement-breakpoint
CREATE INDEX "hosting_outbox_aggregate_idx" ON "members"."hosting_outbox" USING btree ("aggregate_id","aggregate_version");--> statement-breakpoint
CREATE INDEX "independent_access_owner_idx" ON "members"."independent_entitlement_access_heads" USING btree ("account_id","entitlement_id");--> statement-breakpoint
CREATE INDEX "independent_grant_owner_idx" ON "members"."independent_entitlement_grants" USING btree ("account_id","entitlement_id");--> statement-breakpoint
CREATE INDEX "studio_subject_binding_author_idx" ON "members"."studio_publication_subject_bindings" USING btree ("subject_kind","subject_id","publication_id");--> statement-breakpoint
CREATE INDEX "purchase_fulfillment_account_idx" ON "members"."purchase_fulfillment_contracts" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "studio_hosting_interval_resolve_idx" ON "members"."studio_hosting_intervals" USING btree ("profile_id","capability","starts_at","ends_at");--> statement-breakpoint
CREATE INDEX "studio_hosting_interval_account_idx" ON "members"."studio_hosting_intervals" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "studio_hosting_interval_source_idx" ON "members"."studio_hosting_intervals" USING btree ("source_kind","source_id","source_version");--> statement-breakpoint
CREATE INDEX "studio_hosting_interval_snapshot_idx" ON "members"."studio_hosting_intervals" USING btree ("profile_id","account_id","source_kind","source_id","source_version");--> statement-breakpoint
CREATE INDEX "studio_hosting_projection_account_idx" ON "members"."studio_hosting_projection" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "studio_hosting_projection_recheck_idx" ON "members"."studio_hosting_projection" USING btree ("recheck_at");--> statement-breakpoint
CREATE INDEX "studio_hosting_source_head_account_idx" ON "members"."studio_hosting_source_heads" USING btree ("account_id","beneficiary_profile_id");--> statement-breakpoint
CREATE INDEX "studio_hosting_source_history_account_idx" ON "members"."studio_hosting_source_snapshots" USING btree ("account_id","recorded_at");--> statement-breakpoint
CREATE INDEX "studio_publication_binding_account_idx" ON "members"."studio_publication_bindings" USING btree ("account_id","profile_id");--> statement-breakpoint
CREATE INDEX "studio_publication_binding_profile_idx" ON "members"."studio_publication_bindings" USING btree ("profile_id","created_at");