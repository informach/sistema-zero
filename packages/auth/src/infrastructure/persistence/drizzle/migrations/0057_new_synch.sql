CREATE TABLE "auth"."learner_removal_operations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"requested_by" uuid NOT NULL,
	"state" text NOT NULL,
	"requested_at" timestamp with time zone NOT NULL,
	"erase_after" timestamp with time zone NOT NULL,
	"purpose_hash" text NOT NULL,
	"confirmation_record" jsonb NOT NULL,
	"cancelled_at" timestamp with time zone,
	"cancelled_by" uuid,
	"receipts" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone,
	"lease_until" timestamp with time zone,
	"last_error" text,
	"finalized_at" timestamp with time zone,
	CONSTRAINT "learner_removal_operations_state_ck" CHECK ("auth"."learner_removal_operations"."state" in ('scheduled','cancelled','erasing','review','finalized')),
	CONSTRAINT "learner_removal_operations_dates_ck" CHECK ("auth"."learner_removal_operations"."erase_after" = "auth"."learner_removal_operations"."requested_at" + interval '7 days' and ("auth"."learner_removal_operations"."state"='cancelled') = ("auth"."learner_removal_operations"."cancelled_at" is not null) and ("auth"."learner_removal_operations"."state"='finalized') = ("auth"."learner_removal_operations"."finalized_at" is not null) and "auth"."learner_removal_operations"."purpose_hash" ~ '^[a-f0-9]{64}$' and "auth"."learner_removal_operations"."attempts" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "learner_removal_operations_live_uq" ON "auth"."learner_removal_operations" USING btree ("profile_id") WHERE "auth"."learner_removal_operations"."state" in ('scheduled','erasing','review');--> statement-breakpoint
CREATE INDEX "learner_removal_operations_due_idx" ON "auth"."learner_removal_operations" USING btree ("erase_after","id") WHERE "auth"."learner_removal_operations"."state" in ('scheduled','erasing');