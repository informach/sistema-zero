ALTER TABLE "members"."activity_attempts" DROP CONSTRAINT "activity_attempts_origin_check";--> statement-breakpoint
ALTER TABLE "members"."activity_attempts" DROP CONSTRAINT "activity_attempts_owner_check";--> statement-breakpoint
ALTER TABLE "members"."activity_attempts" ADD CONSTRAINT "activity_attempts_origin_check" CHECK ("members"."activity_attempts"."origin_kind" in ('family_library', 'workshop', 'institution_assignment', 'team_study') and "members"."activity_attempts"."origin" ->> 'kind' = "members"."activity_attempts"."origin_kind");--> statement-breakpoint
ALTER TABLE "members"."activity_attempts" ADD CONSTRAINT "activity_attempts_owner_check" CHECK ((
        "members"."activity_attempts"."origin_kind" = 'institution_assignment'
        or ("members"."activity_attempts"."origin_kind" = 'team_study' and "members"."activity_attempts"."creator_account_id" is not null
          and "members"."activity_attempts"."family_id" is null and "members"."activity_attempts"."shared_session_id" is null
          and "members"."activity_attempts"."origin"->>'profileId' = "members"."activity_attempts"."profile_id"::text)
        or ("members"."activity_attempts"."origin_kind" in ('family_library', 'workshop') and "members"."activity_attempts"."family_id" is not null and ("members"."activity_attempts"."creator_account_id" is not null or "members"."activity_attempts"."institution_origin_sha256" is not null))
      ) is true);