CREATE TABLE "auth"."closed_profile_requests" (
	"user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"request_id" uuid NOT NULL,
	"closed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "closed_profile_requests_user_id_kind_request_id_pk" PRIMARY KEY("user_id","kind","request_id"),
	CONSTRAINT "closed_profile_requests_kind_ck" CHECK ("auth"."closed_profile_requests"."kind" in ('create','change'))
);
--> statement-breakpoint
ALTER TABLE "auth"."profile_admission_changes" ADD COLUMN "acknowledged_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "auth"."profile_creation_intents" ADD COLUMN "acknowledged_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "profile_admission_changes_unacknowledged_idx" ON "auth"."profile_admission_changes" USING btree ("user_id","request_id") WHERE "auth"."profile_admission_changes"."acknowledged_at" is null;--> statement-breakpoint
CREATE INDEX "profile_creation_intents_unacknowledged_idx" ON "auth"."profile_creation_intents" USING btree ("user_id","request_id") WHERE "auth"."profile_creation_intents"."acknowledged_at" is null;