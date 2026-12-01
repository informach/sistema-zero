CREATE TABLE "auth"."adult_removal_finalizations" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"target_account_id" uuid NOT NULL,
	"purpose_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"record" jsonb NOT NULL,
	"record_hash" text NOT NULL,
	"finalized_at" timestamp (6) with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "auth"."adult_removal_finalizations" ADD CONSTRAINT "adult_removal_finalizations_operation_fk" FOREIGN KEY ("operation_id") REFERENCES "auth"."adult_removal_operations"("id") ON DELETE restrict ON UPDATE no action;