CREATE TABLE "payments"."family_subscription_actions" (
	"subscription_id" uuid PRIMARY KEY NOT NULL,
	"family_id" uuid NOT NULL,
	"action" text NOT NULL,
	"actor_account_id" uuid NOT NULL,
	"requested_at" timestamp with time zone NOT NULL,
	"reminder_days" integer,
	"notices_enqueued_at" timestamp with time zone,
	CONSTRAINT "family_subscription_actions_action_check" CHECK ("payments"."family_subscription_actions"."action" in ('pause','cancel')),
	CONSTRAINT "family_subscription_actions_reminder_check" CHECK ("payments"."family_subscription_actions"."reminder_days" is null or ("payments"."family_subscription_actions"."action" = 'pause' and "payments"."family_subscription_actions"."reminder_days" in (30, 60)))
);
--> statement-breakpoint
CREATE TABLE "payments"."family_subscription_notices" (
	"subscription_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"family_id" uuid NOT NULL,
	"action" text NOT NULL,
	"actor_account_id" uuid NOT NULL,
	"reminder_days" integer,
	"state" text DEFAULT 'PENDING' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone NOT NULL,
	"lease_token" uuid,
	"lease_until" timestamp with time zone,
	"message_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "family_subscription_notices_subscription_id_account_id_pk" PRIMARY KEY("subscription_id","account_id"),
	CONSTRAINT "family_subscription_notices_action_check" CHECK ("payments"."family_subscription_notices"."action" in ('pause','cancel')),
	CONSTRAINT "family_subscription_notices_state_check" CHECK ("payments"."family_subscription_notices"."state" in ('PENDING','SENT','SKIPPED','FAILED')),
	CONSTRAINT "family_subscription_notices_attempts_check" CHECK ("payments"."family_subscription_notices"."attempts" >= 0),
	CONSTRAINT "family_subscription_notices_reminder_check" CHECK ("payments"."family_subscription_notices"."reminder_days" is null or ("payments"."family_subscription_notices"."action" = 'pause' and "payments"."family_subscription_notices"."reminder_days" in (30, 60))),
	CONSTRAINT "family_subscription_notices_resolution_check" CHECK (("payments"."family_subscription_notices"."state" = 'PENDING') = ("payments"."family_subscription_notices"."resolved_at" is null) and ("payments"."family_subscription_notices"."state" <> 'SENT' or "payments"."family_subscription_notices"."message_id" is not null))
);
--> statement-breakpoint
ALTER TABLE "payments"."family_subscription_actions" ADD CONSTRAINT "family_subscription_actions_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "payments"."subscriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments"."family_subscription_notices" ADD CONSTRAINT "family_subscription_notices_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "payments"."subscriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "family_subscription_actions_unnotified_idx" ON "payments"."family_subscription_actions" USING btree ("requested_at") WHERE "payments"."family_subscription_actions"."notices_enqueued_at" is null;--> statement-breakpoint
CREATE INDEX "family_subscription_notices_due_idx" ON "payments"."family_subscription_notices" USING btree ("next_attempt_at") WHERE "payments"."family_subscription_notices"."state" = 'PENDING';
-- Os índices de leitura da família em tabelas grandes (`payments_customer_email_created_idx` em
-- payments e `subscriptions_family_order_family_idx` em subscriptions) NÃO entram aqui: o
-- migrador roda cada migration numa transação e um CREATE INDEX comum trava as escritas da
-- tabela. Eles nascem com CREATE INDEX CONCURRENTLY fora da transação, depois das migrations,
-- em `scripts/online-indexes.ts` (chamado pelo `db:migrate`). Estão no schema e no snapshot.
