CREATE TABLE "members"."creation_source_cut_skips" (
	"cut_id" uuid NOT NULL,
	"key_hash" varchar(64) NOT NULL,
	"item_hash" varchar(64) NOT NULL,
	"seal_operation_id" uuid NOT NULL,
	"seal_kind" text NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"classification" text NOT NULL,
	CONSTRAINT "creation_cut_skips_pk" PRIMARY KEY("cut_id","key_hash"),
	CONSTRAINT "creation_cut_skips_check" CHECK (("members"."creation_source_cut_skips"."seal_kind"='seal_manifest' and "members"."creation_source_cut_skips"."subject_kind" in ('adult_account','learner_profile') and "members"."creation_source_cut_skips"."reason" in ('fenced','erased','school_origin','conflicting_origin','same_uuid','native_canonical','not_anchored') and "members"."creation_source_cut_skips"."classification" in ('anchored','needs_resolution') and "members"."creation_source_cut_skips"."key_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_skips"."item_hash" ~ '^[0-9a-f]{64}$') is true)
);
--> statement-breakpoint
CREATE TABLE "members"."creation_source_deactivations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"activation_operation_id" uuid NOT NULL,
	"activation_mode" text NOT NULL,
	"activation_version" integer NOT NULL,
	"freeze_operation_id" uuid NOT NULL,
	"freeze_mode" text NOT NULL,
	"freeze_version" integer NOT NULL,
	"cut_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"actor_session_id" uuid NOT NULL,
	"request_hash" varchar(64) NOT NULL,
	"record" jsonb NOT NULL,
	"record_hash" varchar(64) NOT NULL,
	"created_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "creation_source_deactivations_activation_uq" UNIQUE("activation_operation_id"),
	CONSTRAINT "creation_source_deactivations_check" CHECK (("members"."creation_source_deactivations"."activation_mode"='canonical' and "members"."creation_source_deactivations"."activation_version"=2 and "members"."creation_source_deactivations"."freeze_mode"='frozen' and "members"."creation_source_deactivations"."freeze_version"=1 and jsonb_typeof("members"."creation_source_deactivations"."record")='object' and "members"."creation_source_deactivations"."request_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_deactivations"."record_hash" ~ '^[0-9a-f]{64}$') is true)
);
--> statement-breakpoint
CREATE TABLE "members"."creation_subject_binding_renewals" (
	"user_id" uuid NOT NULL,
	"physical_audience" text NOT NULL,
	"scope" text NOT NULL,
	"tool" "members"."creation_tool" NOT NULL,
	"scope_ref" varchar(64) NOT NULL,
	"renewal_seq" integer NOT NULL,
	"subject_kind" text NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"decision_id" uuid NOT NULL,
	"source_hash" varchar(64) NOT NULL,
	"previous_binding_hash" varchar(64) NOT NULL,
	"freeze_operation_id" uuid NOT NULL,
	"freeze_mode" text NOT NULL,
	"freeze_version" integer NOT NULL,
	"unfreeze_id" uuid NOT NULL,
	"renewed_at" timestamp (6) with time zone NOT NULL,
	"renewal_hash" varchar(64) NOT NULL,
	CONSTRAINT "creation_subject_binding_renewals_pk" PRIMARY KEY("user_id","physical_audience","scope","tool","scope_ref","renewal_seq"),
	CONSTRAINT "creation_subject_binding_renewals_check" CHECK (("members"."creation_subject_binding_renewals"."renewal_seq">=1 and "members"."creation_subject_binding_renewals"."subject_kind" in ('adult_account','learner_profile') and ("members"."creation_subject_binding_renewals"."subject_kind"<>'adult_account' or "members"."creation_subject_binding_renewals"."creator_account_snapshot_id"="members"."creation_subject_binding_renewals"."user_id") and "members"."creation_subject_binding_renewals"."freeze_mode"='frozen' and "members"."creation_subject_binding_renewals"."freeze_version"=1 and "members"."creation_subject_binding_renewals"."source_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_subject_binding_renewals"."previous_binding_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_subject_binding_renewals"."renewal_hash" ~ '^[0-9a-f]{64}$') is true)
);
--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_operations" DROP CONSTRAINT "creation_cut_operation_union_check";--> statement-breakpoint
ALTER TABLE "members"."creation_source_operations" DROP CONSTRAINT "creation_source_operations_state_check";--> statement-breakpoint
ALTER TABLE "members"."creation_source_operations" ADD COLUMN "native_baseline" jsonb;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_skips" ADD CONSTRAINT "creation_cut_skips_item_fk" FOREIGN KEY ("cut_id","key_hash","item_hash") REFERENCES "members"."creation_source_cut_items"("cut_id","key_hash","item_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_skips" ADD CONSTRAINT "creation_cut_skips_seal_fk" FOREIGN KEY ("seal_operation_id","seal_kind","cut_id") REFERENCES "members"."creation_source_cut_operations"("id","kind","cut_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_deactivations" ADD CONSTRAINT "creation_source_deactivations_activation_fk" FOREIGN KEY ("activation_operation_id","activation_mode","activation_version") REFERENCES "members"."creation_source_operations"("id","mode","version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_deactivations" ADD CONSTRAINT "creation_source_deactivations_freeze_fk" FOREIGN KEY ("freeze_operation_id","freeze_mode","freeze_version") REFERENCES "members"."creation_source_operations"("id","mode","version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_deactivations" ADD CONSTRAINT "creation_source_deactivations_cut_fk" FOREIGN KEY ("cut_id") REFERENCES "members"."creation_source_cuts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_subject_binding_renewals" ADD CONSTRAINT "creation_binding_renewal_binding_fk" FOREIGN KEY ("user_id","physical_audience","scope","tool","scope_ref") REFERENCES "members"."creation_subject_bindings"("user_id","physical_audience","scope","tool","scope_ref") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_subject_binding_renewals" ADD CONSTRAINT "creation_binding_renewal_decision_fk" FOREIGN KEY ("decision_id","user_id","physical_audience","scope","tool","scope_ref","subject_kind","creator_account_snapshot_id","source_hash") REFERENCES "members"."creation_history_decisions"("id","user_id","physical_audience","scope","tool","scope_ref","target_kind","target_creator_account_snapshot_id","source_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_subject_binding_renewals" ADD CONSTRAINT "creation_binding_renewal_freeze_fk" FOREIGN KEY ("freeze_operation_id","freeze_mode","freeze_version") REFERENCES "members"."creation_source_operations"("id","mode","version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_subject_binding_renewals" ADD CONSTRAINT "creation_binding_renewal_unfreeze_fk" FOREIGN KEY ("unfreeze_id") REFERENCES "members"."creation_source_unfreezes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."creation_source_cut_operations" ADD CONSTRAINT "creation_cut_operation_union_check" CHECK ((
    ("members"."creation_source_cut_operations"."kind" in ('begin','capture','reconcile','seal_manifest','abort','activate','deactivate') and "members"."creation_source_cut_operations"."key_hash" is null and "members"."creation_source_cut_operations"."item_hash" is null and "members"."creation_source_cut_operations"."source_hash" is null and "members"."creation_source_cut_operations"."tool" is null and "members"."creation_source_cut_operations"."scope_ref" is null and "members"."creation_source_cut_operations"."target_kind" is null and "members"."creation_source_cut_operations"."target_id" is null and "members"."creation_source_cut_operations"."target_creator_account_snapshot_id" is null and "members"."creation_source_cut_operations"."target_auth_created_at" is null and "members"."creation_source_cut_operations"."target_generation_hash" is null and "members"."creation_source_cut_operations"."target_domain" is null and "members"."creation_source_cut_operations"."target_domain_receipt_ref" is null and "members"."creation_source_cut_operations"."target_domain_origin_hash" is null and "members"."creation_source_cut_operations"."admission_id" is null and "members"."creation_source_cut_operations"."admission_kind" is null and "members"."creation_source_cut_operations"."admission_hash" is null)
    or ("members"."creation_source_cut_operations"."kind"='import_admission' and "members"."creation_source_cut_operations"."key_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_operations"."item_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_operations"."source_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_operations"."tool" is not null and "members"."creation_source_cut_operations"."scope_ref" is not null and "members"."creation_source_cut_operations"."target_kind" in ('adult_account','learner_profile') and "members"."creation_source_cut_operations"."target_id" is not null and "members"."creation_source_cut_operations"."target_creator_account_snapshot_id" is not null and "members"."creation_source_cut_operations"."target_auth_created_at" is not null and "members"."creation_source_cut_operations"."target_generation_hash" ~ '^[0-9a-f]{64}$' and "members"."creation_source_cut_operations"."target_domain"='creations' and "members"."creation_source_cut_operations"."target_domain_receipt_ref" is not null and "members"."creation_source_cut_operations"."target_domain_origin_hash" ~ '^[0-9a-f]{64}$' and ("members"."creation_source_cut_operations"."target_kind"<>'adult_account' or "members"."creation_source_cut_operations"."target_id"="members"."creation_source_cut_operations"."target_creator_account_snapshot_id") and "members"."creation_source_cut_operations"."admission_id" is null and "members"."creation_source_cut_operations"."admission_kind" is null and "members"."creation_source_cut_operations"."admission_hash" is null)
    or ("members"."creation_source_cut_operations"."kind"='import_commit' and "members"."creation_source_cut_operations"."key_hash" is null and "members"."creation_source_cut_operations"."item_hash" is null and "members"."creation_source_cut_operations"."source_hash" is null and "members"."creation_source_cut_operations"."tool" is null and "members"."creation_source_cut_operations"."scope_ref" is null and "members"."creation_source_cut_operations"."target_kind" is null and "members"."creation_source_cut_operations"."target_id" is null and "members"."creation_source_cut_operations"."target_creator_account_snapshot_id" is null and "members"."creation_source_cut_operations"."target_auth_created_at" is null and "members"."creation_source_cut_operations"."target_generation_hash" is null and "members"."creation_source_cut_operations"."target_domain" is null and "members"."creation_source_cut_operations"."target_domain_receipt_ref" is null and "members"."creation_source_cut_operations"."target_domain_origin_hash" is null and "members"."creation_source_cut_operations"."admission_id" is not null and "members"."creation_source_cut_operations"."admission_kind"='import_admission' and "members"."creation_source_cut_operations"."admission_hash" ~ '^[0-9a-f]{64}$')
    ) is true);--> statement-breakpoint
ALTER TABLE "members"."creation_source_operations" ADD CONSTRAINT "creation_source_operations_state_check" CHECK ((("members"."creation_source_operations"."mode"='frozen' and "members"."creation_source_operations"."version"=1 and "members"."creation_source_operations"."native_baseline" is null) or ("members"."creation_source_operations"."mode"='canonical' and "members"."creation_source_operations"."version"=2 and jsonb_typeof("members"."creation_source_operations"."native_baseline")='array')) is true);