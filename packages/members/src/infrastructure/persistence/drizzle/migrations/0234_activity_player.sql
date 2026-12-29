CREATE TABLE "members"."activity_attempt_operations" (
	"actor_id" uuid NOT NULL,
	"operation_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"response" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_attempt_operations_pk" PRIMARY KEY("actor_id","operation_id"),
	CONSTRAINT "activity_attempt_operations_hash_check" CHECK ("members"."activity_attempt_operations"."request_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "members"."activity_attempts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"creator_account_id" uuid NOT NULL,
	"family_id" uuid NOT NULL,
	"library_id" uuid NOT NULL,
	"activity_id" uuid NOT NULL,
	"revision_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"origin_kind" text NOT NULL,
	"origin" jsonb NOT NULL,
	"library_license_id" uuid NOT NULL,
	"policy" jsonb NOT NULL,
	"state" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"completed_at" timestamp with time zone,
	"completion_mode" text,
	"closed_reason" text,
	"predecessor_attempt_id" uuid,
	"shared_session_id" uuid,
	"started_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_attempts_state_check" CHECK ("members"."activity_attempts"."state" in ('created', 'in_progress', 'paused', 'ready_for_review', 'completed', 'closed_pending_validation', 'abandoned', 'blocked_by_policy')),
	CONSTRAINT "activity_attempts_completion_check" CHECK (("members"."activity_attempts"."state" = 'completed') = ("members"."activity_attempts"."completed_at" is not null) and ("members"."activity_attempts"."state" = 'completed') = ("members"."activity_attempts"."completion_mode" is not null) and ("members"."activity_attempts"."completion_mode" is null or "members"."activity_attempts"."completion_mode" in ('independent', 'with_support'))),
	CONSTRAINT "activity_attempts_origin_check" CHECK ("members"."activity_attempts"."origin_kind" in ('family_library', 'workshop', 'institution_assignment') and "members"."activity_attempts"."origin" ->> 'kind' = "members"."activity_attempts"."origin_kind"),
	CONSTRAINT "activity_attempts_closed_check" CHECK (("members"."activity_attempts"."state" in ('abandoned', 'blocked_by_policy', 'closed_pending_validation')) = ("members"."activity_attempts"."closed_reason" is not null)),
	CONSTRAINT "activity_attempts_version_check" CHECK ("members"."activity_attempts"."version" >= 1),
	CONSTRAINT "activity_attempts_predecessor_check" CHECK ("members"."activity_attempts"."predecessor_attempt_id" is null or "members"."activity_attempts"."predecessor_attempt_id" <> "members"."activity_attempts"."id")
);
--> statement-breakpoint
CREATE TABLE "members"."attempt_project_revisions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"attempt_id" uuid,
	"shared_session_id" uuid,
	"step_id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"sha256" varchar(64) NOT NULL,
	"bytes" integer NOT NULL,
	"storage_key" text NOT NULL,
	"writer_profile_id" uuid NOT NULL,
	"operation_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "attempt_project_revisions_owner_check" CHECK (("members"."attempt_project_revisions"."attempt_id" is null) <> ("members"."attempt_project_revisions"."shared_session_id" is null)),
	CONSTRAINT "attempt_project_revisions_values_check" CHECK ("members"."attempt_project_revisions"."revision" >= 1 and "members"."attempt_project_revisions"."sha256" ~ '^[0-9a-f]{64}$' and "members"."attempt_project_revisions"."bytes" between 2 and 2097152)
);
--> statement-breakpoint
CREATE TABLE "members"."journey_executions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"origin_kind" text NOT NULL,
	"origin" jsonb NOT NULL,
	"course_publication_revision_id" uuid NOT NULL,
	"manifest" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "journey_executions_origin_check" CHECK ("members"."journey_executions"."origin_kind" in ('self_directed', 'course_assignment') and "members"."journey_executions"."origin" ->> 'kind' = "members"."journey_executions"."origin_kind" and "members"."journey_executions"."version" >= 1)
);
--> statement-breakpoint
CREATE TABLE "members"."participation_evidence" (
	"id" uuid PRIMARY KEY NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "members"."participation_evidence_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"attempt_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"step_id" uuid NOT NULL,
	"criterion_id" uuid,
	"project_revision" integer,
	"project_sha256" varchar(64),
	"result" text NOT NULL,
	"source" text NOT NULL,
	"actor_id" uuid NOT NULL,
	"with_support" boolean DEFAULT false NOT NULL,
	"statement" text,
	"evaluator_release" text,
	"operation_id" uuid NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL,
	CONSTRAINT "participation_evidence_operation_uq" UNIQUE("attempt_id","operation_id","criterion_id"),
	CONSTRAINT "participation_evidence_kind_check" CHECK ("members"."participation_evidence"."kind" in ('project_check', 'participation', 'confirmation')),
	CONSTRAINT "participation_evidence_result_check" CHECK (("members"."participation_evidence"."kind" = 'project_check' and "members"."participation_evidence"."result" in ('passed', 'not_yet', 'technical_unavailable') and "members"."participation_evidence"."source" = 'system' and "members"."participation_evidence"."criterion_id" is not null and "members"."participation_evidence"."project_sha256" is not null) or ("members"."participation_evidence"."kind" = 'participation' and "members"."participation_evidence"."result" = 'declared' and "members"."participation_evidence"."source" = 'learner') or ("members"."participation_evidence"."kind" = 'confirmation' and "members"."participation_evidence"."result" in ('confirmed', 'not_yet') and "members"."participation_evidence"."source" in ('guardian', 'teacher', 'professional') and "members"."participation_evidence"."criterion_id" is not null)),
	CONSTRAINT "participation_evidence_statement_check" CHECK ("members"."participation_evidence"."statement" is null or char_length("members"."participation_evidence"."statement") <= 2000)
);
--> statement-breakpoint
CREATE TABLE "members"."shared_learning_participants" (
	"session_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"attempt_id" uuid,
	"status" text NOT NULL,
	"authorization_version" integer NOT NULL,
	"joined_at" timestamp with time zone,
	"withdrawn_at" timestamp with time zone,
	CONSTRAINT "shared_learning_participants_pk" PRIMARY KEY("session_id","profile_id"),
	CONSTRAINT "shared_learning_participants_position_uq" UNIQUE("session_id","position"),
	CONSTRAINT "shared_learning_participants_position_check" CHECK ("members"."shared_learning_participants"."position" in (0, 1)),
	CONSTRAINT "shared_learning_participants_status_check" CHECK ("members"."shared_learning_participants"."status" in ('invited', 'active', 'withdrawn') and ("members"."shared_learning_participants"."status" = 'active') <= ("members"."shared_learning_participants"."attempt_id" is not null) and ("members"."shared_learning_participants"."status" = 'withdrawn') = ("members"."shared_learning_participants"."withdrawn_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "members"."shared_learning_sessions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"family_id" uuid,
	"created_by_account_id" uuid NOT NULL,
	"operation_id" uuid NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"library_id" uuid NOT NULL,
	"activity_id" uuid NOT NULL,
	"revision_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"state" text NOT NULL,
	"operator_profile_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "shared_learning_sessions_operation_uq" UNIQUE("created_by_account_id","operation_id"),
	CONSTRAINT "shared_learning_sessions_state_check" CHECK ("members"."shared_learning_sessions"."state" in ('open', 'closed')),
	CONSTRAINT "shared_learning_sessions_hash_check" CHECK ("members"."shared_learning_sessions"."request_hash" ~ '^[0-9a-f]{64}$' and "members"."shared_learning_sessions"."version" >= 1)
);
--> statement-breakpoint
ALTER TABLE "members"."activity_attempts" ADD CONSTRAINT "activity_attempts_predecessor_attempt_id_activity_attempts_id_fk" FOREIGN KEY ("predecessor_attempt_id") REFERENCES "members"."activity_attempts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_attempts" ADD CONSTRAINT "activity_attempts_shared_session_id_shared_learning_sessions_id_fk" FOREIGN KEY ("shared_session_id") REFERENCES "members"."shared_learning_sessions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."attempt_project_revisions" ADD CONSTRAINT "attempt_project_revisions_attempt_id_activity_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "members"."activity_attempts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."attempt_project_revisions" ADD CONSTRAINT "attempt_project_revisions_shared_session_id_shared_learning_sessions_id_fk" FOREIGN KEY ("shared_session_id") REFERENCES "members"."shared_learning_sessions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."participation_evidence" ADD CONSTRAINT "participation_evidence_attempt_id_activity_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "members"."activity_attempts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."shared_learning_participants" ADD CONSTRAINT "shared_learning_participants_session_id_shared_learning_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "members"."shared_learning_sessions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."shared_learning_participants" ADD CONSTRAINT "shared_learning_participants_attempt_id_activity_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "members"."activity_attempts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "activity_attempts_open_solo_uq" ON "members"."activity_attempts" USING btree ("profile_id","activity_id") WHERE "members"."activity_attempts"."shared_session_id" is null and "members"."activity_attempts"."state" in ('created', 'in_progress', 'paused', 'ready_for_review');--> statement-breakpoint
CREATE UNIQUE INDEX "activity_attempts_shared_uq" ON "members"."activity_attempts" USING btree ("profile_id","shared_session_id") WHERE "members"."activity_attempts"."shared_session_id" is not null;--> statement-breakpoint
CREATE INDEX "activity_attempts_profile_idx" ON "members"."activity_attempts" USING btree ("profile_id","state","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "attempt_project_revisions_attempt_uq" ON "members"."attempt_project_revisions" USING btree ("attempt_id","step_id","revision") WHERE "members"."attempt_project_revisions"."attempt_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "attempt_project_revisions_shared_uq" ON "members"."attempt_project_revisions" USING btree ("shared_session_id","step_id","revision") WHERE "members"."attempt_project_revisions"."shared_session_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "journey_executions_self_uq" ON "members"."journey_executions" USING btree ("profile_id","course_id") WHERE "members"."journey_executions"."origin_kind" = 'self_directed';--> statement-breakpoint
CREATE INDEX "participation_evidence_attempt_idx" ON "members"."participation_evidence" USING btree ("attempt_id","sequence");--> statement-breakpoint
CREATE INDEX "shared_learning_participants_profile_idx" ON "members"."shared_learning_participants" USING btree ("profile_id","status");--> statement-breakpoint
CREATE INDEX "shared_learning_sessions_family_idx" ON "members"."shared_learning_sessions" USING btree ("family_id","state","created_at");