CREATE TABLE "members"."creation_subject_erasures" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid,
	"transaction_id" text DEFAULT pg_current_xact_id()::text NOT NULL,
	"prefixes" jsonb NOT NULL,
	"receipt" jsonb NOT NULL,
	"not_before" timestamp (6) with time zone NOT NULL,
	"locked_at" timestamp (6) with time zone,
	"revision" integer DEFAULT 1 NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"completed_at" timestamp (6) with time zone,
	"created_at" timestamp (6) with time zone NOT NULL,
	"updated_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "creation_subject_erasures_subject_ck" CHECK ((("members"."creation_subject_erasures"."subject_kind"='adult_account' and "members"."creation_subject_erasures"."creator_account_snapshot_id"="members"."creation_subject_erasures"."subject_id") or "members"."creation_subject_erasures"."subject_kind"='learner_profile') is true),
	CONSTRAINT "creation_subject_erasures_prefixes_ck" CHECK ((jsonb_typeof("members"."creation_subject_erasures"."prefixes")='array' and octet_length("members"."creation_subject_erasures"."prefixes"::text)<=1048576 and strpos("members"."creation_subject_erasures"."prefixes"::text,'@')=0 and (("members"."creation_subject_erasures"."subject_kind"='learner_profile' and replace("members"."creation_subject_erasures"."prefixes"::text,"members"."creation_subject_erasures"."subject_id"::text,'@') ~ '^."(creations/@/|creations/@/(studio|pinta|molda|lesson-studio|lesson-pinta|lesson-molda)/|creations/@/lesson-submissions/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/|subject-creations/v1/learner_profile/creations/@/|subject-lesson-creations/v1/learner_profile/[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}Z/creations/@/)"(, "(creations/@/|creations/@/(studio|pinta|molda|lesson-studio|lesson-pinta|lesson-molda)/|creations/@/lesson-submissions/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/|subject-creations/v1/learner_profile/creations/@/|subject-lesson-creations/v1/learner_profile/[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}Z/creations/@/)")*.$') or ("members"."creation_subject_erasures"."subject_kind"='adult_account' and replace("members"."creation_subject_erasures"."prefixes"::text,"members"."creation_subject_erasures"."subject_id"::text,'@') ~ '^."(creations/adult/@/|creations/@/lesson-submissions/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/|subject-creations/v1/adult_account/creations/adult/@/|subject-lesson-creations/v1/adult_account/[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}Z/creations/adult/@/)"(, "(creations/adult/@/|creations/@/lesson-submissions/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/|subject-creations/v1/adult_account/creations/adult/@/|subject-lesson-creations/v1/adult_account/[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}Z/creations/adult/@/)")*.$'))) is true),
	CONSTRAINT "creation_subject_erasures_state_ck" CHECK ((jsonb_typeof("members"."creation_subject_erasures"."receipt")='object' and "members"."creation_subject_erasures"."transaction_id" ~ '^[0-9]+$' and "members"."creation_subject_erasures"."attempts">=0 and ("members"."creation_subject_erasures"."last_error" is null or char_length("members"."creation_subject_erasures"."last_error")<=1000) and ("members"."creation_subject_erasures"."completed_at" is null or "members"."creation_subject_erasures"."locked_at" is null) and "members"."creation_subject_erasures"."revision">=1) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."learner_profile_erasure_fences" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"operation_id" uuid NOT NULL,
	"fenced_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "creation_subject_erasures_subject_uq" ON "members"."creation_subject_erasures" USING btree ("subject_kind","subject_id");--> statement-breakpoint
CREATE INDEX "creation_subject_erasures_due_idx" ON "members"."creation_subject_erasures" USING btree ("not_before") WHERE "members"."creation_subject_erasures"."completed_at" is null;