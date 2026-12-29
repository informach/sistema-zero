CREATE TABLE "members"."showcase_publication_receipts" (
	"thread_id" uuid PRIMARY KEY NOT NULL,
	"fact_hash" varchar(64) NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid,
	"institution_profile_id" uuid GENERATED ALWAYS AS (case when creator_account_snapshot_id is null then subject_id else null end) STORED,
	"institution_origin_sha256" varchar(64),
	"subject_created_at" text,
	"course_id" uuid NOT NULL,
	"state" text NOT NULL,
	"completed_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "showcase_publication_receipts_institution_origin_ck" CHECK ((
      ("members"."showcase_publication_receipts"."creator_account_snapshot_id" is not null and "members"."showcase_publication_receipts"."institution_profile_id" is null and "members"."showcase_publication_receipts"."institution_origin_sha256" is null)
      or ("members"."showcase_publication_receipts"."subject_kind"='learner_profile' and "members"."showcase_publication_receipts"."creator_account_snapshot_id" is null and
        "members"."showcase_publication_receipts"."institution_profile_id"="members"."showcase_publication_receipts"."subject_id" and "members"."showcase_publication_receipts"."institution_origin_sha256" is not null)
    ) is true),
	CONSTRAINT "showcase_publication_receipts_kind_ck" CHECK ((("members"."showcase_publication_receipts"."subject_kind"='adult_account' and "members"."showcase_publication_receipts"."creator_account_snapshot_id"="members"."showcase_publication_receipts"."subject_id" and "members"."showcase_publication_receipts"."creator_account_snapshot_id" is not null and "members"."showcase_publication_receipts"."subject_created_at" is null) or ("members"."showcase_publication_receipts"."subject_kind"='learner_profile' and "members"."showcase_publication_receipts"."subject_created_at" is not null and "members"."showcase_publication_receipts"."subject_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$')) is true),
	CONSTRAINT "showcase_publication_receipts_hash_ck" CHECK ("members"."showcase_publication_receipts"."fact_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "showcase_publication_receipts_state_ck" CHECK ("members"."showcase_publication_receipts"."state" in ('applied','ignored_subject_ended'))
);
--> statement-breakpoint
ALTER TABLE "members"."showcase_publication_receipts" ADD CONSTRAINT "showcase_publication_receipts_institution_origin_fk" FOREIGN KEY ("institution_profile_id","institution_origin_sha256") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256") ON DELETE restrict ON UPDATE no action;