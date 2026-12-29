CREATE TABLE "payments"."subscription_pause_reminders" (
	"subscription_id" uuid PRIMARY KEY NOT NULL,
	"consumer_id" text NOT NULL,
	"actor_id" text NOT NULL,
	"days" integer NOT NULL,
	"paused_from" timestamp with time zone NOT NULL,
	"remind_at" timestamp with time zone NOT NULL,
	"state" text DEFAULT 'PENDING' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone NOT NULL,
	"lease_token" uuid,
	"lease_until" timestamp with time zone,
	"message_id" text,
	"skip_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "subscription_pause_reminders_days_check" CHECK ("payments"."subscription_pause_reminders"."days" in (30, 60)),
	CONSTRAINT "subscription_pause_reminders_state_check" CHECK ("payments"."subscription_pause_reminders"."state" in ('PENDING','SENT','SKIPPED','FAILED')),
	CONSTRAINT "subscription_pause_reminders_skip_check" CHECK ("payments"."subscription_pause_reminders"."skip_reason" is null or "payments"."subscription_pause_reminders"."skip_reason" in ('RETURNED','NOT_ENDED','NOT_FOUND','NO_CONTACT')),
	CONSTRAINT "subscription_pause_reminders_dates_check" CHECK ("payments"."subscription_pause_reminders"."paused_from" < "payments"."subscription_pause_reminders"."remind_at"),
	CONSTRAINT "subscription_pause_reminders_attempts_check" CHECK ("payments"."subscription_pause_reminders"."attempts" >= 0),
	CONSTRAINT "subscription_pause_reminders_resolution_check" CHECK (("payments"."subscription_pause_reminders"."state" = 'PENDING') = ("payments"."subscription_pause_reminders"."resolved_at" is null) and ("payments"."subscription_pause_reminders"."state" = 'SENT') = ("payments"."subscription_pause_reminders"."message_id" is not null) and ("payments"."subscription_pause_reminders"."state" = 'SKIPPED') = ("payments"."subscription_pause_reminders"."skip_reason" is not null))
);
--> statement-breakpoint
ALTER TABLE "payments"."subscription_pause_reminders" ADD CONSTRAINT "subscription_pause_reminders_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "payments"."subscriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "subscription_pause_reminders_due_idx" ON "payments"."subscription_pause_reminders" USING btree ("next_attempt_at") WHERE "payments"."subscription_pause_reminders"."state" = 'PENDING';