CREATE TABLE "members"."subject_domain_origins" (
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"domain" text NOT NULL,
	"receipt_ref" uuid NOT NULL,
	"origin_kind" text NOT NULL,
	"source_kind" text NOT NULL,
	"source_frame_sha256" varchar(64) NOT NULL,
	"domain_snapshot_hash" varchar(64) NOT NULL,
	"review_receipt_ref" uuid,
	"review_receipt_hash" varchar(64),
	"review_disposition" text,
	"accepted_at" timestamp(6) with time zone NOT NULL,
	"origin_hash" varchar(64) NOT NULL,
	CONSTRAINT "subject_domain_origins_pk" PRIMARY KEY("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at","domain"),
	CONSTRAINT "subject_domain_origins_receipt_uq" UNIQUE("receipt_ref"),
	CONSTRAINT "subject_domain_origins_binding_uq" UNIQUE("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at","domain","receipt_ref","origin_hash"),
	CONSTRAINT "subject_domain_origins_kind_ck" CHECK ("members"."subject_domain_origins"."subject_kind" in ('adult_account','learner_profile') and
    ("members"."subject_domain_origins"."subject_kind"<>'adult_account' or "members"."subject_domain_origins"."creator_account_snapshot_id"="members"."subject_domain_origins"."subject_id")),
	CONSTRAINT "subject_domain_origins_domain_ck" CHECK ("members"."subject_domain_origins"."domain" in ('gamification','persona','curriculum','learning','certificates',
  'parent_controls','usage_time','creations','pensa','conversations')),
	CONSTRAINT "subject_domain_origins_dates_ck" CHECK (isfinite("members"."subject_domain_origins"."auth_created_at") and isfinite("members"."subject_domain_origins"."accepted_at") and "members"."subject_domain_origins"."accepted_at">="members"."subject_domain_origins"."auth_created_at"),
	CONSTRAINT "subject_domain_origins_proof_ck" CHECK ((
    ("members"."subject_domain_origins"."origin_kind"='empty_initialization' and "members"."subject_domain_origins"."source_kind" in ('current_learning_actor','guardian_subject_context_v1','learner_materialization_v2','own_parent_learning_v1','own_parent_lesson_creation_v1')
      and "members"."subject_domain_origins"."review_receipt_ref" is null and "members"."subject_domain_origins"."review_receipt_hash" is null and "members"."subject_domain_origins"."review_disposition" is null)
    or ("members"."subject_domain_origins"."origin_kind"='historical_review' and "members"."subject_domain_origins"."source_kind"='subject_generation_review_v1'
      and "members"."subject_domain_origins"."review_receipt_ref" is not null and "members"."subject_domain_origins"."review_receipt_hash" is not null and "members"."subject_domain_origins"."review_disposition"='confirmed_for_generation')
  ) is true),
	CONSTRAINT "subject_domain_origins_purpose_ck" CHECK (("members"."subject_domain_origins"."source_kind"<>'guardian_subject_context_v1' or "members"."subject_domain_origins"."domain"='parent_controls')
    and ("members"."subject_domain_origins"."source_kind"<>'learner_materialization_v2' or "members"."subject_domain_origins"."subject_kind"='learner_profile')
    and ("members"."subject_domain_origins"."source_kind"<>'own_parent_learning_v1' or ("members"."subject_domain_origins"."subject_kind"='adult_account' and "members"."subject_domain_origins"."domain" in ('curriculum','learning','certificates','gamification')))
    and ("members"."subject_domain_origins"."source_kind"<>'own_parent_lesson_creation_v1' or ("members"."subject_domain_origins"."subject_kind"='adult_account' and "members"."subject_domain_origins"."domain"='creations'))),
	CONSTRAINT "subject_domain_origins_hash_ck" CHECK ("members"."subject_domain_origins"."source_frame_sha256" ~ '^[0-9a-f]{64}$' and "members"."subject_domain_origins"."domain_snapshot_hash" ~ '^[0-9a-f]{64}$'
    and "members"."subject_domain_origins"."origin_hash"=encode(sha256(convert_to(concat_ws(chr(10),'subject-domain-origin-v1', "members"."subject_domain_origins"."receipt_ref"::text, "members"."subject_domain_origins"."subject_kind", "members"."subject_domain_origins"."subject_id"::text, "members"."subject_domain_origins"."creator_account_snapshot_id"::text, to_char("members"."subject_domain_origins"."auth_created_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'), "members"."subject_domain_origins"."domain", "members"."subject_domain_origins"."origin_kind", "members"."subject_domain_origins"."source_kind", "members"."subject_domain_origins"."source_frame_sha256", "members"."subject_domain_origins"."domain_snapshot_hash", coalesce("members"."subject_domain_origins"."review_receipt_ref"::text,'-'), coalesce("members"."subject_domain_origins"."review_receipt_hash",'-'), coalesce("members"."subject_domain_origins"."review_disposition",'-'), to_char("members"."subject_domain_origins"."accepted_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),'UTF8')),'hex'))
);
--> statement-breakpoint
CREATE TABLE "members"."subject_domain_review_receipts" (
	"receipt_ref" uuid PRIMARY KEY NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"domain" text NOT NULL,
	"operation_id" uuid NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"review_scope_hash" varchar(64) NOT NULL,
	"before_snapshot_hash" varchar(64) NOT NULL,
	"after_snapshot_hash" varchar(64) NOT NULL,
	"disposition_hash" varchar(64) NOT NULL,
	"disposition" text NOT NULL,
	"operator_account_id" uuid NOT NULL,
	"authority_frame_sha256" varchar(64) NOT NULL,
	"record" jsonb NOT NULL,
	"record_hash" varchar(64) NOT NULL,
	"accepted_at" timestamp(6) with time zone NOT NULL,
	"receipt_hash" varchar(64) NOT NULL,
	CONSTRAINT "subject_domain_review_operation_uq" UNIQUE("operation_id","domain"),
	CONSTRAINT "subject_domain_review_binding_uq" UNIQUE("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at","domain","receipt_ref","receipt_hash","disposition","after_snapshot_hash","authority_frame_sha256"),
	CONSTRAINT "subject_domain_review_kind_ck" CHECK ("members"."subject_domain_review_receipts"."subject_kind" in ('adult_account','learner_profile') and
    ("members"."subject_domain_review_receipts"."subject_kind"<>'adult_account' or "members"."subject_domain_review_receipts"."creator_account_snapshot_id"="members"."subject_domain_review_receipts"."subject_id")),
	CONSTRAINT "subject_domain_review_domain_ck" CHECK ("members"."subject_domain_review_receipts"."domain" in ('gamification','persona','curriculum','learning','certificates',
  'parent_controls','usage_time','creations','pensa','conversations')),
	CONSTRAINT "subject_domain_review_dates_ck" CHECK (isfinite("members"."subject_domain_review_receipts"."auth_created_at") and isfinite("members"."subject_domain_review_receipts"."accepted_at") and "members"."subject_domain_review_receipts"."accepted_at">="members"."subject_domain_review_receipts"."auth_created_at"),
	CONSTRAINT "subject_domain_review_record_ck" CHECK ((jsonb_typeof("members"."subject_domain_review_receipts"."record")='object'
      and "members"."subject_domain_review_receipts"."record"->>'version'='subject-domain-review-record-v1'
      and "members"."subject_domain_review_receipts"."record"#>>'{command,operationId}'="members"."subject_domain_review_receipts"."operation_id"::text
      and "members"."subject_domain_review_receipts"."record"#>>'{command,key,identity,kind}'="members"."subject_domain_review_receipts"."subject_kind"
      and "members"."subject_domain_review_receipts"."record"#>>'{command,key,domain}'="members"."subject_domain_review_receipts"."domain"
      and "members"."subject_domain_review_receipts"."record"#>>'{command,key,authCreatedAtUTC6}'=to_char("members"."subject_domain_review_receipts"."auth_created_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
      and "members"."subject_domain_review_receipts"."record"#>>'{command,disposition,state}'="members"."subject_domain_review_receipts"."disposition"
      and "members"."subject_domain_review_receipts"."record"#>>'{operatorAudit,accountId}'="members"."subject_domain_review_receipts"."operator_account_id"::text
      and "members"."subject_domain_review_receipts"."record"#>>'{operatorAudit,authorityFrameSha256}'="members"."subject_domain_review_receipts"."authority_frame_sha256"
      and case when "members"."subject_domain_review_receipts"."subject_kind"='adult_account' then
        "members"."subject_domain_review_receipts"."record"#>>'{command,key,identity,accountId}'="members"."subject_domain_review_receipts"."subject_id"::text
      else "members"."subject_domain_review_receipts"."record"#>>'{command,key,identity,profileId}'="members"."subject_domain_review_receipts"."subject_id"::text
        and "members"."subject_domain_review_receipts"."record"#>>'{command,key,identity,creatorAccountSnapshotId}'="members"."subject_domain_review_receipts"."creator_account_snapshot_id"::text end
    ) is true),
	CONSTRAINT "subject_domain_review_disposition_ck" CHECK ("members"."subject_domain_review_receipts"."disposition" in ('confirmed_for_generation','requires_resolution')),
	CONSTRAINT "subject_domain_review_hashes_ck" CHECK ("members"."subject_domain_review_receipts"."request_hash" ~ '^[0-9a-f]{64}$' and "members"."subject_domain_review_receipts"."review_scope_hash" ~ '^[0-9a-f]{64}$'
    and "members"."subject_domain_review_receipts"."before_snapshot_hash" ~ '^[0-9a-f]{64}$' and "members"."subject_domain_review_receipts"."after_snapshot_hash" ~ '^[0-9a-f]{64}$' and "members"."subject_domain_review_receipts"."disposition_hash" ~ '^[0-9a-f]{64}$'
    and "members"."subject_domain_review_receipts"."authority_frame_sha256" ~ '^[0-9a-f]{64}$' and "members"."subject_domain_review_receipts"."record_hash" ~ '^[0-9a-f]{64}$' and "members"."subject_domain_review_receipts"."receipt_hash"=encode(sha256(convert_to(concat_ws(chr(10),'subject-domain-review-v1', "members"."subject_domain_review_receipts"."receipt_ref"::text, "members"."subject_domain_review_receipts"."subject_kind", "members"."subject_domain_review_receipts"."subject_id"::text, "members"."subject_domain_review_receipts"."creator_account_snapshot_id"::text, to_char("members"."subject_domain_review_receipts"."auth_created_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'), "members"."subject_domain_review_receipts"."domain", "members"."subject_domain_review_receipts"."operation_id"::text, "members"."subject_domain_review_receipts"."request_hash", "members"."subject_domain_review_receipts"."review_scope_hash", "members"."subject_domain_review_receipts"."before_snapshot_hash", "members"."subject_domain_review_receipts"."after_snapshot_hash", "members"."subject_domain_review_receipts"."disposition_hash", "members"."subject_domain_review_receipts"."disposition", "members"."subject_domain_review_receipts"."operator_account_id"::text, "members"."subject_domain_review_receipts"."authority_frame_sha256", "members"."subject_domain_review_receipts"."record_hash", to_char("members"."subject_domain_review_receipts"."accepted_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')),'UTF8')),'hex'))
);
--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" ADD CONSTRAINT "subject_domain_origins_generation_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE restrict;--> statement-breakpoint
ALTER TABLE "members"."subject_domain_origins" ADD CONSTRAINT "subject_domain_origins_review_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at","domain","review_receipt_ref","review_receipt_hash","review_disposition","domain_snapshot_hash","source_frame_sha256") REFERENCES "members"."subject_domain_review_receipts"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at","domain","receipt_ref","receipt_hash","disposition","after_snapshot_hash","authority_frame_sha256") ON DELETE restrict ON UPDATE restrict;