CREATE TABLE "funil"."family_renewal_inspections" (
	"id" uuid PRIMARY KEY NOT NULL,
	"operation_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"actor_session_id" uuid NOT NULL,
	"actor_role" text NOT NULL,
	"inspection_hash" text NOT NULL,
	"source_hash" text NOT NULL,
	"snapshot" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"retry_request_id" uuid,
	"retried_at" timestamp with time zone,
	CONSTRAINT "family_renewal_inspections_role_ck" CHECK ("funil"."family_renewal_inspections"."actor_role" in ('staff','admin','superadmin')),
	CONSTRAINT "family_renewal_inspections_hash_ck" CHECK ("funil"."family_renewal_inspections"."inspection_hash" ~ '^[0-9a-f]{64}$' and "funil"."family_renewal_inspections"."source_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "family_renewal_inspections_retry_ck" CHECK (("funil"."family_renewal_inspections"."retry_request_id" is null)=("funil"."family_renewal_inspections"."retried_at" is null)),
	CONSTRAINT "family_renewal_inspections_dates_ck" CHECK (isfinite("funil"."family_renewal_inspections"."created_at") and isfinite("funil"."family_renewal_inspections"."expires_at") and "funil"."family_renewal_inspections"."expires_at">"funil"."family_renewal_inspections"."created_at" and "funil"."family_renewal_inspections"."expires_at"<="funil"."family_renewal_inspections"."created_at"+interval '15 minutes' and ("funil"."family_renewal_inspections"."retried_at" is null or (isfinite("funil"."family_renewal_inspections"."retried_at") and "funil"."family_renewal_inspections"."retried_at">="funil"."family_renewal_inspections"."created_at" and "funil"."family_renewal_inspections"."retried_at"<"funil"."family_renewal_inspections"."expires_at")))
);
--> statement-breakpoint
ALTER TABLE "funil"."family_renewal_inspections" ADD CONSTRAINT "family_renewal_inspections_operation_id_family_renewal_requests_id_fk" FOREIGN KEY ("operation_id") REFERENCES "funil"."family_renewal_requests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "family_renewal_inspections_operation_idx" ON "funil"."family_renewal_inspections" USING btree ("operation_id","created_at","id");--> statement-breakpoint
CREATE UNIQUE INDEX "family_renewal_inspections_retry_uq" ON "funil"."family_renewal_inspections" USING btree ("retry_request_id");--> statement-breakpoint
CREATE INDEX "family_renewal_requests_review_idx" ON "funil"."family_renewal_requests" USING btree ("requested_at","id") WHERE "funil"."family_renewal_requests"."state" <> 'canceled';