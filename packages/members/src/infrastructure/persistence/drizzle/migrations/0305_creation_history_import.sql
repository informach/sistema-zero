CREATE TABLE "members"."creation_history_import_rows" (
	"commit_id" uuid NOT NULL,
	"commit_kind" text NOT NULL,
	"admission_id" uuid NOT NULL,
	"admission_kind" text NOT NULL,
	"cut_id" uuid NOT NULL,
	"target_table" text NOT NULL,
	"row_key" text NOT NULL,
	"source_digest" varchar(64) NOT NULL,
	"target_digest" varchar(64) NOT NULL,
	"disposition" text NOT NULL,
	"in_flight" jsonb,
	"rewrites" jsonb NOT NULL,
	"converter_version" text NOT NULL,
	"digest_version" integer NOT NULL,
	"created_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "creation_history_import_rows_pk" PRIMARY KEY("commit_id","target_table","row_key"),
	CONSTRAINT "creation_history_import_rows_check" CHECK (("members"."creation_history_import_rows"."commit_kind"='import_commit' and "members"."creation_history_import_rows"."admission_kind"='import_admission' and "members"."creation_history_import_rows"."target_table" in ('learning_creations','learning_creation_inventory_floors','learning_studio_sealed_heads','learning_studio_sealed_objects','learning_pinta_causal_units','learning_pinta_causal_objects') and "members"."creation_history_import_rows"."disposition" in ('imported','adopted') and length("members"."creation_history_import_rows"."row_key") between 1 and 300 and "members"."creation_history_import_rows"."source_digest" ~ '^[0-9a-f]{64}$' and "members"."creation_history_import_rows"."target_digest" ~ '^[0-9a-f]{64}$' and jsonb_typeof("members"."creation_history_import_rows"."rewrites")='array' and ("members"."creation_history_import_rows"."in_flight" is null or jsonb_typeof("members"."creation_history_import_rows"."in_flight")='object') and length("members"."creation_history_import_rows"."converter_version") between 1 and 64 and "members"."creation_history_import_rows"."digest_version" >= 1) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."creation_history_precopies" (
	"source_key_hash" varchar(64) NOT NULL,
	"target_key_hash" varchar(64) NOT NULL,
	"source_storage_key" text NOT NULL,
	"target_storage_key" text NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"tool" "members"."creation_tool" NOT NULL,
	"role" text NOT NULL,
	"codec" text NOT NULL,
	"plan_hash" varchar(64) NOT NULL,
	"closure_hash" varchar(64) NOT NULL,
	"operation_id" uuid NOT NULL,
	"planned_by" uuid NOT NULL,
	"planned_at" timestamp(6) with time zone NOT NULL,
	"state" text NOT NULL,
	"receipt" jsonb,
	"receipt_hash" varchar(64),
	"measured_at" timestamp(6) with time zone,
	CONSTRAINT "creation_history_precopies_pk" PRIMARY KEY("source_key_hash","target_key_hash","plan_hash"),
	CONSTRAINT "creation_history_precopies_target_plan_uq" UNIQUE("target_storage_key","plan_hash"),
	CONSTRAINT "creation_history_precopies_state_check" CHECK (("members"."creation_history_precopies"."role" in ('main','part') and "members"."creation_history_precopies"."subject_kind" in ('adult_account','learner_profile') and (("members"."creation_history_precopies"."state"='planned' and "members"."creation_history_precopies"."receipt" is null and "members"."creation_history_precopies"."receipt_hash" is null and "members"."creation_history_precopies"."measured_at" is null) or ("members"."creation_history_precopies"."state"='measured' and jsonb_typeof("members"."creation_history_precopies"."receipt")='object' and "members"."creation_history_precopies"."receipt_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_history_precopies"."measured_at" is not null))) is true),
	CONSTRAINT "creation_history_precopies_keys_check" CHECK (("members"."creation_history_precopies"."source_storage_key" like 'creations/%' and ("members"."creation_history_precopies"."target_storage_key" like 'subject-creations/v1/%' or "members"."creation_history_precopies"."target_storage_key" like 'subject-lesson-creations/v1/%') and length("members"."creation_history_precopies"."target_storage_key")<=1024 and "members"."creation_history_precopies"."source_key_hash"=encode(sha256(convert_to("members"."creation_history_precopies"."source_storage_key",'UTF8')),'hex') and "members"."creation_history_precopies"."target_key_hash"=encode(sha256(convert_to("members"."creation_history_precopies"."target_storage_key",'UTF8')),'hex') and "members"."creation_history_precopies"."plan_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_history_precopies"."closure_hash" ~ '^[0-9a-f]{64}$' and ("members"."creation_history_precopies"."receipt" is null or ("members"."creation_history_precopies"."receipt"->>'sourceKeyHash'="members"."creation_history_precopies"."source_key_hash" and "members"."creation_history_precopies"."receipt"->>'targetKeyHash'="members"."creation_history_precopies"."target_key_hash" and "members"."creation_history_precopies"."receipt"->>'conversionPlanHash'="members"."creation_history_precopies"."plan_hash" and "members"."creation_history_precopies"."receipt"->>'closureHash'="members"."creation_history_precopies"."closure_hash"))) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."creation_source_unfreezes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"freeze_operation_id" uuid NOT NULL,
	"freeze_mode" text NOT NULL,
	"freeze_version" integer NOT NULL,
	"actor_id" uuid NOT NULL,
	"actor_session_id" uuid NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"record" jsonb NOT NULL,
	"record_hash" varchar(64) NOT NULL,
	"created_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "creation_source_unfreezes_freeze_uq" UNIQUE("freeze_operation_id"),
	CONSTRAINT "creation_source_unfreezes_check" CHECK (("members"."creation_source_unfreezes"."freeze_mode"='frozen' and "members"."creation_source_unfreezes"."freeze_version"=1 and jsonb_typeof("members"."creation_source_unfreezes"."record")='object' and "members"."creation_source_unfreezes"."request_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_unfreezes"."record_hash" ~ '^[0-9a-f]{64}$') is true)
);
--> statement-breakpoint
ALTER TABLE "members"."creation_source_import_objects" DROP CONSTRAINT "creation_import_objects_target_uq";--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" DROP CONSTRAINT "lesson_creation_objects_metadata_ck";--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" ALTER COLUMN "ticket_hash" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" ADD COLUMN "provenance" text DEFAULT 'native_intent' NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" ADD COLUMN "import_admission_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."learning_creations" ADD COLUMN "provenance" text DEFAULT 'native_intent' NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_creations" ADD COLUMN "import_admission_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" ADD COLUMN "provenance" text DEFAULT 'native_intent' NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" ADD COLUMN "import_admission_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" ADD COLUMN "provenance" text DEFAULT 'native_intent' NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" ADD COLUMN "import_admission_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" ADD COLUMN "provenance" text DEFAULT 'native_intent' NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" ADD COLUMN "import_admission_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" ADD COLUMN "provenance" text DEFAULT 'native_intent' NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" ADD COLUMN "import_admission_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" ADD COLUMN "provenance" text DEFAULT 'native_intent' NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" ADD COLUMN "import_admission_id" uuid;--> statement-breakpoint
ALTER TABLE "members"."creation_history_import_rows" ADD CONSTRAINT "creation_history_import_rows_commit_fk" FOREIGN KEY ("commit_id","commit_kind","cut_id") REFERENCES "members"."creation_source_cut_operations"("id","kind","cut_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_history_import_rows" ADD CONSTRAINT "creation_history_import_rows_admission_fk" FOREIGN KEY ("admission_id","admission_kind","cut_id") REFERENCES "members"."creation_source_cut_operations"("id","kind","cut_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_unfreezes" ADD CONSTRAINT "creation_source_unfreezes_freeze_fk" FOREIGN KEY ("freeze_operation_id","freeze_mode","freeze_version") REFERENCES "members"."creation_source_operations"("id","mode","version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "creation_history_import_rows_admission_idx" ON "members"."creation_history_import_rows" USING btree ("admission_id");--> statement-breakpoint
CREATE INDEX "creation_history_precopies_state_idx" ON "members"."creation_history_precopies" USING btree ("state","subject_kind","subject_id");--> statement-breakpoint
ALTER TABLE "members"."creation_source_import_objects" ADD CONSTRAINT "creation_import_objects_cut_target_uq" UNIQUE("cut_id","target_storage_key");--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" ADD CONSTRAINT "lesson_creation_objects_metadata_ck" CHECK (("members"."learning_lesson_creation_objects"."tool" in ('lesson-pinta','lesson-studio','lesson-molda') and "members"."learning_lesson_creation_objects"."role" in ('staged','main','part') and ("members"."learning_lesson_creation_objects"."role"<>'staged' or "members"."learning_lesson_creation_objects"."tool"='lesson-pinta') and ("members"."learning_lesson_creation_objects"."role"<>'part' or "members"."learning_lesson_creation_objects"."tool"='lesson-studio') and "members"."learning_lesson_creation_objects"."revision">0 and "members"."learning_lesson_creation_objects"."bytes">0 and "members"."learning_lesson_creation_objects"."bytes"<=41943040 and "members"."learning_lesson_creation_objects"."attempts">=0 and "members"."learning_lesson_creation_objects"."gzip_sha256" ~ '^[0-9a-f]{64}$' and ("members"."learning_lesson_creation_objects"."ticket_hash" is null or "members"."learning_lesson_creation_objects"."ticket_hash" ~ '^[0-9a-f]{64}$')) is true);