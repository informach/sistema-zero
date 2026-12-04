CREATE TABLE "payments"."course_credit_keys" (
	"claim_id" uuid PRIMARY KEY NOT NULL,
	"consumer_id" text NOT NULL,
	"operation_id" uuid NOT NULL,
	"source_payment_id" uuid NOT NULL
);
--> statement-breakpoint
ALTER TABLE "payments"."course_credit_keys" ADD CONSTRAINT "course_credit_keys_source_payment_id_payments_id_fk" FOREIGN KEY ("source_payment_id") REFERENCES "payments"."payments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "course_credit_keys_operation_uq" ON "payments"."course_credit_keys" USING btree ("consumer_id","operation_id");--> statement-breakpoint
CREATE INDEX "course_credit_keys_source_idx" ON "payments"."course_credit_keys" USING btree ("source_payment_id");