CREATE TABLE "members"."creation_profile_origins" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"origin" text NOT NULL,
	"institution_profile_id" uuid GENERATED ALWAYS AS (case when origin='institutional' then profile_id else null end) STORED,
	"institution_origin_sha256" varchar(64),
	"recorded_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "creation_profile_origins_kind_ck" CHECK ((("members"."creation_profile_origins"."origin"='legacy_file_write' and "members"."creation_profile_origins"."institution_profile_id" is null and "members"."creation_profile_origins"."institution_origin_sha256" is null) or ("members"."creation_profile_origins"."origin"='institutional' and "members"."creation_profile_origins"."institution_profile_id"="members"."creation_profile_origins"."profile_id" and "members"."creation_profile_origins"."institution_origin_sha256" is not null and "members"."creation_profile_origins"."institution_origin_sha256" ~ '^[a-f0-9]{64}$')) is true)
);
--> statement-breakpoint
ALTER TABLE "members"."creation_profile_origins" ADD CONSTRAINT "creation_profile_origins_institution_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;