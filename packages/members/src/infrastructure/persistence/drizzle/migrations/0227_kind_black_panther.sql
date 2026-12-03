CREATE TABLE "members"."learning_molda_objects" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"audience" text NOT NULL,
	"item_id" varchar(64) NOT NULL,
	"object_key" varchar(1024) NOT NULL,
	"not_before" timestamp (6) with time zone NOT NULL,
	"locked_at" timestamp (6) with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "learning_molda_objects_owner_ck" CHECK ((("members"."learning_molda_objects"."subject_kind"='adult_account' and "members"."learning_molda_objects"."audience"='adult' and "members"."learning_molda_objects"."creator_account_snapshot_id"="members"."learning_molda_objects"."subject_id") or ("members"."learning_molda_objects"."subject_kind"='learner_profile' and "members"."learning_molda_objects"."audience"='kids')) is true),
	CONSTRAINT "learning_molda_objects_attempts_ck" CHECK ("members"."learning_molda_objects"."attempts">=0),
	CONSTRAINT "learning_molda_objects_key_ck" CHECK (starts_with("members"."learning_molda_objects"."object_key",concat('subject-creations/v1/',"members"."learning_molda_objects"."subject_kind",'/creations/',case when "members"."learning_molda_objects"."subject_kind"='adult_account' then 'adult/' else '' end,"members"."learning_molda_objects"."subject_id"::text,'/molda/',"members"."learning_molda_objects"."item_id",'/')))
);
--> statement-breakpoint
ALTER TABLE "members"."canonical_creation_retirement_receipts" DROP CONSTRAINT "canonical_retirement_receipts_tool_ck";--> statement-breakpoint
ALTER TABLE "members"."learning_molda_objects" ADD CONSTRAINT "learning_molda_objects_generation_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "learning_molda_objects_key_uq" ON "members"."learning_molda_objects" USING btree ("object_key");--> statement-breakpoint
CREATE INDEX "learning_molda_objects_due_idx" ON "members"."learning_molda_objects" USING btree ("not_before");--> statement-breakpoint
CREATE INDEX "learning_molda_objects_subject_idx" ON "members"."learning_molda_objects" USING btree ("subject_kind","subject_id");--> statement-breakpoint
ALTER TABLE "members"."canonical_creation_retirement_receipts" ADD CONSTRAINT "canonical_retirement_receipts_tool_ck" CHECK ("members"."canonical_creation_retirement_receipts"."tool" in ('pinta','studio','molda'));