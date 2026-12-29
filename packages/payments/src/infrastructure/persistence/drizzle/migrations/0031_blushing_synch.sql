CREATE TABLE "payments"."credit_applications" (
	"id" uuid PRIMARY KEY NOT NULL,
	"consumer_id" text NOT NULL,
	"account_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"amount_cents" integer NOT NULL,
	"state" text NOT NULL,
	"operation_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "credit_applications_state_check" CHECK ("payments"."credit_applications"."state" in ('reserved', 'applied', 'released', 'reversed')),
	CONSTRAINT "credit_applications_amount_check" CHECK ("payments"."credit_applications"."amount_cents" > 0)
);
--> statement-breakpoint
CREATE TABLE "payments"."credit_ledger_entries" (
	"id" uuid PRIMARY KEY NOT NULL,
	"consumer_id" text NOT NULL,
	"account_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"application_id" uuid,
	"reference" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "credit_ledger_kind_check" CHECK ("payments"."credit_ledger_entries"."kind" in ('issued', 'applied', 'reversed')),
	CONSTRAINT "credit_ledger_amount_check" CHECK ("payments"."credit_ledger_entries"."amount_cents" > 0),
	CONSTRAINT "credit_ledger_application_check" CHECK (("payments"."credit_ledger_entries"."kind" = 'issued') = ("payments"."credit_ledger_entries"."application_id" is null))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "credit_applications_operation_uq" ON "payments"."credit_applications" USING btree ("consumer_id","operation_id");--> statement-breakpoint
CREATE INDEX "credit_applications_account_idx" ON "payments"."credit_applications" USING btree ("consumer_id","account_id","state");--> statement-breakpoint
CREATE UNIQUE INDEX "credit_ledger_issue_reference_uq" ON "payments"."credit_ledger_entries" USING btree ("consumer_id","account_id","reference") WHERE "payments"."credit_ledger_entries"."kind" = 'issued';--> statement-breakpoint
CREATE UNIQUE INDEX "credit_ledger_application_kind_uq" ON "payments"."credit_ledger_entries" USING btree ("application_id","kind") WHERE "payments"."credit_ledger_entries"."application_id" is not null;--> statement-breakpoint
CREATE INDEX "credit_ledger_account_idx" ON "payments"."credit_ledger_entries" USING btree ("consumer_id","account_id");