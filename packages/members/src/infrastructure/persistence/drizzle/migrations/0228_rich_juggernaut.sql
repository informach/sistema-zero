CREATE TABLE "members"."numbered_creation_intents" (
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"operation_id" uuid NOT NULL,
	"tool" text NOT NULL,
	"item_id" varchar(64) NOT NULL,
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
	CONSTRAINT "numbered_creation_intents_pk" PRIMARY KEY("subject_kind","subject_id","operation_id"),
	CONSTRAINT "numbered_creation_intents_revision_uq" UNIQUE("subject_kind","subject_id","tool","item_id","revision"),
	CONSTRAINT "numbered_creation_intents_subject_ck" CHECK ((("members"."numbered_creation_intents"."subject_kind"='adult_account' and "members"."numbered_creation_intents"."creator_account_snapshot_id"="members"."numbered_creation_intents"."subject_id") or "members"."numbered_creation_intents"."subject_kind"='learner_profile') is true),
	CONSTRAINT "numbered_creation_intents_tool_ck" CHECK ("members"."numbered_creation_intents"."tool" in ('pinta','molda') and "members"."numbered_creation_intents"."revision">0),
	CONSTRAINT "numbered_creation_intents_window_ck" CHECK ("members"."numbered_creation_intents"."expires_at"="members"."numbered_creation_intents"."accepted_at"+interval '600 seconds'),
	CONSTRAINT "numbered_creation_intents_record_ck" CHECK ((jsonb_typeof("members"."numbered_creation_intents"."request")='object' and jsonb_typeof("members"."numbered_creation_intents"."ticket")='object' and "members"."numbered_creation_intents"."request_hash" ~ '^[0-9a-f]{64}$' and "members"."numbered_creation_intents"."ticket_hash" ~ '^[0-9a-f]{64}$') is true),
	CONSTRAINT "numbered_creation_intents_ack_ck" CHECK ((("members"."numbered_creation_intents"."ack" is null and "members"."numbered_creation_intents"."ack_hash" is null and "members"."numbered_creation_intents"."proof_hash" is null) or ("members"."numbered_creation_intents"."ack" is not null and jsonb_typeof("members"."numbered_creation_intents"."ack")='object' and "members"."numbered_creation_intents"."ack_hash" is not null and "members"."numbered_creation_intents"."ack_hash" ~ '^[0-9a-f]{64}$' and "members"."numbered_creation_intents"."proof_hash" is not null and "members"."numbered_creation_intents"."proof_hash" ~ '^[0-9a-f]{64}$')) is true)
);
--> statement-breakpoint
ALTER TABLE "members"."numbered_creation_intents" ADD CONSTRAINT "numbered_creation_intents_generation_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "numbered_creation_intents_expiry_idx" ON "members"."numbered_creation_intents" USING btree ("expires_at");