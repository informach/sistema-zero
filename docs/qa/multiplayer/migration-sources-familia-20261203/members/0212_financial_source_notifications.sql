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
	CONSTRAINT "financial_notification_source_lease" CHECK ((("members"."financial_notification_sources"."token" is null)=("members"."financial_notification_sources"."event_id" is null) and ("members"."financial_notification_sources"."token" is null)=("members"."financial_notification_sources"."lease_until" is null) and ("members"."financial_notification_sources"."lease_until" is null or (isfinite("members"."financial_notification_sources"."lease_until") and "members"."financial_notification_sources"."lease_until">"members"."financial_notification_sources"."updated_at" and "members"."financial_notification_sources"."lease_until"<="members"."financial_notification_sources"."updated_at"+interval '45 seconds'))) is true),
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
ALTER TABLE "members"."financial_notification_sources" ADD CONSTRAINT "financial_notification_sources_event_id_financial_source_notifications_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "members"."financial_source_notifications"("event_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."financial_source_notifications" ADD CONSTRAINT "financial_notification_source_owner_fk" FOREIGN KEY ("source_kind","source_id","consumer_id") REFERENCES "members"."financial_notification_sources"("source_kind","source_id","consumer_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "financial_notification_lease_event_idx" ON "members"."financial_notification_sources" USING btree ("event_id") WHERE "members"."financial_notification_sources"."event_id" is not null;--> statement-breakpoint
CREATE INDEX "financial_notification_due_idx" ON "members"."financial_source_notifications" USING btree ("next_attempt_at","source_kind","source_id","source_version") WHERE "members"."financial_source_notifications"."state"='pending';