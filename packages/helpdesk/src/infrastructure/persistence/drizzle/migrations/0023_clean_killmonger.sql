CREATE TABLE "helpdesk"."team_absences" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"user_name" text NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"covered_by_user_id" uuid,
	"covered_by_name" text,
	"note" text,
	"created_by" uuid NOT NULL,
	"created_by_name" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "team_absences_range_ck" CHECK ("helpdesk"."team_absences"."starts_on" <= "helpdesk"."team_absences"."ends_on"),
	CONSTRAINT "team_absences_cover_ck" CHECK (("helpdesk"."team_absences"."covered_by_user_id" is null) = ("helpdesk"."team_absences"."covered_by_name" is null)),
	CONSTRAINT "team_absences_cover_other_ck" CHECK ("helpdesk"."team_absences"."covered_by_user_id" is null or "helpdesk"."team_absences"."covered_by_user_id" <> "helpdesk"."team_absences"."user_id")
);
--> statement-breakpoint
CREATE TABLE "helpdesk"."team_item_assignments" (
	"item_key" text PRIMARY KEY NOT NULL,
	"queue" text NOT NULL,
	"assignee_user_id" uuid NOT NULL,
	"assignee_name" text NOT NULL,
	"assigned_by" uuid NOT NULL,
	"assigned_by_name" text NOT NULL,
	"assigned_at" timestamp with time zone NOT NULL,
	CONSTRAINT "team_item_assignments_queue_ck" CHECK ("helpdesk"."team_item_assignments"."queue" in ('duvidas', 'ajuda', 'projetos', 'recados', 'comunidade', 'protegidos')),
	CONSTRAINT "team_item_assignments_key_ck" CHECK (char_length("helpdesk"."team_item_assignments"."item_key") between 3 and 300)
);
--> statement-breakpoint
CREATE TABLE "helpdesk"."team_members" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"active" boolean NOT NULL,
	"planned_hours" integer NOT NULL,
	"reserve_hours" integer NOT NULL,
	"updated_by" uuid NOT NULL,
	"updated_by_name" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "team_members_hours_ck" CHECK ("helpdesk"."team_members"."planned_hours" between 0 and 60 and "helpdesk"."team_members"."reserve_hours" between 0 and 60),
	CONSTRAINT "team_members_name_ck" CHECK (char_length("helpdesk"."team_members"."name") between 1 and 120)
);
--> statement-breakpoint
CREATE TABLE "helpdesk"."team_queues" (
	"key" text PRIMARY KEY NOT NULL,
	"owner_user_id" uuid,
	"owner_name" text,
	"substitute_user_id" uuid,
	"substitute_name" text,
	"deadline_hours" integer NOT NULL,
	"updated_by" uuid NOT NULL,
	"updated_by_name" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "team_queues_key_ck" CHECK ("helpdesk"."team_queues"."key" in ('duvidas', 'ajuda', 'projetos', 'recados', 'comunidade', 'protegidos')),
	CONSTRAINT "team_queues_deadline_ck" CHECK ("helpdesk"."team_queues"."deadline_hours" between 1 and 720),
	CONSTRAINT "team_queues_owner_ck" CHECK (("helpdesk"."team_queues"."owner_user_id" is null) = ("helpdesk"."team_queues"."owner_name" is null)),
	CONSTRAINT "team_queues_substitute_ck" CHECK (("helpdesk"."team_queues"."substitute_user_id" is null) = ("helpdesk"."team_queues"."substitute_name" is null)),
	CONSTRAINT "team_queues_distinct_ck" CHECK ("helpdesk"."team_queues"."owner_user_id" is null or "helpdesk"."team_queues"."substitute_user_id" is null or "helpdesk"."team_queues"."owner_user_id" <> "helpdesk"."team_queues"."substitute_user_id")
);
--> statement-breakpoint
CREATE INDEX "team_absences_ends_idx" ON "helpdesk"."team_absences" USING btree ("ends_on");--> statement-breakpoint
CREATE INDEX "team_item_assignments_assigned_idx" ON "helpdesk"."team_item_assignments" USING btree ("assigned_at");