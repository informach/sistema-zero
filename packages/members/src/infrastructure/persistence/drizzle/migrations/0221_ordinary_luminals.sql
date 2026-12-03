CREATE TABLE "members"."canonical_creation_retirement_receipts" (
	"tool" text NOT NULL,
	"job_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"object_key_sha256" varchar(64) NOT NULL,
	"intent_sha256" varchar(64) NOT NULL,
	"receipt_sha256" varchar(64) NOT NULL,
	"completed_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "canonical_creation_retirement_receipts_tool_job_id_pk" PRIMARY KEY("tool","job_id"),
	CONSTRAINT "canonical_retirement_receipts_tool_ck" CHECK ("members"."canonical_creation_retirement_receipts"."tool" in ('pinta','studio')),
	CONSTRAINT "canonical_retirement_receipts_subject_ck" CHECK (("members"."canonical_creation_retirement_receipts"."subject_kind"='adult_account' and "members"."canonical_creation_retirement_receipts"."creator_account_snapshot_id"="members"."canonical_creation_retirement_receipts"."subject_id") or "members"."canonical_creation_retirement_receipts"."subject_kind"='learner_profile'),
	CONSTRAINT "canonical_retirement_receipts_hash_ck" CHECK ("members"."canonical_creation_retirement_receipts"."object_key_sha256" ~ '^[a-f0-9]{64}$' and "members"."canonical_creation_retirement_receipts"."intent_sha256" ~ '^[a-f0-9]{64}$' and "members"."canonical_creation_retirement_receipts"."receipt_sha256" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE INDEX "canonical_retirement_receipts_subject_idx" ON "members"."canonical_creation_retirement_receipts" USING btree ("subject_kind","subject_id");