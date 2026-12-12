ALTER TABLE "helpdesk"."protected_hub_reports" DROP CONSTRAINT "protected_hub_report_reporter_ck";--> statement-breakpoint
ALTER TABLE "helpdesk"."protected_hub_reports" ADD CONSTRAINT "protected_hub_report_reporter_ck" CHECK (((
        "helpdesk"."protected_hub_reports"."evidence"->'reporter'->>'subjectKind'="helpdesk"."protected_hub_reports"."requester_kind"
        and ("helpdesk"."protected_hub_reports"."evidence"->'reporter'->>'subjectId')::uuid="helpdesk"."protected_hub_reports"."requester_id"
      ) or (
        "helpdesk"."protected_hub_reports"."requester_kind"='adult_account'
        and "helpdesk"."protected_hub_reports"."evidence"->'reporter'->>'subjectKind'='learner_profile'
        and ("helpdesk"."protected_hub_reports"."evidence"->'reporter'->>'subjectId')::uuid is not null
        and "helpdesk"."protected_hub_reports"."evidence"->'reporter'->>'subjectCreatedAt' is not null
      )) is true);