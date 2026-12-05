CREATE TABLE "members"."activity_suggestions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"library_id" uuid NOT NULL,
	"activity_id" uuid NOT NULL,
	"revision_id" uuid NOT NULL,
	"variant_id" uuid,
	"suggested_by_account_id" uuid NOT NULL,
	"authorization_version" integer NOT NULL,
	"operation_id" uuid NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"state" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"withdrawn_at" timestamp with time zone,
	"withdrawn_by_account_id" uuid,
	CONSTRAINT "activity_suggestions_operation_uq" UNIQUE("suggested_by_account_id","operation_id"),
	CONSTRAINT "activity_suggestions_state_check" CHECK ("members"."activity_suggestions"."state" in ('open', 'withdrawn') and ("members"."activity_suggestions"."state" = 'withdrawn') = ("members"."activity_suggestions"."withdrawn_at" is not null) and ("members"."activity_suggestions"."withdrawn_at" is null) = ("members"."activity_suggestions"."withdrawn_by_account_id" is null)),
	CONSTRAINT "activity_suggestions_hash_check" CHECK ("members"."activity_suggestions"."request_hash" ~ '^[0-9a-f]{64}$' and "members"."activity_suggestions"."authorization_version" >= 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "activity_suggestions_open_uq" ON "members"."activity_suggestions" USING btree ("profile_id","activity_id") WHERE "members"."activity_suggestions"."state" = 'open';--> statement-breakpoint
CREATE INDEX "activity_suggestions_profile_idx" ON "members"."activity_suggestions" USING btree ("profile_id","state","created_at");