CREATE TABLE "funil"."accepted_purchase_contracts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"idempotency_key" text NOT NULL,
	"lead_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"request_hash" text NOT NULL,
	"context_hash" text NOT NULL,
	"context" jsonb NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	"payment_id" text,
	"subscription_id" text,
	CONSTRAINT "accepted_purchase_kind" CHECK ("funil"."accepted_purchase_contracts"."kind" in ('pix','card','boleto','subscription')),
	CONSTRAINT "accepted_purchase_hashes" CHECK ("funil"."accepted_purchase_contracts"."request_hash" ~ '^[a-f0-9]{64}$' and "funil"."accepted_purchase_contracts"."context_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "accepted_purchase_key" CHECK (length("funil"."accepted_purchase_contracts"."idempotency_key") between 1 and 200 and "funil"."accepted_purchase_contracts"."idempotency_key" ~ '^[!-~]+$'),
	CONSTRAINT "accepted_purchase_context" CHECK ((jsonb_typeof("funil"."accepted_purchase_contracts"."context")='object' and "funil"."accepted_purchase_contracts"."context"->'offerSnapshot'->'version'='2'::jsonb and octet_length("funil"."accepted_purchase_contracts"."context"::text)<=98304) is true),
	CONSTRAINT "accepted_purchase_source" CHECK (("funil"."accepted_purchase_contracts"."payment_id" is null or length("funil"."accepted_purchase_contracts"."payment_id") between 1 and 100) and ("funil"."accepted_purchase_contracts"."subscription_id" is null or ("funil"."accepted_purchase_contracts"."kind"='subscription' and length("funil"."accepted_purchase_contracts"."subscription_id") between 1 and 100))),
	CONSTRAINT "accepted_purchase_time" CHECK (isfinite("funil"."accepted_purchase_contracts"."captured_at"))
);
--> statement-breakpoint
ALTER TABLE "funil"."accepted_purchase_contracts" ADD CONSTRAINT "accepted_purchase_contracts_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "funil"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "accepted_purchase_idempotency_uq" ON "funil"."accepted_purchase_contracts" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "accepted_purchase_lead_idx" ON "funil"."accepted_purchase_contracts" USING btree ("lead_id");--> statement-breakpoint
CREATE UNIQUE INDEX "accepted_purchase_payment_uq" ON "funil"."accepted_purchase_contracts" USING btree ("payment_id") WHERE "funil"."accepted_purchase_contracts"."payment_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "accepted_purchase_subscription_uq" ON "funil"."accepted_purchase_contracts" USING btree ("subscription_id") WHERE "funil"."accepted_purchase_contracts"."subscription_id" is not null;