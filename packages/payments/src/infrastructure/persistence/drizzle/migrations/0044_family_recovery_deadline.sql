ALTER TABLE "payments"."subscription_recovery_cases" DROP CONSTRAINT "subscription_recovery_notice_check";--> statement-breakpoint
ALTER TABLE "payments"."subscription_recovery_cases" ADD CONSTRAINT "subscription_recovery_notice_check" CHECK ((
    ("payments"."subscription_recovery_cases"."initial_notice_id" is null and "payments"."subscription_recovery_cases"."initial_notice_accepted_at" is null and "payments"."subscription_recovery_cases"."deadline_at" is null)
    or ("payments"."subscription_recovery_cases"."initial_notice_id" is not null and "payments"."subscription_recovery_cases"."initial_notice_accepted_at" is not null and "payments"."subscription_recovery_cases"."deadline_at" is not null
      and "payments"."subscription_recovery_cases"."initial_notice_accepted_at" >= "payments"."subscription_recovery_cases"."opened_at"
      and "payments"."subscription_recovery_cases"."deadline_at" = (case when "payments"."subscription_recovery_cases"."policy"->>'program' = 'family' and "payments"."subscription_recovery_cases"."policy"->>'paidThrough' is not null
      then ("payments"."subscription_recovery_cases"."policy"->>'paidThrough')::timestamptz else "payments"."subscription_recovery_cases"."initial_notice_accepted_at" end) + (("payments"."subscription_recovery_cases"."policy"->>'windowDays')::integer * interval '86400 seconds'))
  ));