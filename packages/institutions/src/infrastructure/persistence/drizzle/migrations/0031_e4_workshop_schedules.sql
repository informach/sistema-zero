CREATE TABLE "institutions"."workshop_schedules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"offering_id" uuid NOT NULL,
	"offering_version" integer NOT NULL,
	"offering_title" varchar(120) NOT NULL,
	"format" text NOT NULL,
	"class_id" uuid NOT NULL,
	"conductor_user_ids" jsonb NOT NULL,
	"encounters" jsonb NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'agendada' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"previous_id" uuid,
	"replaced_by_id" uuid,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"cancelled_at" timestamp with time zone,
	"cancelled_by" uuid,
	CONSTRAINT "workshop_schedules_status_check" CHECK ("institutions"."workshop_schedules"."status" in ('agendada','reagendada','cancelada')),
	CONSTRAINT "workshop_schedules_format_check" CHECK ("institutions"."workshop_schedules"."format" in ('onsite','guided_group','classroom')),
	CONSTRAINT "workshop_schedules_lists_check" CHECK (jsonb_typeof("institutions"."workshop_schedules"."conductor_user_ids") = 'array' and jsonb_array_length("institutions"."workshop_schedules"."conductor_user_ids") between 1 and 4 and jsonb_typeof("institutions"."workshop_schedules"."encounters") = 'array' and jsonb_array_length("institutions"."workshop_schedules"."encounters") between 1 and 24),
	CONSTRAINT "workshop_schedules_period_check" CHECK ("institutions"."workshop_schedules"."ends_at" > "institutions"."workshop_schedules"."starts_at"),
	CONSTRAINT "workshop_schedules_version_check" CHECK ("institutions"."workshop_schedules"."version" >= 1),
	CONSTRAINT "workshop_schedules_replaced_check" CHECK (("institutions"."workshop_schedules"."status" = 'reagendada') = ("institutions"."workshop_schedules"."replaced_by_id" is not null)),
	CONSTRAINT "workshop_schedules_cancelled_check" CHECK (("institutions"."workshop_schedules"."status" = 'cancelada') = ("institutions"."workshop_schedules"."cancelled_at" is not null and "institutions"."workshop_schedules"."cancelled_by" is not null))
);
--> statement-breakpoint
ALTER TABLE "institutions"."workshop_schedules" ADD CONSTRAINT "workshop_schedules_offering_fk" FOREIGN KEY ("offering_id","institution_id") REFERENCES "institutions"."workshop_offerings"("id","institution_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "institutions"."workshop_schedules" ADD CONSTRAINT "workshop_schedules_class_fk" FOREIGN KEY ("class_id","institution_id") REFERENCES "institutions"."classes"("id","institution_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "workshop_schedules_period_idx" ON "institutions"."workshop_schedules" USING btree ("institution_id","status","starts_at","ends_at");