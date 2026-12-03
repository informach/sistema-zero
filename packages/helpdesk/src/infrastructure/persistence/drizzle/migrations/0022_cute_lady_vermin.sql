CREATE TABLE "helpdesk"."protected_hub_reports" (
	"requester_kind" text NOT NULL,
	"requester_id" uuid NOT NULL,
	"operation_id" uuid NOT NULL,
	"command_hash" text NOT NULL,
	"ticket_id" uuid NOT NULL,
	"evidence" jsonb NOT NULL,
	"evidence_sha256" text NOT NULL,
	"automatic_conflicts" uuid[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "protected_hub_reports_requester_kind_requester_id_operation_id_pk" PRIMARY KEY("requester_kind","requester_id","operation_id"),
	CONSTRAINT "protected_hub_report_kind_ck" CHECK ("helpdesk"."protected_hub_reports"."requester_kind" in ('adult_account','learner_profile')),
	CONSTRAINT "protected_hub_report_hash_ck" CHECK ("helpdesk"."protected_hub_reports"."command_hash" ~ '^[0-9a-f]{64}$' and "helpdesk"."protected_hub_reports"."evidence_sha256" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "protected_hub_report_reporter_ck" CHECK (("helpdesk"."protected_hub_reports"."evidence"->'reporter'->>'subjectKind'="helpdesk"."protected_hub_reports"."requester_kind" and ("helpdesk"."protected_hub_reports"."evidence"->'reporter'->>'subjectId')::uuid="helpdesk"."protected_hub_reports"."requester_id") is true),
	CONSTRAINT "protected_hub_report_conflict_ck" CHECK (("helpdesk"."protected_hub_reports"."automatic_conflicts"=case when "helpdesk"."protected_hub_reports"."evidence"->'evidence'->'author'->>'subjectKind'='adult_account' then array[("helpdesk"."protected_hub_reports"."evidence"->'evidence'->'author'->>'subjectId')::uuid] else array[]::uuid[] end) is true)
);
--> statement-breakpoint
ALTER TABLE "helpdesk"."protected_hub_reports" ADD CONSTRAINT "protected_hub_reports_ticket_id_tickets_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "helpdesk"."tickets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "protected_hub_report_ticket_uq" ON "helpdesk"."protected_hub_reports" USING btree ("ticket_id");