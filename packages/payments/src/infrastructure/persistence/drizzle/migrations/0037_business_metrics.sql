CREATE TABLE "payments"."metrics_exclusions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_user_id" uuid,
	"email" text,
	"reason" text NOT NULL,
	"marked_by_user_id" uuid NOT NULL,
	"marked_by_name" text NOT NULL,
	"marked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"removed_by_user_id" uuid,
	"removed_at" timestamp with time zone,
	CONSTRAINT "metrics_exclusions_target_check" CHECK (("payments"."metrics_exclusions"."account_user_id" is not null or "payments"."metrics_exclusions"."email" is not null) and ("payments"."metrics_exclusions"."email" is null or "payments"."metrics_exclusions"."email" = lower("payments"."metrics_exclusions"."email"))),
	CONSTRAINT "metrics_exclusions_reason_check" CHECK (char_length("payments"."metrics_exclusions"."reason") between 3 and 200),
	CONSTRAINT "metrics_exclusions_removed_check" CHECK (("payments"."metrics_exclusions"."removed_at" is null) = ("payments"."metrics_exclusions"."removed_by_user_id" is null))
);
--> statement-breakpoint
CREATE TABLE "payments"."subscription_exit_reasons" (
	"subscription_id" uuid PRIMARY KEY NOT NULL,
	"reason" text NOT NULL,
	"actor_id" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subscription_exit_reasons_reason_check" CHECK ("payments"."subscription_exit_reasons"."reason" in ('preco','pouco_uso','perdeu_interesse','sem_tempo','problema_tecnico','outro'))
);
--> statement-breakpoint
ALTER TABLE "payments"."subscription_exit_reasons" ADD CONSTRAINT "subscription_exit_reasons_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "payments"."subscriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "metrics_exclusions_active_account_uq" ON "payments"."metrics_exclusions" USING btree ("account_user_id") WHERE "payments"."metrics_exclusions"."removed_at" is null and "payments"."metrics_exclusions"."account_user_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "metrics_exclusions_active_email_uq" ON "payments"."metrics_exclusions" USING btree ("email") WHERE "payments"."metrics_exclusions"."removed_at" is null and "payments"."metrics_exclusions"."email" is not null;