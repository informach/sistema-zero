CREATE TABLE "institutions"."workshop_offerings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"course_title" varchar(200) NOT NULL,
	"format" text NOT NULL,
	"title" varchar(120) NOT NULL,
	"logistics" varchar(1000) DEFAULT '' NOT NULL,
	"lessons" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'ativa' NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workshop_offerings_format_check" CHECK ("institutions"."workshop_offerings"."format" in ('onsite','guided_group','classroom')),
	CONSTRAINT "workshop_offerings_status_check" CHECK ("institutions"."workshop_offerings"."status" in ('ativa','arquivada')),
	CONSTRAINT "workshop_offerings_lessons_check" CHECK (jsonb_typeof("institutions"."workshop_offerings"."lessons") = 'array' and jsonb_array_length("institutions"."workshop_offerings"."lessons") between 1 and 24),
	CONSTRAINT "workshop_offerings_version_check" CHECK ("institutions"."workshop_offerings"."version" >= 1),
	CONSTRAINT "workshop_offerings_title_check" CHECK (length(btrim("institutions"."workshop_offerings"."title")) >= 3)
);
--> statement-breakpoint
ALTER TABLE "institutions"."workshop_offerings" ADD CONSTRAINT "workshop_offerings_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "workshop_offerings_institution_idx" ON "institutions"."workshop_offerings" USING btree ("institution_id","status");