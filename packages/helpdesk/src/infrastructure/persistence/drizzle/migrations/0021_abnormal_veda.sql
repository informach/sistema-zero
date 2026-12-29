CREATE TYPE "helpdesk"."ticket_protection" AS ENUM('standard', 'protected');--> statement-breakpoint
CREATE TYPE "helpdesk"."ticket_purpose" AS ENUM('support', 'financial', 'privacy', 'safety');--> statement-breakpoint
CREATE TYPE "helpdesk"."ticket_requester_kind" AS ENUM('adult_account', 'learner_profile');--> statement-breakpoint
CREATE TABLE "helpdesk"."ticket_access_exclusions" (
	"ticket_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "ticket_access_exclusions_ticket_id_account_id_pk" PRIMARY KEY("ticket_id","account_id"),
	CONSTRAINT "ticket_access_exclusions_reason_check" CHECK ("helpdesk"."ticket_access_exclusions"."reason" in ('accused', 'conflict'))
);
--> statement-breakpoint
ALTER TABLE "helpdesk"."tickets" ALTER COLUMN "requester_email" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "helpdesk"."tickets" ADD COLUMN "purpose" "helpdesk"."ticket_purpose" DEFAULT 'support' NOT NULL;--> statement-breakpoint
ALTER TABLE "helpdesk"."tickets" ADD COLUMN "protection" "helpdesk"."ticket_protection" DEFAULT 'standard' NOT NULL;--> statement-breakpoint
ALTER TABLE "helpdesk"."tickets" ADD COLUMN "subject_kind" text DEFAULT 'account' NOT NULL;--> statement-breakpoint
ALTER TABLE "helpdesk"."tickets" ADD COLUMN "subject_id" uuid;--> statement-breakpoint
ALTER TABLE "helpdesk"."tickets" ADD COLUMN "requester_kind" "helpdesk"."ticket_requester_kind" DEFAULT 'adult_account' NOT NULL;--> statement-breakpoint
ALTER TABLE "helpdesk"."tickets" ADD COLUMN "requester_profile_id" uuid;--> statement-breakpoint
ALTER TABLE "helpdesk"."ticket_access_exclusions" ADD CONSTRAINT "ticket_access_exclusions_ticket_id_tickets_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "helpdesk"."tickets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ticket_access_exclusions_account_idx" ON "helpdesk"."ticket_access_exclusions" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "tickets_protection_idx" ON "helpdesk"."tickets" USING btree ("protection","last_message_at") WHERE "helpdesk"."tickets"."protection" = 'protected';--> statement-breakpoint
ALTER TABLE "helpdesk"."tickets" ADD CONSTRAINT "tickets_protection_check" CHECK (("helpdesk"."tickets"."purpose" in ('privacy', 'safety')) = ("helpdesk"."tickets"."protection" = 'protected'));--> statement-breakpoint
ALTER TABLE "helpdesk"."tickets" ADD CONSTRAINT "tickets_subject_check" CHECK ("helpdesk"."tickets"."subject_kind" in ('account', 'family', 'profile', 'order', 'security_case') and ("helpdesk"."tickets"."subject_kind" = 'account' or "helpdesk"."tickets"."subject_id" is not null));--> statement-breakpoint
ALTER TABLE "helpdesk"."tickets" ADD CONSTRAINT "tickets_requester_check" CHECK (("helpdesk"."tickets"."requester_kind" = 'adult_account' and "helpdesk"."tickets"."requester_email" is not null and "helpdesk"."tickets"."requester_profile_id" is null) or ("helpdesk"."tickets"."requester_kind" = 'learner_profile' and "helpdesk"."tickets"."requester_email" is null and "helpdesk"."tickets"."requester_account_id" is null and "helpdesk"."tickets"."requester_profile_id" is not null and "helpdesk"."tickets"."protection" = 'protected' and "helpdesk"."tickets"."source" = 'portal' and "helpdesk"."tickets"."subject_kind" = 'profile' and "helpdesk"."tickets"."subject_id" = "helpdesk"."tickets"."requester_profile_id"));--> statement-breakpoint
ALTER TABLE "helpdesk"."tickets" ADD CONSTRAINT "tickets_protected_ai_check" CHECK ("helpdesk"."tickets"."protection" = 'standard' or ("helpdesk"."tickets"."ai_status" in ('idle', 'skipped') and "helpdesk"."tickets"."ai_summary" is null and "helpdesk"."tickets"."ai_draft" is null and "helpdesk"."tickets"."ai_classification" is null and "helpdesk"."tickets"."handling_mode" = 'human'));