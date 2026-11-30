CREATE TABLE "institutions"."enrollment_authorization_decisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"enrollment_id" uuid NOT NULL,
	"profile_id" uuid,
	"actor_id" uuid NOT NULL,
	"version" varchar(64) NOT NULL,
	"text" text NOT NULL,
	"decided_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "institutions"."identity_intents" (
	"source_ref" varchar(160) PRIMARY KEY NOT NULL,
	"institution_id" uuid NOT NULL,
	"entity_kind" text NOT NULL,
	"entity_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"institution_kind" text NOT NULL,
	"role" text NOT NULL,
	"grade" text,
	"version" integer NOT NULL,
	"state" text NOT NULL,
	"payload" jsonb NOT NULL,
	"acknowledged_version" integer DEFAULT 0 NOT NULL,
	"link_id" uuid,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_status" integer,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "identity_intents_versions_ck" CHECK ("institutions"."identity_intents"."version" > 0 and "institutions"."identity_intents"."acknowledged_version" between 0 and "institutions"."identity_intents"."version"),
	CONSTRAINT "identity_intents_state_ck" CHECK ("institutions"."identity_intents"."state" in ('prepared','active','ended'))
);
--> statement-breakpoint
ALTER TABLE "institutions"."enrollment_authorization_decisions" ADD CONSTRAINT "enrollment_authorization_decisions_enrollment_id_institution_id_enrollments_id_institution_id_fk" FOREIGN KEY ("enrollment_id","institution_id") REFERENCES "institutions"."enrollments"("id","institution_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."identity_intents" ADD CONSTRAINT "identity_intents_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "enrollment_authorization_decisions_enrollment_idx" ON "institutions"."enrollment_authorization_decisions" USING btree ("institution_id","enrollment_id","decided_at");--> statement-breakpoint
CREATE INDEX "identity_intents_pending_idx" ON "institutions"."identity_intents" USING btree ("next_attempt_at") WHERE "institutions"."identity_intents"."acknowledged_version" < "institutions"."identity_intents"."version";--> statement-breakpoint
CREATE INDEX "identity_intents_entity_idx" ON "institutions"."identity_intents" USING btree ("institution_id","entity_kind","entity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "identity_intents_open_entity_idx" ON "institutions"."identity_intents" USING btree ("entity_kind","entity_id") WHERE "institutions"."identity_intents"."state" <> 'ended';