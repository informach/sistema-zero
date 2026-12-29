CREATE TABLE "funil"."annual_renewal_notice_attempts" (
	"order_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"notice_days" integer NOT NULL,
	"period_ends_at" timestamp with time zone NOT NULL,
	"attempts" integer NOT NULL,
	"last_attempt_at" timestamp with time zone NOT NULL,
	"next_attempt_at" timestamp with time zone NOT NULL,
	"lease_token" uuid NOT NULL,
	"lease_until" timestamp with time zone,
	"last_outcome" text,
	CONSTRAINT "annual_notice_attempts_pk" PRIMARY KEY("order_id","component_id","notice_days"),
	CONSTRAINT "annual_notice_attempts_days_ck" CHECK ("funil"."annual_renewal_notice_attempts"."notice_days" in (30, 7)),
	CONSTRAINT "annual_notice_attempts_count_ck" CHECK ("funil"."annual_renewal_notice_attempts"."attempts">0),
	CONSTRAINT "annual_notice_attempts_outcome_ck" CHECK ("funil"."annual_renewal_notice_attempts"."last_outcome" is null or "funil"."annual_renewal_notice_attempts"."last_outcome" in ('sent','recipient_missing','contacts_unavailable','delivery_failed','stale_due')),
	CONSTRAINT "annual_notice_attempts_dates_ck" CHECK (isfinite("funil"."annual_renewal_notice_attempts"."period_ends_at") and isfinite("funil"."annual_renewal_notice_attempts"."last_attempt_at") and isfinite("funil"."annual_renewal_notice_attempts"."next_attempt_at") and "funil"."annual_renewal_notice_attempts"."next_attempt_at">="funil"."annual_renewal_notice_attempts"."last_attempt_at" and ("funil"."annual_renewal_notice_attempts"."lease_until" is null or (isfinite("funil"."annual_renewal_notice_attempts"."lease_until") and "funil"."annual_renewal_notice_attempts"."lease_until">"funil"."annual_renewal_notice_attempts"."last_attempt_at")))
);
--> statement-breakpoint
ALTER TABLE "funil"."annual_renewal_notice_attempts" ADD CONSTRAINT "annual_notice_attempts_component_fk" FOREIGN KEY ("order_id","component_id") REFERENCES "funil"."purchased_components"("order_id","component_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "annual_notice_attempts_retry_idx" ON "funil"."annual_renewal_notice_attempts" USING btree ("next_attempt_at","last_attempt_at");