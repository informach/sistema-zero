CREATE TABLE "funil"."component_acceptances" (
	"id" uuid PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"terms_version" text NOT NULL,
	"terms_sha256" text NOT NULL,
	"accepted_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "funil"."family_orders" (
	"id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"family_id" uuid NOT NULL,
	"idempotency_key" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"state" text NOT NULL,
	"snapshot" jsonb NOT NULL,
	"snapshot_sha256" text NOT NULL,
	"quote_id" uuid NOT NULL,
	"sale_total_cents" integer NOT NULL,
	"applied_credit_cents" integer NOT NULL,
	"new_money_cents" integer NOT NULL,
	"credit_application_id" uuid,
	"credit_state" text NOT NULL,
	"review_reason" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "family_orders_state_check" CHECK ("funil"."family_orders"."state" in ('awaiting_payment', 'paid_pending_fulfillment', 'fulfilled', 'needs_review', 'expired', 'canceled')),
	CONSTRAINT "family_orders_credit_state_check" CHECK ("funil"."family_orders"."credit_state" in ('none', 'reserved', 'applied', 'released')),
	CONSTRAINT "family_orders_money_check" CHECK ("funil"."family_orders"."sale_total_cents" >= 0 and "funil"."family_orders"."applied_credit_cents" >= 0 and "funil"."family_orders"."new_money_cents" >= 0 and "funil"."family_orders"."applied_credit_cents" + "funil"."family_orders"."new_money_cents" = "funil"."family_orders"."sale_total_cents"),
	CONSTRAINT "family_orders_credit_check" CHECK (("funil"."family_orders"."applied_credit_cents" = 0) = ("funil"."family_orders"."credit_state" = 'none'))
);
--> statement-breakpoint
CREATE TABLE "funil"."fulfillment_operations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"generation" integer NOT NULL,
	"state" text NOT NULL,
	"funded_at" timestamp with time zone NOT NULL,
	"period" jsonb,
	"attempts" integer DEFAULT 0 NOT NULL,
	"lease_until" timestamp with time zone,
	"last_error" text,
	"receipt" jsonb,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "fulfillment_operations_state_check" CHECK ("funil"."fulfillment_operations"."state" in ('pending', 'running', 'completed', 'awaiting_dependency', 'needs_review')),
	CONSTRAINT "fulfillment_operations_generation_check" CHECK ("funil"."fulfillment_operations"."generation" >= 1),
	CONSTRAINT "fulfillment_operations_attempts_check" CHECK ("funil"."fulfillment_operations"."attempts" >= 0)
);
--> statement-breakpoint
CREATE TABLE "funil"."order_charges" (
	"id" uuid PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"agreement_ref" uuid,
	"component_ids" jsonb NOT NULL,
	"amount_cents" integer NOT NULL,
	"idempotency_key" text NOT NULL,
	"payment_id" uuid,
	"subscription_id" uuid,
	"state" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "order_charges_kind_check" CHECK ("funil"."order_charges"."kind" in ('subscription', 'one_time')),
	CONSTRAINT "order_charges_state_check" CHECK ("funil"."order_charges"."state" in ('pending', 'dispatched', 'paid', 'failed')),
	CONSTRAINT "order_charges_amount_check" CHECK ("funil"."order_charges"."amount_cents" > 0),
	CONSTRAINT "order_charges_agreement_check" CHECK (("funil"."order_charges"."kind" = 'subscription') = ("funil"."order_charges"."agreement_ref" is not null))
);
--> statement-breakpoint
CREATE TABLE "funil"."order_fundings" (
	"id" uuid PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"source_kind" text NOT NULL,
	"charge_id" uuid,
	"payment_id" uuid,
	"credit_application_id" uuid,
	"amount_cents" integer NOT NULL,
	"state" text NOT NULL,
	"confirmed_at" timestamp with time zone,
	CONSTRAINT "order_fundings_kind_check" CHECK ("funil"."order_fundings"."source_kind" in ('payment', 'credit')),
	CONSTRAINT "order_fundings_source_check" CHECK (("funil"."order_fundings"."source_kind" = 'payment' and "funil"."order_fundings"."charge_id" is not null) or ("funil"."order_fundings"."source_kind" = 'credit' and "funil"."order_fundings"."credit_application_id" is not null)),
	CONSTRAINT "order_fundings_state_check" CHECK ("funil"."order_fundings"."state" in ('pending', 'confirmed', 'failed')),
	CONSTRAINT "order_fundings_confirmed_check" CHECK (("funil"."order_fundings"."state" = 'confirmed') = ("funil"."order_fundings"."confirmed_at" is not null)),
	CONSTRAINT "order_fundings_amount_check" CHECK ("funil"."order_fundings"."amount_cents" > 0)
);
--> statement-breakpoint
CREATE TABLE "funil"."purchased_components" (
	"order_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"funding_kind" text NOT NULL,
	"net_cents" integer NOT NULL,
	"credit_cents" integer NOT NULL,
	"offer_id" uuid NOT NULL,
	"offer_revision" integer NOT NULL,
	"terms_version" text NOT NULL,
	"terms_sha256" text NOT NULL,
	"funding_state" text NOT NULL,
	"funded_at" timestamp with time zone,
	"delivery_state" text NOT NULL,
	CONSTRAINT "purchased_components_pk" PRIMARY KEY("order_id","component_id"),
	CONSTRAINT "purchased_components_kind_check" CHECK ("funil"."purchased_components"."funding_kind" in ('recurring', 'one_time')),
	CONSTRAINT "purchased_components_money_check" CHECK ("funil"."purchased_components"."net_cents" >= 0 and "funil"."purchased_components"."credit_cents" >= 0 and "funil"."purchased_components"."credit_cents" <= "funil"."purchased_components"."net_cents"),
	CONSTRAINT "purchased_components_funding_check" CHECK (("funil"."purchased_components"."funding_state" = 'funded') = ("funil"."purchased_components"."funded_at" is not null)),
	CONSTRAINT "purchased_components_delivery_check" CHECK ("funil"."purchased_components"."delivery_state" in ('pending', 'running', 'completed', 'awaiting_dependency', 'needs_review'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "component_acceptances_component_uq" ON "funil"."component_acceptances" USING btree ("order_id","component_id");--> statement-breakpoint
CREATE UNIQUE INDEX "family_orders_idempotency_uq" ON "funil"."family_orders" USING btree ("account_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "family_orders_family_idx" ON "funil"."family_orders" USING btree ("family_id","state");--> statement-breakpoint
CREATE INDEX "family_orders_state_idx" ON "funil"."family_orders" USING btree ("state","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "fulfillment_operations_generation_uq" ON "funil"."fulfillment_operations" USING btree ("order_id","component_id","generation");--> statement-breakpoint
CREATE INDEX "fulfillment_operations_cycle_idx" ON "funil"."fulfillment_operations" USING btree ("state","lease_until");--> statement-breakpoint
CREATE UNIQUE INDEX "order_charges_idempotency_uq" ON "funil"."order_charges" USING btree ("idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "order_charges_payment_uq" ON "funil"."order_charges" USING btree ("payment_id") WHERE "funil"."order_charges"."payment_id" is not null;--> statement-breakpoint
CREATE INDEX "order_charges_subscription_idx" ON "funil"."order_charges" USING btree ("subscription_id");--> statement-breakpoint
CREATE INDEX "order_charges_order_idx" ON "funil"."order_charges" USING btree ("order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "order_fundings_charge_uq" ON "funil"."order_fundings" USING btree ("order_id","component_id","charge_id") WHERE "funil"."order_fundings"."source_kind" = 'payment';--> statement-breakpoint
CREATE UNIQUE INDEX "order_fundings_credit_uq" ON "funil"."order_fundings" USING btree ("order_id","component_id") WHERE "funil"."order_fundings"."source_kind" = 'credit';--> statement-breakpoint
CREATE INDEX "order_fundings_order_idx" ON "funil"."order_fundings" USING btree ("order_id");