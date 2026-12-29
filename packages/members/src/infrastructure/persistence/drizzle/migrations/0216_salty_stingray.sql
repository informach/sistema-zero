CREATE TABLE "members"."creation_subject_bindings" (
	"user_id" uuid NOT NULL,
	"physical_audience" text NOT NULL,
	"scope" text NOT NULL,
	"tool" "members"."creation_tool" NOT NULL,
	"scope_ref" varchar(64) NOT NULL,
	"subject_kind" text NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"source" text NOT NULL,
	"decision_id" uuid,
	"source_hash" varchar(64),
	"bound_at" timestamp (6) with time zone NOT NULL,
	"binding_hash" varchar(64) NOT NULL,
	CONSTRAINT "creation_subject_bindings_user_id_physical_audience_scope_tool_scope_ref_pk" PRIMARY KEY("user_id","physical_audience","scope","tool","scope_ref"),
	CONSTRAINT "creation_subject_bindings_audience_check" CHECK ("members"."creation_subject_bindings"."physical_audience" in ('adult','kids')),
	CONSTRAINT "creation_subject_bindings_kind_check" CHECK ("members"."creation_subject_bindings"."subject_kind" in ('adult_account','learner_profile')),
	CONSTRAINT "creation_subject_bindings_origin_check" CHECK ("members"."creation_subject_bindings"."subject_kind"<>'adult_account' or "members"."creation_subject_bindings"."creator_account_snapshot_id"="members"."creation_subject_bindings"."user_id"),
	CONSTRAINT "creation_subject_bindings_scope_check" CHECK ((
      ("members"."creation_subject_bindings"."scope"='item' and length("members"."creation_subject_bindings"."scope_ref")>0)
      or ("members"."creation_subject_bindings"."scope"='inventory' and "members"."creation_subject_bindings"."scope_ref"='')
      or ("members"."creation_subject_bindings"."scope"='causal_unit' and "members"."creation_subject_bindings"."tool"='pinta' and "members"."creation_subject_bindings"."scope_ref" ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
    ) is true),
	CONSTRAINT "creation_subject_bindings_source_check" CHECK ((
      ("members"."creation_subject_bindings"."source"='native_reservation' and "members"."creation_subject_bindings"."decision_id" is null and "members"."creation_subject_bindings"."source_hash" is null)
      or ("members"."creation_subject_bindings"."source"='reviewed_history' and "members"."creation_subject_bindings"."decision_id" is not null and "members"."creation_subject_bindings"."source_hash" ~ '^[0-9a-f]{64}$')
    ) is true),
	CONSTRAINT "creation_subject_bindings_hash_check" CHECK ("members"."creation_subject_bindings"."binding_hash" ~ '^[0-9a-f]{64}$')
);
