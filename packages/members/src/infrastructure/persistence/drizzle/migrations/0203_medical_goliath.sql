CREATE TABLE "members"."scholarship_award_notes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"award_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"text" text NOT NULL,
	"author_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "scholarship_award_notes_kind_check" CHECK ("members"."scholarship_award_notes"."kind" in ('nomination', 'rejection', 'cancellation', 'revocation', 'renewal')),
	CONSTRAINT "scholarship_award_notes_text_check" CHECK (char_length("members"."scholarship_award_notes"."text") between 10 and 2000)
);
--> statement-breakpoint
CREATE TABLE "members"."scholarship_award_periods" (
	"award_id" uuid NOT NULL,
	"period_index" integer NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"source_version" integer NOT NULL,
	"budget_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "scholarship_award_periods_award_id_period_index_pk" PRIMARY KEY("award_id","period_index"),
	CONSTRAINT "scholarship_award_periods_index_check" CHECK ("members"."scholarship_award_periods"."period_index" >= 1),
	CONSTRAINT "scholarship_award_periods_window_check" CHECK ("members"."scholarship_award_periods"."ends_at" > "members"."scholarship_award_periods"."starts_at")
);
--> statement-breakpoint
CREATE TABLE "members"."scholarship_awards" (
	"id" uuid PRIMARY KEY NOT NULL,
	"program_id" uuid NOT NULL,
	"family_id" uuid NOT NULL,
	"profile_ids" uuid[] NOT NULL,
	"scope" jsonb NOT NULL,
	"renewal" jsonb NOT NULL,
	"state" text NOT NULL,
	"version" integer NOT NULL,
	"requested_by" uuid NOT NULL,
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	"renewals_used" integer DEFAULT 0 NOT NULL,
	"source_version" integer DEFAULT 0 NOT NULL,
	"period_index" integer,
	"period_starts_at" timestamp with time zone,
	"period_ends_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "scholarship_awards_state_check" CHECK ("members"."scholarship_awards"."state" in ('pending', 'active', 'rejected', 'canceled', 'revoked', 'ended')),
	CONSTRAINT "scholarship_awards_version_check" CHECK ("members"."scholarship_awards"."version" > 0),
	CONSTRAINT "scholarship_awards_profiles_check" CHECK (cardinality("members"."scholarship_awards"."profile_ids") between 1 and 100),
	CONSTRAINT "scholarship_awards_decision_check" CHECK (("members"."scholarship_awards"."state" = 'pending') = ("members"."scholarship_awards"."decided_by" is null) and ("members"."scholarship_awards"."decided_by" is null) = ("members"."scholarship_awards"."decided_at" is null)),
	CONSTRAINT "scholarship_awards_four_eyes_check" CHECK ("members"."scholarship_awards"."state" not in ('active', 'revoked', 'ended') or "members"."scholarship_awards"."decided_by" <> "members"."scholarship_awards"."requested_by"),
	CONSTRAINT "scholarship_awards_period_check" CHECK ((("members"."scholarship_awards"."period_index" is null) = ("members"."scholarship_awards"."state" in ('pending', 'rejected', 'canceled'))) and ("members"."scholarship_awards"."period_index" is null) = ("members"."scholarship_awards"."period_ends_at" is null) and ("members"."scholarship_awards"."period_index" is null) = ("members"."scholarship_awards"."period_starts_at" is null) and ("members"."scholarship_awards"."period_ends_at" is null or "members"."scholarship_awards"."period_ends_at" > "members"."scholarship_awards"."period_starts_at")),
	CONSTRAINT "scholarship_awards_counters_check" CHECK ("members"."scholarship_awards"."renewals_used" >= 0 and "members"."scholarship_awards"."source_version" >= 0)
);
--> statement-breakpoint
CREATE TABLE "members"."scholarship_budget_reservations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"budget_id" uuid NOT NULL,
	"award_id" uuid NOT NULL,
	"period_index" integer NOT NULL,
	"places" integer NOT NULL,
	"amount_cents" bigint NOT NULL,
	"state" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"released_at" timestamp with time zone,
	CONSTRAINT "scholarship_budget_reservations_period_uq" UNIQUE("award_id","period_index"),
	CONSTRAINT "scholarship_budget_reservations_state_check" CHECK ("members"."scholarship_budget_reservations"."state" in ('consumed', 'released')),
	CONSTRAINT "scholarship_budget_reservations_release_check" CHECK (("members"."scholarship_budget_reservations"."state" = 'released') = ("members"."scholarship_budget_reservations"."released_at" is not null)),
	CONSTRAINT "scholarship_budget_reservations_values_check" CHECK ("members"."scholarship_budget_reservations"."places" = 1 and "members"."scholarship_budget_reservations"."amount_cents" >= 0 and "members"."scholarship_budget_reservations"."period_index" >= 1)
);
--> statement-breakpoint
CREATE TABLE "members"."scholarship_budgets" (
	"id" uuid PRIMARY KEY NOT NULL,
	"program_id" uuid NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"places_limit" integer,
	"amount_limit_cents" bigint,
	"award_value_cents" bigint,
	"places_reserved" integer DEFAULT 0 NOT NULL,
	"amount_reserved_cents" bigint DEFAULT 0 NOT NULL,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "scholarship_budgets_limit_check" CHECK ("members"."scholarship_budgets"."places_limit" is not null or "members"."scholarship_budgets"."amount_limit_cents" is not null),
	CONSTRAINT "scholarship_budgets_value_check" CHECK (("members"."scholarship_budgets"."amount_limit_cents" is null) = ("members"."scholarship_budgets"."award_value_cents" is null) and ("members"."scholarship_budgets"."award_value_cents" is null or "members"."scholarship_budgets"."award_value_cents" > 0)),
	CONSTRAINT "scholarship_budgets_window_check" CHECK ("members"."scholarship_budgets"."ends_on" > "members"."scholarship_budgets"."starts_on"),
	CONSTRAINT "scholarship_budgets_places_check" CHECK ("members"."scholarship_budgets"."places_reserved" >= 0 and ("members"."scholarship_budgets"."places_limit" is null or ("members"."scholarship_budgets"."places_limit" > 0 and "members"."scholarship_budgets"."places_reserved" <= "members"."scholarship_budgets"."places_limit"))),
	CONSTRAINT "scholarship_budgets_amount_check" CHECK ("members"."scholarship_budgets"."amount_reserved_cents" >= 0 and ("members"."scholarship_budgets"."amount_limit_cents" is null or ("members"."scholarship_budgets"."amount_limit_cents" > 0 and "members"."scholarship_budgets"."amount_reserved_cents" <= "members"."scholarship_budgets"."amount_limit_cents"))),
	CONSTRAINT "scholarship_budgets_version_check" CHECK ("members"."scholarship_budgets"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "members"."scholarship_notifications" (
	"id" uuid PRIMARY KEY NOT NULL,
	"award_id" uuid NOT NULL,
	"period_index" integer NOT NULL,
	"kind" text NOT NULL,
	"state" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone NOT NULL,
	"lease_until" timestamp with time zone,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "scholarship_notifications_uq" UNIQUE("award_id","period_index","kind"),
	CONSTRAINT "scholarship_notifications_kind_check" CHECK ("members"."scholarship_notifications"."kind" in ('awarded', 'expiring', 'renewed', 'ended')),
	CONSTRAINT "scholarship_notifications_state_check" CHECK ("members"."scholarship_notifications"."state" in ('pending', 'sent', 'skipped')),
	CONSTRAINT "scholarship_notifications_sent_check" CHECK (("members"."scholarship_notifications"."state" = 'sent') = ("members"."scholarship_notifications"."sent_at" is not null) and "members"."scholarship_notifications"."attempts" >= 0)
);
--> statement-breakpoint
CREATE TABLE "members"."scholarship_operations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"actor_user_id" uuid,
	"program_id" uuid,
	"award_id" uuid,
	"result" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "scholarship_operations_hash_check" CHECK ("members"."scholarship_operations"."request_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "members"."scholarship_programs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_kind" text NOT NULL,
	"owner_institution_id" uuid,
	"name" text NOT NULL,
	"criteria" text NOT NULL,
	"eligibility" text NOT NULL,
	"scope" jsonb NOT NULL,
	"renewal" jsonb NOT NULL,
	"state" text NOT NULL,
	"version" integer NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "scholarship_programs_owner_check" CHECK (("members"."scholarship_programs"."owner_kind" = 'platform' and "members"."scholarship_programs"."owner_institution_id" is null) or ("members"."scholarship_programs"."owner_kind" = 'institution' and "members"."scholarship_programs"."owner_institution_id" is not null)),
	CONSTRAINT "scholarship_programs_state_check" CHECK ("members"."scholarship_programs"."state" in ('draft', 'active', 'closed')),
	CONSTRAINT "scholarship_programs_version_check" CHECK ("members"."scholarship_programs"."version" > 0),
	CONSTRAINT "scholarship_programs_text_check" CHECK (char_length("members"."scholarship_programs"."name") between 3 and 120 and char_length("members"."scholarship_programs"."criteria") between 10 and 2000 and char_length("members"."scholarship_programs"."eligibility") between 3 and 1000)
);
--> statement-breakpoint
ALTER TABLE "members"."scholarship_award_notes" ADD CONSTRAINT "scholarship_award_notes_award_id_scholarship_awards_id_fk" FOREIGN KEY ("award_id") REFERENCES "members"."scholarship_awards"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."scholarship_award_periods" ADD CONSTRAINT "scholarship_award_periods_award_id_scholarship_awards_id_fk" FOREIGN KEY ("award_id") REFERENCES "members"."scholarship_awards"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."scholarship_award_periods" ADD CONSTRAINT "scholarship_award_periods_budget_id_scholarship_budgets_id_fk" FOREIGN KEY ("budget_id") REFERENCES "members"."scholarship_budgets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."scholarship_awards" ADD CONSTRAINT "scholarship_awards_program_id_scholarship_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "members"."scholarship_programs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."scholarship_budget_reservations" ADD CONSTRAINT "scholarship_budget_reservations_budget_id_scholarship_budgets_id_fk" FOREIGN KEY ("budget_id") REFERENCES "members"."scholarship_budgets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."scholarship_budget_reservations" ADD CONSTRAINT "scholarship_budget_reservations_award_id_scholarship_awards_id_fk" FOREIGN KEY ("award_id") REFERENCES "members"."scholarship_awards"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."scholarship_budgets" ADD CONSTRAINT "scholarship_budgets_program_id_scholarship_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "members"."scholarship_programs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."scholarship_notifications" ADD CONSTRAINT "scholarship_notifications_award_id_scholarship_awards_id_fk" FOREIGN KEY ("award_id") REFERENCES "members"."scholarship_awards"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "scholarship_award_notes_award_idx" ON "members"."scholarship_award_notes" USING btree ("award_id","created_at");--> statement-breakpoint
CREATE INDEX "scholarship_awards_state_idx" ON "members"."scholarship_awards" USING btree ("state","period_ends_at","id");--> statement-breakpoint
CREATE INDEX "scholarship_awards_list_idx" ON "members"."scholarship_awards" USING btree ("state","updated_at","id");--> statement-breakpoint
CREATE INDEX "scholarship_awards_family_idx" ON "members"."scholarship_awards" USING btree ("family_id");--> statement-breakpoint
CREATE INDEX "scholarship_awards_program_idx" ON "members"."scholarship_awards" USING btree ("program_id","state");--> statement-breakpoint
CREATE INDEX "scholarship_budget_reservations_budget_idx" ON "members"."scholarship_budget_reservations" USING btree ("budget_id","state");--> statement-breakpoint
CREATE INDEX "scholarship_budgets_program_idx" ON "members"."scholarship_budgets" USING btree ("program_id","starts_on");--> statement-breakpoint
CREATE INDEX "scholarship_notifications_due_idx" ON "members"."scholarship_notifications" USING btree ("state","next_attempt_at");--> statement-breakpoint
CREATE INDEX "scholarship_operations_award_idx" ON "members"."scholarship_operations" USING btree ("award_id","created_at");--> statement-breakpoint
CREATE INDEX "scholarship_operations_program_idx" ON "members"."scholarship_operations" USING btree ("program_id","created_at");--> statement-breakpoint
CREATE INDEX "scholarship_programs_state_idx" ON "members"."scholarship_programs" USING btree ("state","updated_at");