ALTER TABLE "members"."creator_journey_course_grants" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."gamification_profiles" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."kids_journey_earned" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."mastery_awards" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."mastery_submissions" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."creator_journey_course_grants" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when account_id is null then user_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."creator_journey_course_grants" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."gamification_profiles" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when account_id is null then user_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."gamification_profiles" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."kids_journey_earned" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when account_id is null then user_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."kids_journey_earned" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."mastery_awards" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when account_id is null then user_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."mastery_awards" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."mastery_submissions" ADD COLUMN "institution_profile_id" uuid GENERATED ALWAYS AS (case when account_id is null then user_id else null end) STORED;--> statement-breakpoint
ALTER TABLE "members"."mastery_submissions" ADD COLUMN "institution_origin_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "members"."creator_journey_course_grants" ADD CONSTRAINT "creator_journey_course_grants_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."gamification_profiles" ADD CONSTRAINT "gamification_profiles_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."kids_journey_earned" ADD CONSTRAINT "kids_journey_earned_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."mastery_awards" ADD CONSTRAINT "mastery_awards_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."mastery_submissions" ADD CONSTRAINT "mastery_submissions_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creator_journey_course_grants" ADD CONSTRAINT "creator_journey_course_grants_institution_origin_ck" CHECK ((
      ("members"."creator_journey_course_grants"."account_id" is not null and "members"."creator_journey_course_grants"."institution_profile_id" is null and "members"."creator_journey_course_grants"."institution_origin_sha256" is null)
      or ("members"."creator_journey_course_grants"."audience"='kids' and "members"."creator_journey_course_grants"."account_id" is null and
        "members"."creator_journey_course_grants"."institution_profile_id"="members"."creator_journey_course_grants"."user_id" and "members"."creator_journey_course_grants"."institution_origin_sha256" is not null)
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."gamification_profiles" ADD CONSTRAINT "gamification_profiles_institution_origin_ck" CHECK ((
      ("members"."gamification_profiles"."account_id" is not null and "members"."gamification_profiles"."institution_profile_id" is null and "members"."gamification_profiles"."institution_origin_sha256" is null)
      or ("members"."gamification_profiles"."audience"='kids' and "members"."gamification_profiles"."account_id" is null and
        "members"."gamification_profiles"."institution_profile_id"="members"."gamification_profiles"."user_id" and "members"."gamification_profiles"."institution_origin_sha256" is not null)
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."kids_journey_earned" ADD CONSTRAINT "kids_journey_earned_institution_origin_ck" CHECK ((
      ("members"."kids_journey_earned"."account_id" is not null and "members"."kids_journey_earned"."institution_profile_id" is null and "members"."kids_journey_earned"."institution_origin_sha256" is null)
      or (true and "members"."kids_journey_earned"."account_id" is null and
        "members"."kids_journey_earned"."institution_profile_id"="members"."kids_journey_earned"."user_id" and "members"."kids_journey_earned"."institution_origin_sha256" is not null)
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."mastery_awards" ADD CONSTRAINT "mastery_awards_institution_origin_ck" CHECK ((
      ("members"."mastery_awards"."account_id" is not null and "members"."mastery_awards"."institution_profile_id" is null and "members"."mastery_awards"."institution_origin_sha256" is null)
      or ("members"."mastery_awards"."audience"='kids' and "members"."mastery_awards"."account_id" is null and
        "members"."mastery_awards"."institution_profile_id"="members"."mastery_awards"."user_id" and "members"."mastery_awards"."institution_origin_sha256" is not null)
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."mastery_submissions" ADD CONSTRAINT "mastery_submissions_institution_origin_ck" CHECK ((
      ("members"."mastery_submissions"."account_id" is not null and "members"."mastery_submissions"."institution_profile_id" is null and "members"."mastery_submissions"."institution_origin_sha256" is null)
      or ("members"."mastery_submissions"."audience"='kids' and "members"."mastery_submissions"."account_id" is null and
        "members"."mastery_submissions"."institution_profile_id"="members"."mastery_submissions"."user_id" and "members"."mastery_submissions"."institution_origin_sha256" is not null)
    ) is true);