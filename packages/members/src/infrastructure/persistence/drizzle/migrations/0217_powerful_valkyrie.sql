CREATE TABLE "members"."learning_creation_inventory_floors" (
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"audience" text NOT NULL,
	"tool" "members"."creation_tool" NOT NULL,
	"required_version" integer NOT NULL,
	"graph_epoch" bigint DEFAULT 0 NOT NULL,
	"requires_causal_read" boolean DEFAULT false NOT NULL,
	"palette_generation" uuid,
	"subject_kind" text NOT NULL,
	CONSTRAINT "learning_creation_floors_pk" PRIMARY KEY("subject_kind","subject_id","tool"),
	CONSTRAINT "learning_creation_floors_subject_check" CHECK ((("members"."learning_creation_inventory_floors"."subject_kind"='adult_account' and "members"."learning_creation_inventory_floors"."audience"='adult' and "members"."learning_creation_inventory_floors"."creator_account_snapshot_id"="members"."learning_creation_inventory_floors"."subject_id") or ("members"."learning_creation_inventory_floors"."subject_kind"='learner_profile' and "members"."learning_creation_inventory_floors"."audience"='kids')) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."learning_creations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"audience" text DEFAULT 'kids' NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"tool" "members"."creation_tool" NOT NULL,
	"item_id" varchar(64) NOT NULL,
	"name" varchar(120) NOT NULL,
	"kind" varchar(40) NOT NULL,
	"item_updated_at" timestamp with time zone NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"format_version" integer DEFAULT 1 NOT NULL,
	"last_reserved_revision" integer DEFAULT 0 NOT NULL,
	"pending_revision" integer,
	"pending_format_version" integer,
	"causal_manifest" jsonb,
	"causal_sha256" varchar(64),
	"layout_revision" bigint,
	"pending_unit" uuid,
	"pending_binding" jsonb,
	"pending_attestation" jsonb,
	"backfill_ticket" jsonb,
	"pending_inventory_reader" jsonb,
	"pending_palette_write" jsonb,
	"palette_write_receipt" jsonb,
	"studio_seal_receipt" jsonb,
	"pending_studio_seal" jsonb,
	"studio_seal_proof_sha256" varchar(64),
	"pending_bytes" integer,
	"pending_name" varchar(120),
	"pending_kind" varchar(40),
	"pending_item_updated_at" timestamp with time zone,
	"pending_thumb" text,
	"bytes" integer DEFAULT 0 NOT NULL,
	"storage_ref" text,
	"thumb" text,
	"parts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"pending_parts" jsonb,
	"content_fingerprint" varchar(70),
	"pending_content_fingerprint" varchar(70),
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"synced_at" timestamp with time zone NOT NULL,
	"subject_kind" text NOT NULL,
	CONSTRAINT "learning_creations_subject_check" CHECK ((("members"."learning_creations"."subject_kind"='adult_account' and "members"."learning_creations"."audience"='adult' and "members"."learning_creations"."creator_account_snapshot_id"="members"."learning_creations"."subject_id") or ("members"."learning_creations"."subject_kind"='learner_profile' and "members"."learning_creations"."audience"='kids')) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pinta_causal_objects" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"audience" text NOT NULL,
	"item_id" varchar(64) NOT NULL,
	"object_key" text NOT NULL,
	"requires_fence" boolean NOT NULL,
	"not_before" timestamp with time zone NOT NULL,
	"locked_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"subject_kind" text NOT NULL,
	CONSTRAINT "learning_pinta_objects_subject_check" CHECK ((("members"."learning_pinta_causal_objects"."subject_kind"='adult_account' and "members"."learning_pinta_causal_objects"."audience"='adult' and "members"."learning_pinta_causal_objects"."creator_account_snapshot_id"="members"."learning_pinta_causal_objects"."subject_id") or ("members"."learning_pinta_causal_objects"."subject_kind"='learner_profile' and "members"."learning_pinta_causal_objects"."audience"='kids')) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pinta_causal_units" (
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"audience" text NOT NULL,
	"op_id" uuid NOT NULL,
	"intent_hash" varchar(64) NOT NULL,
	"state" text NOT NULL,
	"pages" jsonb,
	"intent" jsonb,
	"result" jsonb,
	"expires_at" timestamp with time zone NOT NULL,
	"subject_kind" text NOT NULL,
	CONSTRAINT "learning_pinta_units_pk" PRIMARY KEY("subject_kind","subject_id","op_id"),
	CONSTRAINT "learning_pinta_units_subject_check" CHECK ((("members"."learning_pinta_causal_units"."subject_kind"='adult_account' and "members"."learning_pinta_causal_units"."audience"='adult' and "members"."learning_pinta_causal_units"."creator_account_snapshot_id"="members"."learning_pinta_causal_units"."subject_id") or ("members"."learning_pinta_causal_units"."subject_kind"='learner_profile' and "members"."learning_pinta_causal_units"."audience"='kids')) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."learning_studio_sealed_heads" (
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"audience" text NOT NULL,
	"item_id" varchar(64) NOT NULL,
	"generation" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	CONSTRAINT "learning_studio_heads_pk" PRIMARY KEY("subject_kind","subject_id","item_id"),
	CONSTRAINT "learning_studio_heads_subject_check" CHECK ((("members"."learning_studio_sealed_heads"."subject_kind"='adult_account' and "members"."learning_studio_sealed_heads"."audience"='adult' and "members"."learning_studio_sealed_heads"."creator_account_snapshot_id"="members"."learning_studio_sealed_heads"."subject_id") or ("members"."learning_studio_sealed_heads"."subject_kind"='learner_profile' and "members"."learning_studio_sealed_heads"."audience"='kids')) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."learning_studio_sealed_objects" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"audience" text NOT NULL,
	"item_id" varchar(64) NOT NULL,
	"object_key" text NOT NULL,
	"part_nonce" uuid,
	"part_hash" varchar(64),
	"not_before" timestamp with time zone NOT NULL,
	"locked_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"subject_kind" text NOT NULL,
	CONSTRAINT "learning_studio_objects_subject_check" CHECK ((("members"."learning_studio_sealed_objects"."subject_kind"='adult_account' and "members"."learning_studio_sealed_objects"."audience"='adult' and "members"."learning_studio_sealed_objects"."creator_account_snapshot_id"="members"."learning_studio_sealed_objects"."subject_id") or ("members"."learning_studio_sealed_objects"."subject_kind"='learner_profile' and "members"."learning_studio_sealed_objects"."audience"='kids')) is true)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "learning_creations_subject_item_uq" ON "members"."learning_creations" USING btree ("subject_kind","subject_id","tool","item_id");--> statement-breakpoint
CREATE INDEX "learning_creations_subject_tool_idx" ON "members"."learning_creations" USING btree ("subject_kind","subject_id","tool","deleted_at");--> statement-breakpoint
CREATE INDEX "learning_creations_cleanup_idx" ON "members"."learning_creations" USING btree ("deleted_at") WHERE "members"."learning_creations"."deleted_at" is not null;--> statement-breakpoint
CREATE INDEX "learning_creations_usage_idx" ON "members"."learning_creations" USING btree ("subject_kind","subject_id","tool","bytes") WHERE "members"."learning_creations"."deleted_at" is null and "members"."learning_creations"."storage_ref" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "learning_pinta_objects_key_uq" ON "members"."learning_pinta_causal_objects" USING btree ("object_key");--> statement-breakpoint
CREATE INDEX "learning_pinta_objects_due_idx" ON "members"."learning_pinta_causal_objects" USING btree ("not_before");--> statement-breakpoint
CREATE INDEX "learning_pinta_objects_subject_idx" ON "members"."learning_pinta_causal_objects" USING btree ("subject_kind","subject_id");--> statement-breakpoint
CREATE INDEX "learning_pinta_units_expiry_idx" ON "members"."learning_pinta_causal_units" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_studio_objects_key_uq" ON "members"."learning_studio_sealed_objects" USING btree ("object_key");--> statement-breakpoint
CREATE INDEX "learning_studio_objects_due_idx" ON "members"."learning_studio_sealed_objects" USING btree ("not_before");--> statement-breakpoint
CREATE INDEX "learning_studio_objects_subject_idx" ON "members"."learning_studio_sealed_objects" USING btree ("subject_kind","subject_id");