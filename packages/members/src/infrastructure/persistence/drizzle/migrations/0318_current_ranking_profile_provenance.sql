ALTER TABLE "members"."league_membership" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."league_membership" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when account_id is null then user_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."league_membership" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."league_membership" ADD CONSTRAINT "league_membership_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."league_membership" ADD CONSTRAINT "league_membership_institution_origin_ck" CHECK ((
      ("members"."league_membership"."account_id" is not null and "members"."league_membership"."institution_profile_id" is null and "members"."league_membership"."institution_origin_sha256" is null)
      or ("members"."league_membership"."audience"='kids' and "members"."league_membership"."account_id" is null and
        "members"."league_membership"."institution_profile_id"="members"."league_membership"."user_id" and "members"."league_membership"."institution_origin_sha256" is not null)
    ) is true);