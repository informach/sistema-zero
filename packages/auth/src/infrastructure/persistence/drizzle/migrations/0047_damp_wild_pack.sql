CREATE TABLE "auth"."adult_auth_detachments" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"target_account_id" uuid NOT NULL,
	"purpose_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"receipt_hash" text NOT NULL,
	"record" jsonb NOT NULL,
	"detached_at" timestamp with time zone NOT NULL,
	CONSTRAINT "adult_auth_detachments_hash_ck" CHECK ("auth"."adult_auth_detachments"."purpose_hash" ~ '^[a-f0-9]{64}$' and "auth"."adult_auth_detachments"."request_hash" ~ '^[a-f0-9]{64}$' and "auth"."adult_auth_detachments"."receipt_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "adult_auth_detachments_record_ck" CHECK (jsonb_typeof("auth"."adult_auth_detachments"."record")='object' and isfinite("auth"."adult_auth_detachments"."detached_at"))
);
--> statement-breakpoint
ALTER TABLE "auth"."adult_auth_detachments" ADD CONSTRAINT "adult_auth_detachments_operation_fk" FOREIGN KEY ("operation_id") REFERENCES "auth"."adult_removal_operations"("id") ON DELETE restrict ON UPDATE no action;