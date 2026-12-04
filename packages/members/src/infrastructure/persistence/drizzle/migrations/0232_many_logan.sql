CREATE TABLE "members"."creation_source_cut_items" (
	"cut_id" uuid NOT NULL,
	"key_hash" varchar(64) NOT NULL,
	"item_revision" integer NOT NULL,
	"previous_item_hash" varchar(64),
	"item_hash" varchar(64) NOT NULL,
	"is_current" boolean NOT NULL,
	"plan_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"physical_audience" text NOT NULL,
	"scope" text NOT NULL,
	"tool" "members"."creation_tool" NOT NULL,
	"scope_ref" varchar(64) NOT NULL,
	"source_hash" varchar(64) NOT NULL,
	"summary_hash" varchar(64) NOT NULL,
	"classification" text NOT NULL,
	"resolution_reason" text,
	"decision_id" uuid,
	"decision_hash" varchar(64),
	"identity_hash" varchar(64),
	"binding_hash" varchar(64),
	"target_kind" text,
	"target_id" uuid,
	"target_creator_account_snapshot_id" uuid,
	"target_auth_created_at" timestamp(6) with time zone,
	"target_generation_hash" varchar(64),
	"snapshot" jsonb NOT NULL,
	CONSTRAINT "creation_cut_items_pk" PRIMARY KEY("cut_id","key_hash","item_revision"),
	CONSTRAINT "creation_cut_items_receipt_uq" UNIQUE("cut_id","key_hash","item_hash"),
	CONSTRAINT "creation_cut_items_admission_uq" UNIQUE("cut_id","key_hash","item_hash","tool","scope_ref","target_kind","target_id","target_creator_account_snapshot_id","target_auth_created_at","source_hash"),
	CONSTRAINT "creation_cut_items_revision_check" CHECK (("members"."creation_source_cut_items"."item_revision">=0 and (("members"."creation_source_cut_items"."item_revision"=0 and "members"."creation_source_cut_items"."previous_item_hash" is null) or ("members"."creation_source_cut_items"."item_revision">0 and "members"."creation_source_cut_items"."previous_item_hash" ~ '^[0-9a-f]{64}$')) and jsonb_typeof("members"."creation_source_cut_items"."snapshot")='object') is true),
	CONSTRAINT "creation_cut_items_classification_check" CHECK (((
    "members"."creation_source_cut_items"."classification"='anchored' and "members"."creation_source_cut_items"."resolution_reason" is null and "members"."creation_source_cut_items"."decision_id" is not null and "members"."creation_source_cut_items"."decision_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_items"."identity_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_items"."binding_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_items"."target_kind" in ('adult_account','learner_profile') and "members"."creation_source_cut_items"."target_id"="members"."creation_source_cut_items"."user_id" and "members"."creation_source_cut_items"."target_creator_account_snapshot_id" is not null and "members"."creation_source_cut_items"."target_auth_created_at" is not null and "members"."creation_source_cut_items"."target_generation_hash" ~ '^[0-9a-f]{64}$' and ("members"."creation_source_cut_items"."target_kind"<>'adult_account' or "members"."creation_source_cut_items"."target_creator_account_snapshot_id"="members"."creation_source_cut_items"."target_id")
    ) or (
    "members"."creation_source_cut_items"."classification"='needs_resolution' and "members"."creation_source_cut_items"."resolution_reason" in ('unclassified','retained_review','generation_unclassified','binding_unproven','origin_unproven') and "members"."creation_source_cut_items"."decision_hash" is null and "members"."creation_source_cut_items"."identity_hash" is null and "members"."creation_source_cut_items"."binding_hash" is null and "members"."creation_source_cut_items"."target_kind" is null and "members"."creation_source_cut_items"."target_id" is null and "members"."creation_source_cut_items"."target_creator_account_snapshot_id" is null and "members"."creation_source_cut_items"."target_auth_created_at" is null and "members"."creation_source_cut_items"."target_generation_hash" is null
    )) is true),
	CONSTRAINT "creation_cut_items_hash_check" CHECK (("members"."creation_source_cut_items"."key_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_items"."item_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_items"."source_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_items"."summary_hash" ~ '^[0-9a-f]{64}$') is true),
	CONSTRAINT "creation_cut_items_pending_check" CHECK (("members"."creation_source_cut_items"."classification"<>'needs_resolution' or (("members"."creation_source_cut_items"."resolution_reason"='unclassified')=("members"."creation_source_cut_items"."decision_id" is null))) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."creation_source_cut_operations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"cut_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"actor_id" uuid NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"result_revision" integer NOT NULL,
	"result_view_hash" varchar(64) NOT NULL,
	"record" jsonb NOT NULL,
	"record_hash" varchar(64) NOT NULL,
	"key_hash" varchar(64),
	"item_hash" varchar(64),
	"source_hash" varchar(64),
	"tool" "members"."creation_tool",
	"scope_ref" varchar(64),
	"target_kind" text,
	"target_id" uuid,
	"target_creator_account_snapshot_id" uuid,
	"target_auth_created_at" timestamp(6) with time zone,
	"target_generation_hash" varchar(64),
	"target_domain" text,
	"target_domain_receipt_ref" uuid,
	"target_domain_origin_hash" varchar(64),
	"admission_id" uuid,
	"admission_kind" text,
	"admission_hash" varchar(64),
	"created_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "creation_cut_operations_revision_uq" UNIQUE("cut_id","result_revision"),
	CONSTRAINT "creation_cut_operations_kind_uq" UNIQUE("id","kind","cut_id"),
	CONSTRAINT "creation_cut_operations_admission_uq" UNIQUE("id","kind","cut_id","key_hash","item_hash","tool","scope_ref","target_kind","target_id","target_creator_account_snapshot_id","target_auth_created_at","record_hash"),
	CONSTRAINT "creation_cut_operation_union_check" CHECK ((
    ("members"."creation_source_cut_operations"."kind" in ('begin','capture','reconcile','seal_manifest','abort','activate') and "members"."creation_source_cut_operations"."key_hash" is null and "members"."creation_source_cut_operations"."item_hash" is null and "members"."creation_source_cut_operations"."source_hash" is null and "members"."creation_source_cut_operations"."tool" is null and "members"."creation_source_cut_operations"."scope_ref" is null and "members"."creation_source_cut_operations"."target_kind" is null and "members"."creation_source_cut_operations"."target_id" is null and "members"."creation_source_cut_operations"."target_creator_account_snapshot_id" is null and "members"."creation_source_cut_operations"."target_auth_created_at" is null and "members"."creation_source_cut_operations"."target_generation_hash" is null and "members"."creation_source_cut_operations"."target_domain" is null and "members"."creation_source_cut_operations"."target_domain_receipt_ref" is null and "members"."creation_source_cut_operations"."target_domain_origin_hash" is null and "members"."creation_source_cut_operations"."admission_id" is null and "members"."creation_source_cut_operations"."admission_kind" is null and "members"."creation_source_cut_operations"."admission_hash" is null)
    or ("members"."creation_source_cut_operations"."kind"='import_admission' and "members"."creation_source_cut_operations"."key_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_operations"."item_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_operations"."source_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_operations"."tool" is not null and "members"."creation_source_cut_operations"."scope_ref" is not null and "members"."creation_source_cut_operations"."target_kind" in ('adult_account','learner_profile') and "members"."creation_source_cut_operations"."target_id" is not null and "members"."creation_source_cut_operations"."target_creator_account_snapshot_id" is not null and "members"."creation_source_cut_operations"."target_auth_created_at" is not null and "members"."creation_source_cut_operations"."target_generation_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_operations"."target_domain"='creations' and "members"."creation_source_cut_operations"."target_domain_receipt_ref" is not null and "members"."creation_source_cut_operations"."target_domain_origin_hash" ~ '^[0-9a-f]{64}$' and ("members"."creation_source_cut_operations"."target_kind"<>'adult_account' or "members"."creation_source_cut_operations"."target_id"="members"."creation_source_cut_operations"."target_creator_account_snapshot_id") and "members"."creation_source_cut_operations"."admission_id" is null and "members"."creation_source_cut_operations"."admission_kind" is null and "members"."creation_source_cut_operations"."admission_hash" is null)
    or ("members"."creation_source_cut_operations"."kind"='import_commit' and "members"."creation_source_cut_operations"."key_hash" is null and "members"."creation_source_cut_operations"."item_hash" is null and "members"."creation_source_cut_operations"."source_hash" is null and "members"."creation_source_cut_operations"."tool" is null and "members"."creation_source_cut_operations"."scope_ref" is null and "members"."creation_source_cut_operations"."target_kind" is null and "members"."creation_source_cut_operations"."target_id" is null and "members"."creation_source_cut_operations"."target_creator_account_snapshot_id" is null and "members"."creation_source_cut_operations"."target_auth_created_at" is null and "members"."creation_source_cut_operations"."target_generation_hash" is null and "members"."creation_source_cut_operations"."target_domain" is null and "members"."creation_source_cut_operations"."target_domain_receipt_ref" is null and "members"."creation_source_cut_operations"."target_domain_origin_hash" is null and "members"."creation_source_cut_operations"."admission_id" is not null and "members"."creation_source_cut_operations"."admission_kind"='import_admission' and "members"."creation_source_cut_operations"."admission_hash" ~ '^[0-9a-f]{64}$')
    ) is true),
	CONSTRAINT "creation_cut_operation_record_check" CHECK (("members"."creation_source_cut_operations"."result_revision">=0 and "members"."creation_source_cut_operations"."result_view_hash" ~ '^[0-9a-f]{64}$' and jsonb_typeof("members"."creation_source_cut_operations"."record")='object' and "members"."creation_source_cut_operations"."record_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_operations"."request_hash" ~ '^[0-9a-f]{64}$') is true)
);
--> statement-breakpoint
CREATE TABLE "members"."creation_source_cuts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"freeze_operation_id" uuid NOT NULL,
	"freeze_mode" text NOT NULL,
	"freeze_version" integer NOT NULL,
	"created_by" uuid NOT NULL,
	"revision" integer NOT NULL,
	"state" text NOT NULL,
	"view" jsonb NOT NULL,
	"view_hash" varchar(64) NOT NULL,
	"chain_hash" varchar(64) NOT NULL,
	"manifest_hash" varchar(64),
	"created_at" timestamp(6) with time zone NOT NULL,
	"updated_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "creation_cut_header_check" CHECK (("members"."creation_source_cuts"."freeze_mode"='frozen' and "members"."creation_source_cuts"."freeze_version"=1 and "members"."creation_source_cuts"."revision">=0 and "members"."creation_source_cuts"."state" in ('capturing','captured','manifest_sealed','aborted','activated') and jsonb_typeof("members"."creation_source_cuts"."view")='object' and "members"."creation_source_cuts"."updated_at">="members"."creation_source_cuts"."created_at") is true),
	CONSTRAINT "creation_cut_hash_check" CHECK (("members"."creation_source_cuts"."view_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cuts"."chain_hash" ~ '^[0-9a-f]{64}$' and ("members"."creation_source_cuts"."manifest_hash" is null or "members"."creation_source_cuts"."manifest_hash" ~ '^[0-9a-f]{64}$')) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."creation_source_import_objects" (
	"admission_id" uuid NOT NULL,
	"admission_kind" text NOT NULL,
	"cut_id" uuid NOT NULL,
	"key_hash" varchar(64) NOT NULL,
	"item_hash" varchar(64) NOT NULL,
	"tool" "members"."creation_tool" NOT NULL,
	"scope_ref" varchar(64) NOT NULL,
	"target_kind" text NOT NULL,
	"target_id" uuid NOT NULL,
	"target_creator_account_snapshot_id" uuid NOT NULL,
	"target_auth_created_at" timestamp(6) with time zone NOT NULL,
	"admission_hash" varchar(64) NOT NULL,
	"source_key_hash" varchar(64) NOT NULL,
	"target_key_hash" varchar(64) NOT NULL,
	"source_storage_key" text NOT NULL,
	"target_storage_key" text NOT NULL,
	"role" text NOT NULL,
	"state" text NOT NULL,
	"receipt" jsonb,
	"receipt_hash" varchar(64),
	CONSTRAINT "creation_import_objects_pk" PRIMARY KEY("admission_id","source_key_hash","target_key_hash"),
	CONSTRAINT "creation_import_objects_target_uq" UNIQUE("target_storage_key"),
	CONSTRAINT "creation_import_objects_receipt_check" CHECK (("members"."creation_source_import_objects"."admission_kind"='import_admission' and "members"."creation_source_import_objects"."role" in ('main','part','staged','inventory','causal') and (("members"."creation_source_import_objects"."state"='planned' and "members"."creation_source_import_objects"."receipt" is null and "members"."creation_source_import_objects"."receipt_hash" is null) or ("members"."creation_source_import_objects"."state"='measured' and jsonb_typeof("members"."creation_source_import_objects"."receipt")='object' and "members"."creation_source_import_objects"."receipt_hash" ~ '^[0-9a-f]{64}$'))) is true),
	CONSTRAINT "creation_import_objects_hash_check" CHECK (("members"."creation_source_import_objects"."source_key_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_import_objects"."target_key_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_import_objects"."admission_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_import_objects"."source_storage_key"<>"members"."creation_source_import_objects"."target_storage_key") is true),
	CONSTRAINT "creation_import_objects_keys_check" CHECK ((length("members"."creation_source_import_objects"."source_storage_key") between 1 and 1024 and length("members"."creation_source_import_objects"."target_storage_key") between 1 and 1024 and "members"."creation_source_import_objects"."source_key_hash"=encode(sha256(convert_to("members"."creation_source_import_objects"."source_storage_key",'UTF8')),'hex') and "members"."creation_source_import_objects"."target_key_hash"=encode(sha256(convert_to("members"."creation_source_import_objects"."target_storage_key",'UTF8')),'hex') and ("members"."creation_source_import_objects"."receipt" is null or ("members"."creation_source_import_objects"."receipt"->>'sourceKeyHash'="members"."creation_source_import_objects"."source_key_hash" and "members"."creation_source_import_objects"."receipt"->>'targetKeyHash'="members"."creation_source_import_objects"."target_key_hash"))) is true)
);
--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_items" ADD CONSTRAINT "creation_source_cut_items_cut_id_creation_source_cuts_id_fk" FOREIGN KEY ("cut_id") REFERENCES "members"."creation_source_cuts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_items" ADD CONSTRAINT "creation_cut_items_capture_fk" FOREIGN KEY ("plan_id","user_id","physical_audience","scope","tool","scope_ref","source_hash") REFERENCES "members"."creation_history_items"("plan_id","user_id","physical_audience","scope","tool","scope_ref","source_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_items" ADD CONSTRAINT "creation_cut_items_previous_fk" FOREIGN KEY ("cut_id","key_hash","previous_item_hash") REFERENCES "members"."creation_source_cut_items"("cut_id","key_hash","item_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_items" ADD CONSTRAINT "creation_cut_items_decision_fk" FOREIGN KEY ("decision_id","user_id","physical_audience","scope","tool","scope_ref") REFERENCES "members"."creation_history_decisions"("id","user_id","physical_audience","scope","tool","scope_ref") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_items" ADD CONSTRAINT "creation_cut_items_binding_fk" FOREIGN KEY ("decision_id","user_id","physical_audience","scope","tool","scope_ref","target_kind","target_creator_account_snapshot_id","source_hash") REFERENCES "members"."creation_history_decisions"("id","user_id","physical_audience","scope","tool","scope_ref","target_kind","target_creator_account_snapshot_id","source_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_items" ADD CONSTRAINT "creation_cut_items_generation_fk" FOREIGN KEY ("target_kind","target_id","target_creator_account_snapshot_id","target_auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_operations" ADD CONSTRAINT "creation_source_cut_operations_cut_id_creation_source_cuts_id_fk" FOREIGN KEY ("cut_id") REFERENCES "members"."creation_source_cuts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_operations" ADD CONSTRAINT "creation_cut_operation_item_fk" FOREIGN KEY ("cut_id","key_hash","item_hash","tool","scope_ref","target_kind","target_id","target_creator_account_snapshot_id","target_auth_created_at","source_hash") REFERENCES "members"."creation_source_cut_items"("cut_id","key_hash","item_hash","tool","scope_ref","target_kind","target_id","target_creator_account_snapshot_id","target_auth_created_at","source_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_operations" ADD CONSTRAINT "creation_cut_operation_generation_fk" FOREIGN KEY ("target_kind","target_id","target_creator_account_snapshot_id","target_auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_operations" ADD CONSTRAINT "creation_cut_operation_domain_fk" FOREIGN KEY ("target_kind","target_id","target_creator_account_snapshot_id","target_auth_created_at","target_domain","target_domain_receipt_ref","target_domain_origin_hash") REFERENCES "members"."subject_domain_origins"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at","domain","receipt_ref","origin_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_operations" ADD CONSTRAINT "creation_cut_operation_admission_fk" FOREIGN KEY ("admission_id","admission_kind","cut_id") REFERENCES "members"."creation_source_cut_operations"("id","kind","cut_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cuts" ADD CONSTRAINT "creation_cut_freeze_fk" FOREIGN KEY ("freeze_operation_id","freeze_mode","freeze_version") REFERENCES "members"."creation_source_operations"("id","mode","version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_import_objects" ADD CONSTRAINT "creation_import_objects_admission_fk" FOREIGN KEY ("admission_id","admission_kind","cut_id","key_hash","item_hash","tool","scope_ref","target_kind","target_id","target_creator_account_snapshot_id","target_auth_created_at","admission_hash") REFERENCES "members"."creation_source_cut_operations"("id","kind","cut_id","key_hash","item_hash","tool","scope_ref","target_kind","target_id","target_creator_account_snapshot_id","target_auth_created_at","record_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "creation_cut_items_current_uq" ON "members"."creation_source_cut_items" USING btree ("cut_id","key_hash") WHERE "members"."creation_source_cut_items"."is_current";--> statement-breakpoint
CREATE INDEX "creation_cut_items_cursor_idx" ON "members"."creation_source_cut_items" USING btree ("cut_id","user_id") WHERE "members"."creation_source_cut_items"."is_current";--> statement-breakpoint
CREATE UNIQUE INDEX "creation_cut_open_freeze_uq" ON "members"."creation_source_cuts" USING btree ("freeze_operation_id") WHERE "members"."creation_source_cuts"."state"<>'aborted';--> statement-breakpoint
CREATE INDEX "creation_import_objects_cut_idx" ON "members"."creation_source_import_objects" USING btree ("cut_id","state");