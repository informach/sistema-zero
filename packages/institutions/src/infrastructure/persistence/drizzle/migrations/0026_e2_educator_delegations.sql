CREATE TABLE "institutions"."educator_delegations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"label" text NOT NULL,
	"actions" jsonb NOT NULL,
	"all_classes" boolean DEFAULT false NOT NULL,
	"class_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"formats" jsonb NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	"revoked_by" uuid,
	CONSTRAINT "educator_delegations_label_check" CHECK ("institutions"."educator_delegations"."label" in ('professor','tutor','monitor')),
	CONSTRAINT "educator_delegations_actions_check" CHECK (jsonb_typeof("institutions"."educator_delegations"."actions") = 'array' and jsonb_array_length("institutions"."educator_delegations"."actions") > 0 and "institutions"."educator_delegations"."actions" <@ '["select_content","schedule","conduct","assist","review_recording"]'::jsonb),
	CONSTRAINT "educator_delegations_formats_check" CHECK (jsonb_typeof("institutions"."educator_delegations"."formats") = 'array' and jsonb_array_length("institutions"."educator_delegations"."formats") > 0 and "institutions"."educator_delegations"."formats" <@ '["onsite","guided_group","classroom"]'::jsonb),
	CONSTRAINT "educator_delegations_class_ids_check" CHECK (jsonb_typeof("institutions"."educator_delegations"."class_ids") = 'array' and ("institutions"."educator_delegations"."all_classes" = (jsonb_array_length("institutions"."educator_delegations"."class_ids") = 0))),
	CONSTRAINT "educator_delegations_dates_check" CHECK ("institutions"."educator_delegations"."ends_on" is null or "institutions"."educator_delegations"."ends_on" >= "institutions"."educator_delegations"."starts_on"),
	CONSTRAINT "educator_delegations_revoked_check" CHECK (("institutions"."educator_delegations"."revoked_at" is null) = ("institutions"."educator_delegations"."revoked_by" is null))
);
--> statement-breakpoint
ALTER TABLE "institutions"."educator_delegations" ADD CONSTRAINT "educator_delegations_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "institutions"."institutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "educator_delegations_open_uq" ON "institutions"."educator_delegations" USING btree ("institution_id","user_id") WHERE "institutions"."educator_delegations"."revoked_at" is null;--> statement-breakpoint
CREATE INDEX "educator_delegations_user_idx" ON "institutions"."educator_delegations" USING btree ("user_id");