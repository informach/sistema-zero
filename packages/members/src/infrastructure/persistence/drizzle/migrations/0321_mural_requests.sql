CREATE TABLE "members"."mural_requests" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"project_id" varchar(128) NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"cover" text,
	"status" text NOT NULL,
	"refusal_note" text,
	"play_id" uuid,
	"created_at" timestamp with time zone NOT NULL,
	"decided_at" timestamp with time zone,
	"published_at" timestamp with time zone,
	CONSTRAINT "mural_requests_status_check" CHECK ("members"."mural_requests"."status" in ('pendente', 'aprovado', 'recusado', 'publicado')),
	CONSTRAINT "mural_requests_title_check" CHECK (char_length("members"."mural_requests"."title") between 1 and 120),
	CONSTRAINT "mural_requests_description_check" CHECK ("members"."mural_requests"."description" is null or char_length("members"."mural_requests"."description") between 1 and 140),
	CONSTRAINT "mural_requests_cover_check" CHECK ("members"."mural_requests"."cover" is null or ("members"."mural_requests"."cover" like 'data:image/%' and char_length("members"."mural_requests"."cover") <= 20000)),
	CONSTRAINT "mural_requests_refusal_check" CHECK (("members"."mural_requests"."refusal_note" is null or ("members"."mural_requests"."status" = 'recusado' and char_length("members"."mural_requests"."refusal_note") between 1 and 140))),
	CONSTRAINT "mural_requests_decision_check" CHECK (("members"."mural_requests"."status" = 'pendente') = ("members"."mural_requests"."decided_at" is null)),
	CONSTRAINT "mural_requests_published_check" CHECK (("members"."mural_requests"."status" = 'publicado') = ("members"."mural_requests"."published_at" is not null and "members"."mural_requests"."play_id" is not null))
);
--> statement-breakpoint
CREATE INDEX "mural_requests_profile_idx" ON "members"."mural_requests" USING btree ("profile_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "mural_requests_open_uq" ON "members"."mural_requests" USING btree ("profile_id","project_id") WHERE "members"."mural_requests"."status" in ('pendente', 'aprovado');