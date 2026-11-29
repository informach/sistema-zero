CREATE TABLE "auth"."institution_links" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"institution_id" uuid NOT NULL,
	"institution_kind" text NOT NULL,
	"role" text NOT NULL,
	"grade" text,
	"status" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "institution_links_subject_kind_ck" CHECK ("auth"."institution_links"."subject_kind" in ('account','profile')),
	CONSTRAINT "institution_links_institution_kind_ck" CHECK ("auth"."institution_links"."institution_kind" in ('escola','clinica','parceira')),
	CONSTRAINT "institution_links_role_ck" CHECK ("auth"."institution_links"."role" in ('gestao','coordenacao','professor','profissional','aluno')),
	CONSTRAINT "institution_links_status_ck" CHECK ("auth"."institution_links"."status" in ('pending','active','ended')),
	CONSTRAINT "institution_links_subject_role_ck" CHECK (("auth"."institution_links"."role" = 'aluno') = ("auth"."institution_links"."subject_kind" = 'profile')),
	CONSTRAINT "institution_links_grade_ck" CHECK ("auth"."institution_links"."grade" is null or ("auth"."institution_links"."role" = 'aluno' and "auth"."institution_links"."grade" in ('ef1','ef2','ef3','ef4','ef5','ef6','ef7','ef8','ef9','em1','em2','em3'))),
	CONSTRAINT "institution_links_ended_ck" CHECK ("auth"."institution_links"."status" <> 'ended' or "auth"."institution_links"."ends_at" is not null),
	CONSTRAINT "institution_links_period_ck" CHECK ("auth"."institution_links"."status" = 'ended' or "auth"."institution_links"."ends_at" is null or "auth"."institution_links"."ends_at" > "auth"."institution_links"."starts_at")
);
--> statement-breakpoint
CREATE INDEX "institution_links_subject_idx" ON "auth"."institution_links" USING btree ("subject_id");--> statement-breakpoint
CREATE UNIQUE INDEX "institution_links_open_uq" ON "auth"."institution_links" USING btree ("subject_id","institution_id","role") WHERE status <> 'ended';