CREATE TABLE "institutions"."courtesies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"slot" smallint NOT NULL,
	"status" text DEFAULT 'indicada' NOT NULL,
	"email" varchar(254) NOT NULL,
	"child_name" varchar(80) NOT NULL,
	"indicated_via" text NOT NULL,
	"indicated_by" uuid NOT NULL,
	"indicated_by_name" varchar(160),
	"indicated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"invite_expires_at" timestamp with time zone NOT NULL,
	"account_id" uuid,
	"enrollment_id" uuid,
	"accepted_at" timestamp with time zone,
	"granted_month" varchar(7),
	"access_until" timestamp with time zone,
	"renewal_stopped_at" timestamp with time zone,
	"renewal_stopped_by" uuid,
	"ending_notified_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"ended_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "courtesies_slot_check" CHECK ("institutions"."courtesies"."slot" between 1 and 50),
	CONSTRAINT "courtesies_status_check" CHECK ("institutions"."courtesies"."status" in ('indicada','ativa','encerrada','cancelada')),
	CONSTRAINT "courtesies_email_check" CHECK ("institutions"."courtesies"."email" = lower("institutions"."courtesies"."email") and position('@' in "institutions"."courtesies"."email") > 1),
	CONSTRAINT "courtesies_child_name_check" CHECK (char_length(btrim("institutions"."courtesies"."child_name")) >= 3),
	CONSTRAINT "courtesies_indicated_via_check" CHECK ("institutions"."courtesies"."indicated_via" in ('instituicao','equipe')),
	CONSTRAINT "courtesies_granted_month_check" CHECK ("institutions"."courtesies"."granted_month" is null or "institutions"."courtesies"."granted_month" ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
	CONSTRAINT "courtesies_ended_reason_check" CHECK ("institutions"."courtesies"."ended_reason" is null or "institutions"."courtesies"."ended_reason" in ('contagem','parada','inscricao','instituicao','prazo','cancelada')),
	CONSTRAINT "courtesies_active_check" CHECK ("institutions"."courtesies"."status" <> 'ativa' or ("institutions"."courtesies"."account_id" is not null and "institutions"."courtesies"."enrollment_id" is not null and "institutions"."courtesies"."accepted_at" is not null and "institutions"."courtesies"."granted_month" is not null and "institutions"."courtesies"."access_until" is not null)),
	CONSTRAINT "courtesies_ended_check" CHECK (("institutions"."courtesies"."status" in ('encerrada','cancelada')) = ("institutions"."courtesies"."ended_at" is not null) and ("institutions"."courtesies"."status" in ('encerrada','cancelada')) = ("institutions"."courtesies"."ended_reason" is not null)),
	CONSTRAINT "courtesies_granted_check" CHECK (("institutions"."courtesies"."granted_month" is null) = ("institutions"."courtesies"."access_until" is null))
);
--> statement-breakpoint
CREATE TABLE "institutions"."courtesy_counts" (
	"institution_id" uuid PRIMARY KEY NOT NULL,
	"paying_families" integer DEFAULT 0 NOT NULL,
	"counted_on" date NOT NULL,
	"counted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "courtesy_counts_paying_families_check" CHECK ("institutions"."courtesy_counts"."paying_families" >= 0)
);
--> statement-breakpoint
CREATE TABLE "institutions"."courtesy_grants" (
	"courtesy_id" uuid NOT NULL,
	"institution_id" uuid NOT NULL,
	"month" varchar(7) NOT NULL,
	"source_id" varchar(120) NOT NULL,
	"delivery_id" varchar(120) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'pendente' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_status" integer,
	"granted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "courtesy_grants_pk" PRIMARY KEY("courtesy_id","month"),
	CONSTRAINT "courtesy_grants_month_check" CHECK ("institutions"."courtesy_grants"."month" ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
	CONSTRAINT "courtesy_grants_status_check" CHECK ("institutions"."courtesy_grants"."status" in ('pendente','liberada','recusada')),
	CONSTRAINT "courtesy_grants_granted_check" CHECK (("institutions"."courtesy_grants"."status" = 'liberada') = ("institutions"."courtesy_grants"."granted_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "institutions"."enrollment_plans" DROP CONSTRAINT "enrollment_plans_source_check";--> statement-breakpoint
ALTER TABLE "institutions"."enrollments" ADD CONSTRAINT "enrollments_id_institution_uq" UNIQUE("id","institution_id");--> statement-breakpoint
ALTER TABLE "institutions"."courtesies" ADD CONSTRAINT "courtesies_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."courtesies" ADD CONSTRAINT "courtesies_enrollment_fk" FOREIGN KEY ("enrollment_id","institution_id") REFERENCES "institutions"."enrollments"("id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."courtesy_counts" ADD CONSTRAINT "courtesy_counts_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."courtesy_grants" ADD CONSTRAINT "courtesy_grants_courtesy_id_courtesies_id_fk" FOREIGN KEY ("courtesy_id") REFERENCES "institutions"."courtesies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."courtesy_grants" ADD CONSTRAINT "courtesy_grants_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "courtesies_open_slot_uq" ON "institutions"."courtesies" USING btree ("institution_id","slot") WHERE "institutions"."courtesies"."status" in ('indicada','ativa');--> statement-breakpoint
CREATE UNIQUE INDEX "courtesies_open_email_uq" ON "institutions"."courtesies" USING btree ("institution_id","email") WHERE "institutions"."courtesies"."status" in ('indicada','ativa');--> statement-breakpoint
CREATE UNIQUE INDEX "courtesies_open_account_uq" ON "institutions"."courtesies" USING btree ("institution_id","account_id") WHERE "institutions"."courtesies"."status" in ('indicada','ativa') and "institutions"."courtesies"."account_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "courtesies_open_enrollment_uq" ON "institutions"."courtesies" USING btree ("enrollment_id") WHERE "institutions"."courtesies"."status" in ('indicada','ativa') and "institutions"."courtesies"."enrollment_id" is not null;--> statement-breakpoint
CREATE INDEX "courtesies_institution_idx" ON "institutions"."courtesies" USING btree ("institution_id","indicated_at");--> statement-breakpoint
CREATE INDEX "courtesies_cycle_idx" ON "institutions"."courtesies" USING btree ("status","access_until");--> statement-breakpoint
ALTER TABLE "institutions"."enrollment_plans" ADD CONSTRAINT "enrollment_plans_source_check" CHECK ("institutions"."enrollment_plans"."plan_source" in ('pagamento','plano-existente','cortesia'));