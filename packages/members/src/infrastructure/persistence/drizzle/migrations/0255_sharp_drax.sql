CREATE TABLE "members"."activity_guardian_demo_revisions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"demo_id" uuid NOT NULL,
	"step_id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"sha256" varchar(64) NOT NULL,
	"bytes" integer NOT NULL,
	"storage_key" text NOT NULL,
	"operation_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_guardian_demo_revisions_step_uq" UNIQUE("demo_id","step_id","revision"),
	CONSTRAINT "activity_guardian_demo_revisions_values_check" CHECK ("members"."activity_guardian_demo_revisions"."revision" >= 1 and "members"."activity_guardian_demo_revisions"."sha256" ~ '^[0-9a-f]{64}$' and "members"."activity_guardian_demo_revisions"."bytes" between 2 and 2097152)
);
--> statement-breakpoint
CREATE TABLE "members"."activity_guardian_demos" (
	"id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"library_id" uuid NOT NULL,
	"activity_id" uuid NOT NULL,
	"revision_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"operation_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_guardian_demos_target_uq" UNIQUE("account_id","revision_id","variant_id")
);
--> statement-breakpoint
ALTER TABLE "members"."activity_guardian_demo_revisions" ADD CONSTRAINT "activity_guardian_demo_revisions_demo_id_activity_guardian_demos_id_fk" FOREIGN KEY ("demo_id") REFERENCES "members"."activity_guardian_demos"("id") ON DELETE restrict ON UPDATE no action;