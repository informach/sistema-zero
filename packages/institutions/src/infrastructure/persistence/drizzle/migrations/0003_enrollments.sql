CREATE TABLE "institutions"."enrollment_plans" (
	"enrollment_id" uuid PRIMARY KEY NOT NULL,
	"institution_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"plan_source" text NOT NULL,
	"plan_sku" text NOT NULL,
	"offer_slug" varchar(140),
	"lead_id" uuid,
	"confirmed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enrollment_plans_source_check" CHECK ("institutions"."enrollment_plans"."plan_source" in ('pagamento','plano-existente')),
	CONSTRAINT "enrollment_plans_sku_check" CHECK ("institutions"."enrollment_plans"."plan_sku" in ('comunidade-dos-criadores','plano-familia-codigo')),
	CONSTRAINT "enrollment_plans_lead_check" CHECK ("institutions"."enrollment_plans"."plan_source" <> 'pagamento' or "institutions"."enrollment_plans"."lead_id" is not null)
);
--> statement-breakpoint
CREATE TABLE "institutions"."enrollments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"code_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"profile_id" uuid,
	"child_name" varchar(80) NOT NULL,
	"child_birth_date" date,
	"child_ref" varchar(80) NOT NULL,
	"grade" text,
	"professional_user_id" uuid,
	"professional_name" varchar(80),
	"status" text DEFAULT 'aguardando_pagamento' NOT NULL,
	"authorization_version" varchar(64) NOT NULL,
	"authorization_text" text NOT NULL,
	"authorized_at" timestamp with time zone NOT NULL,
	"auth_link_id" uuid,
	"confirmed_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"ended_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enrollments_status_check" CHECK ("institutions"."enrollments"."status" in ('aguardando_pagamento','aguardando_crianca','confirmada','cancelada','encerrada')),
	CONSTRAINT "enrollments_grade_check" CHECK ("institutions"."enrollments"."grade" is null or "institutions"."enrollments"."grade" in ('ef1','ef2','ef3','ef4','ef5','ef6','ef7','ef8','ef9','em1','em2','em3')),
	CONSTRAINT "enrollments_ended_by_check" CHECK ("institutions"."enrollments"."ended_by" is null or "institutions"."enrollments"."ended_by" in ('familia','instituicao','equipe')),
	CONSTRAINT "enrollments_child_ref_check" CHECK ("institutions"."enrollments"."child_ref" ~ '^(profile:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|novo:[0-9a-f]{64})$'),
	CONSTRAINT "enrollments_authorization_text_check" CHECK (char_length("institutions"."enrollments"."authorization_text") <= 2000),
	CONSTRAINT "enrollments_confirmed_check" CHECK ("institutions"."enrollments"."status" <> 'confirmada' or ("institutions"."enrollments"."profile_id" is not null and "institutions"."enrollments"."auth_link_id" is not null and "institutions"."enrollments"."confirmed_at" is not null)),
	CONSTRAINT "enrollments_waiting_child_check" CHECK ("institutions"."enrollments"."status" <> 'aguardando_crianca' or "institutions"."enrollments"."confirmed_at" is not null),
	CONSTRAINT "enrollments_ended_check" CHECK (("institutions"."enrollments"."status" in ('cancelada','encerrada')) = ("institutions"."enrollments"."ended_at" is not null)),
	CONSTRAINT "enrollments_birth_check" CHECK ("institutions"."enrollments"."child_birth_date" is null or ("institutions"."enrollments"."status" = 'aguardando_pagamento' and "institutions"."enrollments"."profile_id" is null))
);
--> statement-breakpoint
ALTER TABLE "institutions"."enrollment_plans" ADD CONSTRAINT "enrollment_plans_enrollment_id_enrollments_id_fk" FOREIGN KEY ("enrollment_id") REFERENCES "institutions"."enrollments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."enrollment_plans" ADD CONSTRAINT "enrollment_plans_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."enrollments" ADD CONSTRAINT "enrollments_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."enrollments" ADD CONSTRAINT "enrollments_code_id_institution_codes_id_fk" FOREIGN KEY ("code_id") REFERENCES "institutions"."institution_codes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "enrollment_plans_institution_idx" ON "institutions"."enrollment_plans" USING btree ("institution_id","plan_source");--> statement-breakpoint
CREATE UNIQUE INDEX "enrollment_plans_lead_payment_uq" ON "institutions"."enrollment_plans" USING btree ("lead_id") WHERE "institutions"."enrollment_plans"."plan_source" = 'pagamento';--> statement-breakpoint
CREATE INDEX "enrollments_institution_idx" ON "institutions"."enrollments" USING btree ("institution_id","created_at");--> statement-breakpoint
CREATE INDEX "enrollments_account_idx" ON "institutions"."enrollments" USING btree ("account_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "enrollments_open_child_uq" ON "institutions"."enrollments" USING btree ("institution_id","account_id","child_ref") WHERE "institutions"."enrollments"."status" in ('aguardando_pagamento','aguardando_crianca','confirmada');