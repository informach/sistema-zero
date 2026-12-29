CREATE TABLE "members"."help_requests" (
	"id" uuid PRIMARY KEY NOT NULL,
	"operation_id" uuid NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"profile_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"purpose" text NOT NULL,
	"origin_kind" text NOT NULL,
	"origin" jsonb NOT NULL,
	"delivery" jsonb NOT NULL,
	"body" text,
	"spoken" boolean DEFAULT false NOT NULL,
	"state" text NOT NULL,
	"pending_reason" text,
	"route" jsonb,
	"conversation_id" uuid,
	"message_id" uuid NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone,
	"lease_until" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "help_requests_operation_uq" UNIQUE("profile_id","operation_id"),
	CONSTRAINT "help_requests_message_uq" UNIQUE("message_id"),
	CONSTRAINT "help_requests_hash_check" CHECK ("members"."help_requests"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "help_requests_purpose_check" CHECK ("members"."help_requests"."purpose" in ('activity_help', 'general_help')),
	CONSTRAINT "help_requests_origin_check" CHECK ("members"."help_requests"."origin_kind" in ('lesson_section', 'activity', 'workshop_occurrence', 'institution_assignment', 'general') and ("members"."help_requests"."purpose" = 'general_help') = ("members"."help_requests"."origin_kind" = 'general')),
	CONSTRAINT "help_requests_state_check" CHECK ("members"."help_requests"."state" in ('route_pending', 'delivering', 'delivered', 'canceled')),
	CONSTRAINT "help_requests_pending_check" CHECK (("members"."help_requests"."state" = 'route_pending') = ("members"."help_requests"."pending_reason" is not null) and ("members"."help_requests"."pending_reason" is null or "members"."help_requests"."pending_reason" in ('principal_required', 'principal_not_active'))),
	CONSTRAINT "help_requests_delivered_check" CHECK (("members"."help_requests"."state" = 'delivered') = ("members"."help_requests"."conversation_id" is not null) and ("members"."help_requests"."state" in ('delivering', 'delivered')) = ("members"."help_requests"."route" is not null)),
	CONSTRAINT "help_requests_body_check" CHECK (("members"."help_requests"."state" in ('route_pending', 'delivering')) = ("members"."help_requests"."body" is not null) and ("members"."help_requests"."body" is null or char_length("members"."help_requests"."body") between 1 and 8000)),
	CONSTRAINT "help_requests_counters_check" CHECK ("members"."help_requests"."version" >= 1 and "members"."help_requests"."attempts" >= 0 and ("members"."help_requests"."state" = 'delivering' or "members"."help_requests"."lease_until" is null))
);
--> statement-breakpoint
CREATE TABLE "members"."help_route_events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"sequence" bigint GENERATED ALWAYS AS IDENTITY (sequence name "members"."help_route_events_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"request_id" uuid NOT NULL,
	"conversation_id" uuid,
	"kind" text NOT NULL,
	"reason" text,
	"actor_kind" text NOT NULL,
	"actor_id" uuid,
	"occurred_at" timestamp with time zone NOT NULL,
	CONSTRAINT "help_route_events_kind_check" CHECK ("members"."help_route_events"."kind" in ('pending', 'routed', 'delivered', 'retried', 'canceled')),
	CONSTRAINT "help_route_events_actor_check" CHECK ("members"."help_route_events"."actor_kind" in ('learner', 'guardian', 'system'))
);
--> statement-breakpoint
CREATE TABLE "members"."help_routes" (
	"conversation_id" uuid PRIMARY KEY NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"purpose" text NOT NULL,
	"origin_kind" text NOT NULL,
	"origin" jsonb NOT NULL,
	"owner_kind" text NOT NULL,
	"owner_institution_id" uuid,
	"responsible_adult_id" uuid,
	"state" text NOT NULL,
	"reason" text NOT NULL,
	"policy_version" text NOT NULL,
	"affiliation_version" integer,
	"version" integer DEFAULT 1 NOT NULL,
	"first_request_id" uuid NOT NULL,
	"decided_at" timestamp with time zone NOT NULL,
	CONSTRAINT "help_routes_subject_check" CHECK ("members"."help_routes"."subject_kind" = 'profile'),
	CONSTRAINT "help_routes_owner_check" CHECK (("members"."help_routes"."owner_kind" = 'platform' and "members"."help_routes"."owner_institution_id" is null) or ("members"."help_routes"."owner_kind" = 'institution' and "members"."help_routes"."owner_institution_id" is not null)),
	CONSTRAINT "help_routes_state_check" CHECK ("members"."help_routes"."state" in ('assigned', 'institution_coordination_queue', 'escalated')),
	CONSTRAINT "help_routes_reason_check" CHECK ("members"."help_routes"."reason" in ('origin_owner', 'no_active_affiliation', 'principal_selected')),
	CONSTRAINT "help_routes_version_check" CHECK ("members"."help_routes"."version" >= 1)
);
--> statement-breakpoint
ALTER TABLE "members"."help_route_events" ADD CONSTRAINT "help_route_events_request_id_help_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "members"."help_requests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."help_routes" ADD CONSTRAINT "help_routes_first_request_id_help_requests_id_fk" FOREIGN KEY ("first_request_id") REFERENCES "members"."help_requests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "help_requests_profile_idx" ON "members"."help_requests" USING btree ("profile_id","state","created_at");--> statement-breakpoint
CREATE INDEX "help_requests_delivery_idx" ON "members"."help_requests" USING btree ("state","next_attempt_at");--> statement-breakpoint
CREATE INDEX "help_route_events_request_idx" ON "members"."help_route_events" USING btree ("request_id","sequence");--> statement-breakpoint
CREATE INDEX "help_route_events_conversation_idx" ON "members"."help_route_events" USING btree ("conversation_id","sequence");--> statement-breakpoint
CREATE INDEX "help_routes_subject_idx" ON "members"."help_routes" USING btree ("subject_id");