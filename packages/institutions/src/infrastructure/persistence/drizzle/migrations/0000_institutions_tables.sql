CREATE SCHEMA "institutions";
--> statement-breakpoint
CREATE TABLE "institutions"."institution_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"code" varchar(32) NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"disabled_at" timestamp with time zone,
	CONSTRAINT "institution_codes_code_check" CHECK ("institutions"."institution_codes"."code" ~ '^[A-Z0-9][A-Z0-9-]{2,30}[A-Z0-9]$' and position('--' in "institutions"."institution_codes"."code") = 0),
	CONSTRAINT "institution_codes_status_check" CHECK ("institutions"."institution_codes"."status" in ('active','disabled'))
);
--> statement-breakpoint
CREATE TABLE "institutions"."institutions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"name" varchar(160) NOT NULL,
	"slug" varchar(64) NOT NULL,
	"contract_modes" text[] NOT NULL,
	"status" text DEFAULT 'preparando' NOT NULL,
	"document" varchar(14),
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "institutions_kind_check" CHECK ("institutions"."institutions"."kind" in ('escola','clinica','parceira')),
	CONSTRAINT "institutions_status_check" CHECK ("institutions"."institutions"."status" in ('preparando','em_uso','pausada','encerrada')),
	CONSTRAINT "institutions_contract_modes_check" CHECK (cardinality("institutions"."institutions"."contract_modes") between 1 and 4 and "institutions"."institutions"."contract_modes" <@ array['grade','codigo','vagas','programa']::text[]),
	CONSTRAINT "institutions_grade_only_school_check" CHECK ("institutions"."institutions"."kind" = 'escola' or not ('grade' = any("institutions"."institutions"."contract_modes"))),
	CONSTRAINT "institutions_slug_check" CHECK ("institutions"."institutions"."slug" ~ '^[a-z0-9](?:[a-z0-9-]{1,62})[a-z0-9]$'),
	CONSTRAINT "institutions_document_check" CHECK ("institutions"."institutions"."document" is null or "institutions"."institutions"."document" ~ '^[0-9A-Z]{12}[0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "institutions"."invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"email" varchar(254) NOT NULL,
	"role" text NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"invited_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"accepted_user_id" uuid,
	CONSTRAINT "invitations_role_check" CHECK ("institutions"."invitations"."role" in ('gestao','coordenacao','professor','profissional')),
	CONSTRAINT "invitations_status_check" CHECK ("institutions"."invitations"."status" in ('pending','accepted','revoked')),
	CONSTRAINT "invitations_email_check" CHECK ("institutions"."invitations"."email" = lower("institutions"."invitations"."email") and position('@' in "institutions"."invitations"."email") > 1),
	CONSTRAINT "invitations_token_hash_check" CHECK ("institutions"."invitations"."token_hash" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
CREATE TABLE "institutions"."staff_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"actor_name" varchar(160),
	"reason" varchar(500) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "staff_entries_reason_check" CHECK (char_length(btrim("institutions"."staff_entries"."reason")) >= 10)
);
--> statement-breakpoint
ALTER TABLE "institutions"."institution_codes" ADD CONSTRAINT "institution_codes_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."invitations" ADD CONSTRAINT "invitations_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."staff_entries" ADD CONSTRAINT "staff_entries_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "institution_codes_code_uq" ON "institutions"."institution_codes" USING btree ("code");--> statement-breakpoint
CREATE INDEX "institution_codes_institution_idx" ON "institutions"."institution_codes" USING btree ("institution_id");--> statement-breakpoint
CREATE UNIQUE INDEX "institutions_slug_uq" ON "institutions"."institutions" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "invitations_token_hash_uq" ON "institutions"."invitations" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "invitations_pending_email_uq" ON "institutions"."invitations" USING btree ("institution_id","email") WHERE "institutions"."invitations"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "invitations_institution_idx" ON "institutions"."invitations" USING btree ("institution_id","created_at");--> statement-breakpoint
CREATE INDEX "staff_entries_institution_idx" ON "institutions"."staff_entries" USING btree ("institution_id","created_at");