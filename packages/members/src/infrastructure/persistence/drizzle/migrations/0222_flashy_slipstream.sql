CREATE TABLE "members"."creation_subject_generations" (
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"generation_hash" varchar(64) NOT NULL,
	"source_frame_sha256" varchar(64) NOT NULL,
	"accepted_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "creation_subject_generations_pk" PRIMARY KEY("subject_kind","subject_id"),
	CONSTRAINT "creation_subject_generations_origin_uq" UNIQUE("subject_kind","subject_id","creator_account_snapshot_id"),
	CONSTRAINT "creation_subject_generations_kind_check" CHECK ((("members"."creation_subject_generations"."subject_kind"='adult_account' and "members"."creation_subject_generations"."creator_account_snapshot_id"="members"."creation_subject_generations"."subject_id") or "members"."creation_subject_generations"."subject_kind"='learner_profile') is true),
	CONSTRAINT "creation_subject_generations_hash_check" CHECK (("members"."creation_subject_generations"."generation_hash"=encode(sha256(convert_to(jsonb_build_array(
      'creation-subject-generation-v1',"members"."creation_subject_generations"."subject_kind","members"."creation_subject_generations"."subject_id","members"."creation_subject_generations"."creator_account_snapshot_id",
      to_char("members"."creation_subject_generations"."auth_created_at" at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
    )::text,'UTF8')),'hex') and "members"."creation_subject_generations"."source_frame_sha256" ~ '^[0-9a-f]{64}$') is true)
);
--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" ADD CONSTRAINT "learning_creation_floors_generation_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_creations" ADD CONSTRAINT "learning_creations_generation_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" ADD CONSTRAINT "learning_pinta_objects_generation_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" ADD CONSTRAINT "learning_pinta_units_generation_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" ADD CONSTRAINT "learning_studio_heads_generation_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" ADD CONSTRAINT "learning_studio_objects_generation_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id") ON DELETE no action ON UPDATE no action;