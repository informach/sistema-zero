CREATE TABLE "payments"."paid_period_recovery" (
	"payment_id" uuid PRIMARY KEY NOT NULL,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "paid_period_recovery_attempts" CHECK ("payments"."paid_period_recovery"."attempts" between 0 and 2147483647),
	CONSTRAINT "paid_period_recovery_dates" CHECK (isfinite("payments"."paid_period_recovery"."created_at") and isfinite("payments"."paid_period_recovery"."next_attempt_at"))
);
--> statement-breakpoint
ALTER TABLE "payments"."paid_period_recovery" ADD CONSTRAINT "paid_period_recovery_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "payments"."payments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "paid_period_recovery_due_idx" ON "payments"."paid_period_recovery" USING btree ("next_attempt_at","payment_id");