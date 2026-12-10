CREATE TABLE "institutions"."class_enrollments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"class_id" uuid NOT NULL,
	"registration_id" uuid NOT NULL,
	"profile_id" uuid,
	"status" text DEFAULT 'solicitada' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"activated_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"ended_reason" text,
	"delete_after" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "class_enrollments_status_check" CHECK ("institutions"."class_enrollments"."status" in ('solicitada','ativa','encerrada')),
	CONSTRAINT "class_enrollments_ended_reason_check" CHECK ("institutions"."class_enrollments"."ended_reason" is null or "institutions"."class_enrollments"."ended_reason" in ('saiu_da_escola','mudou_de_turma','fim_do_ano','equipe')),
	CONSTRAINT "class_enrollments_ended_at_check" CHECK (("institutions"."class_enrollments"."status" = 'encerrada') = ("institutions"."class_enrollments"."ended_at" is not null)),
	CONSTRAINT "class_enrollments_ended_reason_presence_check" CHECK (("institutions"."class_enrollments"."status" = 'encerrada') = ("institutions"."class_enrollments"."ended_reason" is not null)),
	CONSTRAINT "class_enrollments_delete_after_check" CHECK ("institutions"."class_enrollments"."delete_after" is null or "institutions"."class_enrollments"."status" = 'encerrada'),
	CONSTRAINT "class_enrollments_activated_check" CHECK ("institutions"."class_enrollments"."status" <> 'ativa' or "institutions"."class_enrollments"."activated_at" is not null)
);
--> statement-breakpoint
CREATE TABLE "institutions"."import_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"school_year_id" uuid NOT NULL,
	"status" text DEFAULT 'previa' NOT NULL,
	"file_name" varchar(200) NOT NULL,
	"row_count" integer NOT NULL,
	"rows" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"applied_at" timestamp with time zone,
	CONSTRAINT "import_batches_id_institution_uq" UNIQUE("id","institution_id"),
	CONSTRAINT "import_batches_status_check" CHECK ("institutions"."import_batches"."status" in ('previa','aplicada','descartada')),
	CONSTRAINT "import_batches_file_name_check" CHECK (char_length("institutions"."import_batches"."file_name") between 1 and 200),
	CONSTRAINT "import_batches_row_count_check" CHECK ("institutions"."import_batches"."row_count" between 0 and 500),
	CONSTRAINT "import_batches_rows_check" CHECK (jsonb_typeof("institutions"."import_batches"."rows") = 'array' and jsonb_array_length("institutions"."import_batches"."rows") <= 500),
	CONSTRAINT "import_batches_applied_check" CHECK (("institutions"."import_batches"."status" = 'aplicada') = ("institutions"."import_batches"."applied_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "institutions"."learner_registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"stable_key" varchar(200) NOT NULL,
	"name_key" varchar(200) NOT NULL,
	"full_name" varchar(120) NOT NULL,
	"birth_date" date NOT NULL,
	"class_name" varchar(40) NOT NULL,
	"class_id" uuid,
	"guardian_email" varchar(254),
	"source_batch_id" uuid,
	"status" text DEFAULT 'nova' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learner_registrations_id_institution_uq" UNIQUE("id","institution_id"),
	CONSTRAINT "learner_registrations_status_check" CHECK ("institutions"."learner_registrations"."status" in ('nova','matriculada','arquivada')),
	CONSTRAINT "learner_registrations_stable_key_check" CHECK ("institutions"."learner_registrations"."stable_key" ~ '^(ra|nome):' and char_length("institutions"."learner_registrations"."stable_key") between 4 and 200),
	CONSTRAINT "learner_registrations_name_key_check" CHECK ("institutions"."learner_registrations"."name_key" ~ '^nome:' and char_length("institutions"."learner_registrations"."name_key") between 6 and 200),
	CONSTRAINT "learner_registrations_full_name_check" CHECK (char_length("institutions"."learner_registrations"."full_name") between 3 and 120 and "institutions"."learner_registrations"."full_name" = btrim("institutions"."learner_registrations"."full_name")),
	CONSTRAINT "learner_registrations_class_name_check" CHECK (char_length("institutions"."learner_registrations"."class_name") between 1 and 40),
	CONSTRAINT "learner_registrations_guardian_email_check" CHECK ("institutions"."learner_registrations"."guardian_email" is null or ("institutions"."learner_registrations"."guardian_email" = lower("institutions"."learner_registrations"."guardian_email") and position('@' in "institutions"."learner_registrations"."guardian_email") > 1))
);
--> statement-breakpoint
ALTER TABLE "institutions"."class_enrollments" ADD CONSTRAINT "class_enrollments_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."class_enrollments" ADD CONSTRAINT "class_enrollments_class_fk" FOREIGN KEY ("class_id","institution_id") REFERENCES "institutions"."classes"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."class_enrollments" ADD CONSTRAINT "class_enrollments_registration_fk" FOREIGN KEY ("registration_id","institution_id") REFERENCES "institutions"."learner_registrations"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."import_batches" ADD CONSTRAINT "import_batches_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."import_batches" ADD CONSTRAINT "import_batches_school_year_fk" FOREIGN KEY ("school_year_id","institution_id") REFERENCES "institutions"."school_years"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."learner_registrations" ADD CONSTRAINT "learner_registrations_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."learner_registrations" ADD CONSTRAINT "learner_registrations_class_fk" FOREIGN KEY ("class_id","institution_id") REFERENCES "institutions"."classes"("id","institution_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."learner_registrations" ADD CONSTRAINT "learner_registrations_batch_fk" FOREIGN KEY ("source_batch_id","institution_id") REFERENCES "institutions"."import_batches"("id","institution_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "class_enrollments_open_uq" ON "institutions"."class_enrollments" USING btree ("institution_id","registration_id") WHERE "institutions"."class_enrollments"."status" in ('solicitada','ativa');--> statement-breakpoint
CREATE INDEX "class_enrollments_class_idx" ON "institutions"."class_enrollments" USING btree ("institution_id","class_id","status");--> statement-breakpoint
CREATE INDEX "class_enrollments_registration_idx" ON "institutions"."class_enrollments" USING btree ("institution_id","registration_id","created_at");--> statement-breakpoint
CREATE INDEX "import_batches_institution_idx" ON "institutions"."import_batches" USING btree ("institution_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "learner_registrations_stable_key_uq" ON "institutions"."learner_registrations" USING btree ("institution_id","stable_key");--> statement-breakpoint
CREATE INDEX "learner_registrations_name_key_idx" ON "institutions"."learner_registrations" USING btree ("institution_id","name_key");--> statement-breakpoint
CREATE INDEX "learner_registrations_name_idx" ON "institutions"."learner_registrations" USING btree ("institution_id","full_name");