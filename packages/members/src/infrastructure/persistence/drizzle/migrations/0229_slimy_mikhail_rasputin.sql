CREATE TABLE "members"."learning_lesson_creation_objects" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"operation_id" uuid NOT NULL,
	"tool" text NOT NULL,
	"block_id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"ticket_hash" varchar(64) NOT NULL,
	"object_key" varchar(1024) NOT NULL,
	"role" text NOT NULL,
	"gzip_sha256" varchar(64) NOT NULL,
	"bytes" integer NOT NULL,
	"not_before" timestamp (6) with time zone NOT NULL,
	"locked_at" timestamp (6) with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"completed_at" timestamp (6) with time zone,
	"receipt_hash" varchar(64),
	CONSTRAINT "learning_lesson_creation_objects_key_uq" UNIQUE("object_key"),
	CONSTRAINT "lesson_creation_objects_subject_ck" CHECK ((("members"."learning_lesson_creation_objects"."subject_kind"='adult_account' and "members"."learning_lesson_creation_objects"."creator_account_snapshot_id"="members"."learning_lesson_creation_objects"."subject_id") or "members"."learning_lesson_creation_objects"."subject_kind"='learner_profile') is true),
	CONSTRAINT "lesson_creation_objects_metadata_ck" CHECK (("members"."learning_lesson_creation_objects"."tool" in ('lesson-pinta','lesson-studio','lesson-molda') and "members"."learning_lesson_creation_objects"."role" in ('staged','main','part') and ("members"."learning_lesson_creation_objects"."role"<>'staged' or "members"."learning_lesson_creation_objects"."tool"='lesson-pinta') and ("members"."learning_lesson_creation_objects"."role"<>'part' or "members"."learning_lesson_creation_objects"."tool"='lesson-studio') and "members"."learning_lesson_creation_objects"."revision">0 and "members"."learning_lesson_creation_objects"."bytes">0 and "members"."learning_lesson_creation_objects"."bytes"<=41943040 and "members"."learning_lesson_creation_objects"."attempts">=0 and "members"."learning_lesson_creation_objects"."gzip_sha256" ~ '^[0-9a-f]{64}$' and "members"."learning_lesson_creation_objects"."ticket_hash" ~ '^[0-9a-f]{64}$') is true),
	CONSTRAINT "lesson_creation_objects_key_ck" CHECK (("members"."learning_lesson_creation_objects"."object_key" ~ (
    '^subject-lesson-creations/v1/' || "members"."learning_lesson_creation_objects"."subject_kind" || '/' || replace(to_char("members"."learning_lesson_creation_objects"."auth_created_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),'.','[.]') ||
    '/creations/' || case when "members"."learning_lesson_creation_objects"."subject_kind"='adult_account' then 'adult/' else '' end || "members"."learning_lesson_creation_objects"."subject_id"::text || '/' || "members"."learning_lesson_creation_objects"."tool" || '/' || "members"."learning_lesson_creation_objects"."block_id"::text || '/' ||
    case when "members"."learning_lesson_creation_objects"."role"='part' then 'parts/[0-9a-f]{64}[.]' || "members"."learning_lesson_creation_objects"."revision"::text || '[.]gz$'
      when "members"."learning_lesson_creation_objects"."role"='staged' then "members"."learning_lesson_creation_objects"."revision"::text || '[.]upload[.]gz$' else "members"."learning_lesson_creation_objects"."revision"::text || '[.]json[.]gz$' end
  )) is true),
	CONSTRAINT "lesson_creation_objects_completion_ck" CHECK ((("members"."learning_lesson_creation_objects"."completed_at" is null and "members"."learning_lesson_creation_objects"."receipt_hash" is null) or ("members"."learning_lesson_creation_objects"."completed_at" is not null and "members"."learning_lesson_creation_objects"."receipt_hash" is not null and "members"."learning_lesson_creation_objects"."receipt_hash" ~ '^[0-9a-f]{64}$' and "members"."learning_lesson_creation_objects"."attempts">0)) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."lesson_creation_intents" (
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"operation_id" uuid NOT NULL,
	"tool" text NOT NULL,
	"block_id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"request" jsonb NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"ticket" jsonb NOT NULL,
	"ticket_hash" varchar(64) NOT NULL,
	"accepted_at" timestamp (6) with time zone NOT NULL,
	"expires_at" timestamp (6) with time zone NOT NULL,
	"ack" jsonb,
	"ack_hash" varchar(64),
	"proof_hash" varchar(64),
	CONSTRAINT "lesson_creation_intents_pk" PRIMARY KEY("subject_kind","subject_id","operation_id"),
	CONSTRAINT "lesson_creation_intents_revision_uq" UNIQUE("subject_kind","subject_id","tool","block_id","revision"),
	CONSTRAINT "lesson_creation_intents_object_origin_uq" UNIQUE("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at","operation_id","tool","block_id","revision","ticket_hash"),
	CONSTRAINT "lesson_creation_intents_subject_ck" CHECK ((("members"."lesson_creation_intents"."subject_kind"='adult_account' and "members"."lesson_creation_intents"."creator_account_snapshot_id"="members"."lesson_creation_intents"."subject_id") or "members"."lesson_creation_intents"."subject_kind"='learner_profile') is true),
	CONSTRAINT "lesson_creation_intents_tool_ck" CHECK (("members"."lesson_creation_intents"."tool" in ('lesson-pinta','lesson-studio','lesson-molda') and "members"."lesson_creation_intents"."revision">0) is true),
	CONSTRAINT "lesson_creation_intents_window_ck" CHECK (("members"."lesson_creation_intents"."expires_at"="members"."lesson_creation_intents"."accepted_at"+interval '600 seconds') is true),
	CONSTRAINT "lesson_creation_intents_record_ck" CHECK ((jsonb_typeof("members"."lesson_creation_intents"."request")='object' and jsonb_typeof("members"."lesson_creation_intents"."ticket")='object' and "members"."lesson_creation_intents"."request_hash" ~ '^[0-9a-f]{64}$' and "members"."lesson_creation_intents"."ticket_hash" ~ '^[0-9a-f]{64}$') is true),
	CONSTRAINT "lesson_creation_intents_correlation_ck" CHECK ((
    "members"."lesson_creation_intents"."ticket"->>'protocol'='lesson-creation-intent-v1' and "members"."lesson_creation_intents"."ticket"->>'operationId'="members"."lesson_creation_intents"."operation_id"::text
    and "members"."lesson_creation_intents"."ticket"->>'tool'="members"."lesson_creation_intents"."tool" and "members"."lesson_creation_intents"."ticket"->>'blockId'="members"."lesson_creation_intents"."block_id"::text
    and "members"."lesson_creation_intents"."ticket"->>'revision'="members"."lesson_creation_intents"."revision"::text and "members"."lesson_creation_intents"."ticket"->>'requestHash'="members"."lesson_creation_intents"."request_hash"
    and "members"."lesson_creation_intents"."ticket"->'curriculum'->>'blockId'="members"."lesson_creation_intents"."block_id"::text
    and "members"."lesson_creation_intents"."ticket"->>'generationCreatedAt'=to_char("members"."lesson_creation_intents"."auth_created_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
    and "members"."lesson_creation_intents"."ticket"->'identity'->>'kind'="members"."lesson_creation_intents"."subject_kind"
    and (case when "members"."lesson_creation_intents"."subject_kind"='adult_account' then "members"."lesson_creation_intents"."ticket"->'identity'->>'accountId'="members"."lesson_creation_intents"."subject_id"::text
      else "members"."lesson_creation_intents"."ticket"->'identity'->>'profileId'="members"."lesson_creation_intents"."subject_id"::text and "members"."lesson_creation_intents"."ticket"->'identity'->>'creatorAccountSnapshotId'="members"."lesson_creation_intents"."creator_account_snapshot_id"::text end)
    and "members"."lesson_creation_intents"."request"->>'operationId'="members"."lesson_creation_intents"."operation_id"::text and "members"."lesson_creation_intents"."request"->>'tool'="members"."lesson_creation_intents"."tool"
    and "members"."lesson_creation_intents"."request"->>'blockId'="members"."lesson_creation_intents"."block_id"::text
  ) is true),
	CONSTRAINT "lesson_creation_intents_ack_ck" CHECK ((("members"."lesson_creation_intents"."ack" is null and "members"."lesson_creation_intents"."ack_hash" is null and "members"."lesson_creation_intents"."proof_hash" is null) or ("members"."lesson_creation_intents"."ack" is not null and jsonb_typeof("members"."lesson_creation_intents"."ack")='object' and "members"."lesson_creation_intents"."ack_hash" is not null and "members"."lesson_creation_intents"."ack_hash" ~ '^[0-9a-f]{64}$' and "members"."lesson_creation_intents"."proof_hash" is not null and "members"."lesson_creation_intents"."proof_hash" ~ '^[0-9a-f]{64}$')) is true)
);
--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" ADD CONSTRAINT "lesson_creation_objects_intent_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at","operation_id","tool","block_id","revision","ticket_hash") REFERENCES "members"."lesson_creation_intents"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at","operation_id","tool","block_id","revision","ticket_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" ADD CONSTRAINT "lesson_creation_objects_generation_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."lesson_creation_intents" ADD CONSTRAINT "lesson_creation_intents_generation_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "learning_lesson_creation_objects_due_idx" ON "members"."learning_lesson_creation_objects" USING btree ("not_before");--> statement-breakpoint
CREATE INDEX "learning_lesson_creation_objects_subject_idx" ON "members"."learning_lesson_creation_objects" USING btree ("subject_kind","subject_id","tool","block_id");--> statement-breakpoint
CREATE INDEX "lesson_creation_intents_expiry_idx" ON "members"."lesson_creation_intents" USING btree ("expires_at");