CREATE TABLE "institutions"."charges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"contract_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"month" char(7) NOT NULL,
	"seats" integer,
	"amount_cents" integer NOT NULL,
	"due_on" date NOT NULL,
	"status" text DEFAULT 'aberta' NOT NULL,
	"pix_text" text,
	"invoice_storage_key" varchar(300),
	"paid_at" timestamp with time zone,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "charges_kind_check" CHECK ("institutions"."charges"."kind" in ('mensal','implantacao')),
	CONSTRAINT "charges_status_check" CHECK ("institutions"."charges"."status" in ('aberta','paga','cancelada')),
	CONSTRAINT "charges_month_check" CHECK ("institutions"."charges"."month" ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
	CONSTRAINT "charges_seats_check" CHECK (("institutions"."charges"."kind" = 'mensal') = ("institutions"."charges"."seats" is not null) and ("institutions"."charges"."seats" is null or "institutions"."charges"."seats" > 0)),
	CONSTRAINT "charges_amount_check" CHECK ("institutions"."charges"."amount_cents" > 0),
	CONSTRAINT "charges_paid_check" CHECK (("institutions"."charges"."status" = 'paga') = ("institutions"."charges"."paid_at" is not null)),
	CONSTRAINT "charges_pix_text_check" CHECK ("institutions"."charges"."pix_text" is null or char_length("institutions"."charges"."pix_text") between 1 and 1000),
	CONSTRAINT "charges_invoice_key_check" CHECK ("institutions"."charges"."invoice_storage_key" is null or char_length("institutions"."charges"."invoice_storage_key") >= 1)
);
--> statement-breakpoint
CREATE TABLE "institutions"."class_teachers" (
	"class_id" uuid NOT NULL,
	"institution_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "class_teachers_pk" PRIMARY KEY("class_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "institutions"."classes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"school_year_id" uuid NOT NULL,
	"name" varchar(40) NOT NULL,
	"grade" text NOT NULL,
	"shift" text NOT NULL,
	"capacity" smallint DEFAULT 40 NOT NULL,
	"zappy_rule" text,
	"status" text DEFAULT 'ativa' NOT NULL,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "classes_id_institution_uq" UNIQUE("id","institution_id"),
	CONSTRAINT "classes_name_check" CHECK (char_length("institutions"."classes"."name") between 1 and 40 and "institutions"."classes"."name" = btrim("institutions"."classes"."name")),
	CONSTRAINT "classes_grade_check" CHECK ("institutions"."classes"."grade" in ('ef1','ef2','ef3','ef4','ef5','ef6','ef7','ef8','ef9','em1','em2','em3')),
	CONSTRAINT "classes_shift_check" CHECK ("institutions"."classes"."shift" in ('manha','tarde','integral','noite')),
	CONSTRAINT "classes_capacity_check" CHECK ("institutions"."classes"."capacity" between 1 and 40),
	CONSTRAINT "classes_zappy_rule_check" CHECK ("institutions"."classes"."zappy_rule" is null or ("institutions"."classes"."zappy_rule" in ('desligado','em_aula','livre') and "institutions"."classes"."grade" in ('em1','em2','em3'))),
	CONSTRAINT "classes_status_check" CHECK ("institutions"."classes"."status" in ('ativa','encerrada')),
	CONSTRAINT "classes_ended_check" CHECK (("institutions"."classes"."status" = 'encerrada') = ("institutions"."classes"."ended_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "institutions"."contract_modules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"contract_id" uuid NOT NULL,
	"institution_id" uuid NOT NULL,
	"module" text NOT NULL,
	"all_classes" boolean DEFAULT false NOT NULL,
	"class_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contract_modules_module_check" CHECK ("institutions"."contract_modules"."module" in ('biblioteca_escolar')),
	CONSTRAINT "contract_modules_class_ids_check" CHECK (jsonb_typeof("institutions"."contract_modules"."class_ids") = 'array' and ("institutions"."contract_modules"."all_classes" = false or jsonb_array_length("institutions"."contract_modules"."class_ids") = 0))
);
--> statement-breakpoint
CREATE TABLE "institutions"."contracts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"status" text DEFAULT 'rascunho' NOT NULL,
	"seats" integer NOT NULL,
	"max_teachers" smallint DEFAULT 4 NOT NULL,
	"price_bands" jsonb NOT NULL,
	"implantation_cents" integer NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date,
	"notice_on" date,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contracts_id_institution_uq" UNIQUE("id","institution_id"),
	CONSTRAINT "contracts_status_check" CHECK ("institutions"."contracts"."status" in ('rascunho','ativo','em_aviso','encerrado')),
	CONSTRAINT "contracts_seats_check" CHECK ("institutions"."contracts"."seats" between 20 and 5000),
	CONSTRAINT "contracts_max_teachers_check" CHECK ("institutions"."contracts"."max_teachers" between 1 and 4),
	CONSTRAINT "contracts_price_bands_check" CHECK (jsonb_typeof("institutions"."contracts"."price_bands") = 'array' and jsonb_array_length("institutions"."contracts"."price_bands") between 1 and 20),
	CONSTRAINT "contracts_implantation_check" CHECK ("institutions"."contracts"."implantation_cents" >= 0),
	CONSTRAINT "contracts_dates_check" CHECK ("institutions"."contracts"."ends_on" is null or "institutions"."contracts"."ends_on" >= "institutions"."contracts"."starts_on"),
	CONSTRAINT "contracts_notice_check" CHECK (("institutions"."contracts"."notice_on" is null or "institutions"."contracts"."status" in ('em_aviso','encerrado')) and ("institutions"."contracts"."status" <> 'em_aviso' or ("institutions"."contracts"."notice_on" is not null and "institutions"."contracts"."ends_on" is not null)))
);
--> statement-breakpoint
CREATE TABLE "institutions"."implantation_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"contract_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"title" varchar(120) NOT NULL,
	"detail" varchar(300),
	"scheduled_at" timestamp with time zone,
	"done_at" timestamp with time zone,
	"sort" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "implantation_steps_kind_check" CHECK ("institutions"."implantation_steps"."kind" in ('passo','encontro')),
	CONSTRAINT "implantation_steps_title_check" CHECK (char_length("institutions"."implantation_steps"."title") between 2 and 120 and "institutions"."implantation_steps"."title" = btrim("institutions"."implantation_steps"."title")),
	CONSTRAINT "implantation_steps_sort_check" CHECK ("institutions"."implantation_steps"."sort" between 0 and 999)
);
--> statement-breakpoint
CREATE TABLE "institutions"."school_years" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"label" varchar(40) NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"status" text DEFAULT 'planejado' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "school_years_id_institution_uq" UNIQUE("id","institution_id"),
	CONSTRAINT "school_years_status_check" CHECK ("institutions"."school_years"."status" in ('planejado','ativo','encerrado')),
	CONSTRAINT "school_years_label_check" CHECK (char_length("institutions"."school_years"."label") between 1 and 40 and "institutions"."school_years"."label" = btrim("institutions"."school_years"."label")),
	CONSTRAINT "school_years_dates_check" CHECK ("institutions"."school_years"."ends_on" > "institutions"."school_years"."starts_on")
);
--> statement-breakpoint
ALTER TABLE "institutions"."institutions" ADD COLUMN "unit_name" varchar(120);--> statement-breakpoint
ALTER TABLE "institutions"."charges" ADD CONSTRAINT "charges_contract_fk" FOREIGN KEY ("contract_id","institution_id") REFERENCES "institutions"."contracts"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."class_teachers" ADD CONSTRAINT "class_teachers_class_fk" FOREIGN KEY ("class_id","institution_id") REFERENCES "institutions"."classes"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."classes" ADD CONSTRAINT "classes_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."classes" ADD CONSTRAINT "classes_school_year_fk" FOREIGN KEY ("school_year_id","institution_id") REFERENCES "institutions"."school_years"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."contract_modules" ADD CONSTRAINT "contract_modules_contract_fk" FOREIGN KEY ("contract_id","institution_id") REFERENCES "institutions"."contracts"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."contracts" ADD CONSTRAINT "contracts_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."implantation_steps" ADD CONSTRAINT "implantation_steps_contract_fk" FOREIGN KEY ("contract_id","institution_id") REFERENCES "institutions"."contracts"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."school_years" ADD CONSTRAINT "school_years_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "charges_month_uq" ON "institutions"."charges" USING btree ("contract_id","kind","month") WHERE "institutions"."charges"."status" <> 'cancelada';--> statement-breakpoint
CREATE UNIQUE INDEX "charges_implantation_uq" ON "institutions"."charges" USING btree ("contract_id") WHERE "institutions"."charges"."kind" = 'implantacao' and "institutions"."charges"."status" <> 'cancelada';--> statement-breakpoint
CREATE INDEX "charges_institution_idx" ON "institutions"."charges" USING btree ("institution_id","month");--> statement-breakpoint
CREATE INDEX "class_teachers_user_idx" ON "institutions"."class_teachers" USING btree ("institution_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "classes_name_uq" ON "institutions"."classes" USING btree ("school_year_id","name");--> statement-breakpoint
CREATE INDEX "classes_institution_idx" ON "institutions"."classes" USING btree ("institution_id","school_year_id");--> statement-breakpoint
CREATE UNIQUE INDEX "contract_modules_module_uq" ON "institutions"."contract_modules" USING btree ("contract_id","module");--> statement-breakpoint
CREATE UNIQUE INDEX "contracts_in_force_uq" ON "institutions"."contracts" USING btree ("institution_id") WHERE "institutions"."contracts"."status" in ('ativo','em_aviso');--> statement-breakpoint
CREATE INDEX "contracts_institution_idx" ON "institutions"."contracts" USING btree ("institution_id","created_at");--> statement-breakpoint
CREATE INDEX "implantation_steps_institution_idx" ON "institutions"."implantation_steps" USING btree ("institution_id","sort");--> statement-breakpoint
CREATE UNIQUE INDEX "school_years_label_uq" ON "institutions"."school_years" USING btree ("institution_id","label");--> statement-breakpoint
CREATE UNIQUE INDEX "school_years_active_uq" ON "institutions"."school_years" USING btree ("institution_id") WHERE "institutions"."school_years"."status" = 'ativo';--> statement-breakpoint
ALTER TABLE "institutions"."institutions" ADD CONSTRAINT "institutions_unit_name_check" CHECK ("institutions"."institutions"."unit_name" is null or (char_length("institutions"."institutions"."unit_name") between 2 and 120 and "institutions"."institutions"."unit_name" = btrim("institutions"."institutions"."unit_name")));