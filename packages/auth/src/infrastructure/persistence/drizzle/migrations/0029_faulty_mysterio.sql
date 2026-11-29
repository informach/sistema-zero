CREATE TABLE "auth"."institution_link_sources" (
	"source_ref" text PRIMARY KEY NOT NULL,
	"version" integer NOT NULL,
	"state" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"institution_id" uuid NOT NULL,
	"institution_kind" text NOT NULL,
	"role" text NOT NULL,
	"grade" text,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "institution_link_sources_version_ck" CHECK ("auth"."institution_link_sources"."version" > 0),
	CONSTRAINT "institution_link_sources_state_ck" CHECK ("auth"."institution_link_sources"."state" in ('prepared','active','ended')),
	CONSTRAINT "institution_link_sources_subject_ck" CHECK (("auth"."institution_link_sources"."role" = 'aluno') = ("auth"."institution_link_sources"."subject_kind" = 'profile'))
);
--> statement-breakpoint
CREATE INDEX "institution_link_sources_scope_idx" ON "auth"."institution_link_sources" USING btree ("subject_id","subject_kind","institution_id","role");