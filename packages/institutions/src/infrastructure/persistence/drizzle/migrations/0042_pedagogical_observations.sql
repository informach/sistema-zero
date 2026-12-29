CREATE TABLE "institutions"."assignment_pedagogical_observations" (
	"id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"institution_id" uuid NOT NULL,
	"assignment_id" uuid NOT NULL,
	"class_enrollment_id" uuid NOT NULL,
	"record" jsonb NOT NULL,
	CONSTRAINT "assignment_pedagogical_observations_pk" PRIMARY KEY("id","revision"),
	CONSTRAINT "assignment_pedagogical_observations_revision_check" CHECK ("institutions"."assignment_pedagogical_observations"."revision" >= 1)
);
--> statement-breakpoint
ALTER TABLE "institutions"."assignment_pedagogical_observations" ADD CONSTRAINT "assignment_pedagogical_observations_recipient_fk" FOREIGN KEY ("assignment_id","class_enrollment_id","institution_id") REFERENCES "institutions"."assignment_students"("assignment_id","class_enrollment_id","institution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "assignment_pedagogical_observations_recipient_idx" ON "institutions"."assignment_pedagogical_observations" USING btree ("institution_id","assignment_id","class_enrollment_id");