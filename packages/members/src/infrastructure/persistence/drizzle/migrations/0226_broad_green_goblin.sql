CREATE TABLE "members"."learning_pensa_bindings" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"source" text NOT NULL,
	"operation_id" uuid NOT NULL,
	"source_sha256" text NOT NULL,
	"identity_facts_sha256" text NOT NULL,
	"binding_sha256" text NOT NULL,
	"created_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "learning_pensa_binding_provenance_uq" UNIQUE("id","subject_kind","subject_id","creator_account_snapshot_id","auth_created_at"),
	CONSTRAINT "learning_pensa_binding_source_ck" CHECK ("members"."learning_pensa_bindings"."source" in ('native_acceptance','reviewed_history')),
	CONSTRAINT "learning_pensa_binding_hash_ck" CHECK ("members"."learning_pensa_bindings"."source_sha256" ~ '^[a-f0-9]{64}$' and "members"."learning_pensa_bindings"."identity_facts_sha256" ~ '^[a-f0-9]{64}$' and "members"."learning_pensa_bindings"."binding_sha256" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_checkpoints" (
	"id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"revision_id" uuid NOT NULL,
	"manifest_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"snapshot" jsonb NOT NULL,
	"snapshot_sha256" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp(6) with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_cleanup_jobs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"effect_id" uuid NOT NULL,
	"manifest_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"not_before" timestamp(6) with time zone NOT NULL,
	"attempts" integer NOT NULL,
	"lease_id" uuid,
	"lease_until" timestamp(6) with time zone,
	"completed_at" timestamp(6) with time zone,
	"error_code" text,
	CONSTRAINT "learning_pensa_cleanup_lease_ck" CHECK ("members"."learning_pensa_cleanup_jobs"."attempts">=0 and (("members"."learning_pensa_cleanup_jobs"."lease_id" is null)=("members"."learning_pensa_cleanup_jobs"."lease_until" is null)))
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_commands" (
	"id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"request_id" uuid NOT NULL,
	"hash_version" text NOT NULL,
	"request_sha256" text NOT NULL,
	"kind" text NOT NULL,
	"command" jsonb,
	"accepted_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "learning_pensa_command_request_uq" UNIQUE("request_id"),
	CONSTRAINT "learning_pensa_command_hash_uq" UNIQUE("project_id","request_id","hash_version","request_sha256"),
	CONSTRAINT "learning_pensa_command_hash_ck" CHECK ("members"."learning_pensa_commands"."hash_version" in ('legacy_actor_v1','subject_v1') and "members"."learning_pensa_commands"."request_sha256" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_drafts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"base_revision_id" uuid,
	"revision" integer NOT NULL,
	"status" text NOT NULL,
	"data" jsonb NOT NULL,
	"updated_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "learning_pensa_draft_project_id_uq" UNIQUE("project_id","id"),
	CONSTRAINT "learning_pensa_draft_status_ck" CHECK ("members"."learning_pensa_drafts"."status" in ('collecting','needs_choice','ready','accepted','discarded') and "members"."learning_pensa_drafts"."revision">=0)
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_effects" (
	"id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"author_kind" text NOT NULL,
	"author_id" uuid NOT NULL,
	"author_creator_account_snapshot_id" uuid NOT NULL,
	"author_auth_created_at" timestamp(6) with time zone NOT NULL,
	"command_request_id" uuid NOT NULL,
	"command_hash_version" text NOT NULL,
	"command_sha256" text NOT NULL,
	"kind" text NOT NULL,
	"record" jsonb NOT NULL,
	"record_sha256" text NOT NULL,
	"status" text NOT NULL,
	"lease_id" uuid,
	"lease_until" timestamp(6) with time zone,
	"accepted_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "learning_pensa_effect_project_uq" UNIQUE("project_id","id"),
	CONSTRAINT "learning_pensa_effect_kind_ck" CHECK ("members"."learning_pensa_effects"."kind" in ('planning','help','voice','checkpoint_copy','restore_copy','reward','cleanup')),
	CONSTRAINT "learning_pensa_effect_status_ck" CHECK ("members"."learning_pensa_effects"."status" in ('accepted','running','completed','cancelled','needs_review') and (("members"."learning_pensa_effects"."lease_id" is null)=("members"."learning_pensa_effects"."lease_until" is null))),
	CONSTRAINT "learning_pensa_effect_content_ck" CHECK (("members"."learning_pensa_effects"."record"->>'id'="members"."learning_pensa_effects"."id"::text and "members"."learning_pensa_effects"."record"->>'projectId'="members"."learning_pensa_effects"."project_id"::text and "members"."learning_pensa_effects"."record"->>'kind'="members"."learning_pensa_effects"."kind" and "members"."learning_pensa_effects"."record_sha256" ~ '^[a-f0-9]{64}$') is true)
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_manifest_objects" (
	"project_id" uuid NOT NULL,
	"manifest_id" uuid NOT NULL,
	"object_id" uuid NOT NULL,
	"sha256" text NOT NULL,
	"bytes" bigint NOT NULL,
	CONSTRAINT "learning_pensa_manifest_objects_manifest_id_object_id_pk" PRIMARY KEY("manifest_id","object_id")
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_manifests" (
	"id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"effect_id" uuid NOT NULL,
	"manifest" jsonb NOT NULL,
	"sha256" text NOT NULL,
	"created_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "learning_pensa_manifest_project_uq" UNIQUE("project_id","id"),
	CONSTRAINT "learning_pensa_manifest_hash_ck" CHECK ("members"."learning_pensa_manifests"."sha256" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_messages" (
	"id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"data" jsonb NOT NULL,
	"created_at" timestamp(6) with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_narrations" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"effect_id" uuid NOT NULL,
	"object_id" uuid,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"chars" integer NOT NULL,
	"status" text NOT NULL,
	"lease_id" uuid NOT NULL,
	"lease_until" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "learning_pensa_narration_chars_ck" CHECK ("members"."learning_pensa_narrations"."chars" between 1 and 4000 and "members"."learning_pensa_narrations"."id" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_objects" (
	"id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"effect_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"storage_key" text NOT NULL,
	"sha256" text NOT NULL,
	"bytes" bigint NOT NULL,
	"kind" text NOT NULL,
	"state" text NOT NULL,
	CONSTRAINT "learning_pensa_object_storage_uq" UNIQUE("storage_key"),
	CONSTRAINT "learning_pensa_object_project_uq" UNIQUE("id","project_id"),
	CONSTRAINT "learning_pensa_object_hash_uq" UNIQUE("id","project_id","sha256","bytes"),
	CONSTRAINT "learning_pensa_object_data_ck" CHECK ("members"."learning_pensa_objects"."sha256" ~ '^[a-f0-9]{64}$' and "members"."learning_pensa_objects"."bytes">0 and "members"."learning_pensa_objects"."bytes"<=9007199254740991 and "members"."learning_pensa_objects"."state" in ('reserved','verified','published','orphan','retired') and "members"."learning_pensa_objects"."kind" in ('studio_root','asset_part','checkpoint_root','checkpoint_part','voice'))
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_operations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"effect_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"draft_id" uuid,
	"kind" text NOT NULL,
	"input_revision" integer NOT NULL,
	"attempts" integer NOT NULL,
	"status" text NOT NULL,
	"step" text NOT NULL,
	"calls" integer NOT NULL,
	"budget" jsonb NOT NULL,
	"input" jsonb NOT NULL,
	"output" jsonb NOT NULL,
	"lease_id" uuid,
	"lease_until" timestamp(6) with time zone,
	"error_code" text,
	"created_at" timestamp(6) with time zone NOT NULL,
	"updated_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "learning_pensa_operation_state_ck" CHECK ("members"."learning_pensa_operations"."status" in ('queued','running','waiting','succeeded','failed','cancelled') and "members"."learning_pensa_operations"."kind" in ('planning','help','checkpoint','restore') and "members"."learning_pensa_operations"."calls">=0 and "members"."learning_pensa_operations"."attempts">=0 and "members"."learning_pensa_operations"."input_revision">=0 and (("members"."learning_pensa_operations"."lease_id" is null)=("members"."learning_pensa_operations"."lease_until" is null)))
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_participants" (
	"id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"binding_id" uuid NOT NULL,
	"state" text NOT NULL,
	"code" boolean NOT NULL,
	"art" boolean NOT NULL,
	"acceptance_sha256" text NOT NULL,
	"joined_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "learning_pensa_participants_project_id_subject_kind_subject_id_pk" PRIMARY KEY("project_id","subject_kind","subject_id"),
	CONSTRAINT "learning_pensa_participant_id_uq" UNIQUE("id"),
	CONSTRAINT "learning_pensa_participant_state_ck" CHECK ("members"."learning_pensa_participants"."state" in ('active','left','removed')),
	CONSTRAINT "learning_pensa_participant_hash_ck" CHECK ("members"."learning_pensa_participants"."acceptance_sha256" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_progress" (
	"project_id" uuid NOT NULL,
	"mission_id" uuid NOT NULL,
	"revision_id" uuid NOT NULL,
	"progress_revision" integer NOT NULL,
	"data" jsonb NOT NULL,
	"updated_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "learning_pensa_progress_project_id_mission_id_pk" PRIMARY KEY("project_id","mission_id"),
	CONSTRAINT "learning_pensa_progress_content_ck" CHECK (("members"."learning_pensa_progress"."progress_revision">=0 and "members"."learning_pensa_progress"."data"->>'missionId'="members"."learning_pensa_progress"."mission_id"::text) is true)
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_projects" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"binding_id" uuid NOT NULL,
	"name" text NOT NULL,
	"status" text NOT NULL,
	"paused" boolean NOT NULL,
	"metadata_revision" integer NOT NULL,
	"team_revision" integer NOT NULL,
	"execution_revision" integer NOT NULL,
	"active_revision_id" uuid,
	"share_code" text,
	"game_creation" jsonb,
	"restored_save_revision" text,
	"created_at" timestamp(6) with time zone NOT NULL,
	"updated_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "learning_pensa_project_status_ck" CHECK ("members"."learning_pensa_projects"."status" in ('active','archived')),
	CONSTRAINT "learning_pensa_project_revisions_ck" CHECK ("members"."learning_pensa_projects"."metadata_revision">=0 and "members"."learning_pensa_projects"."team_revision">=0 and "members"."learning_pensa_projects"."execution_revision">=0)
);
--> statement-breakpoint
CREATE TABLE "members"."learning_pensa_revisions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"project_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"creator_account_snapshot_id" uuid NOT NULL,
	"auth_created_at" timestamp(6) with time zone NOT NULL,
	"number" integer NOT NULL,
	"previous_revision_id" uuid,
	"snapshot" jsonb NOT NULL,
	"snapshot_sha256" text NOT NULL,
	"legacy_record" jsonb,
	"accepted_at" timestamp(6) with time zone NOT NULL,
	CONSTRAINT "learning_pensa_revision_project_id_uq" UNIQUE("project_id","id"),
	CONSTRAINT "learning_pensa_revision_number_uq" UNIQUE("project_id","number"),
	CONSTRAINT "learning_pensa_revision_content_ck" CHECK (("members"."learning_pensa_revisions"."number">0 and "members"."learning_pensa_revisions"."snapshot_sha256" ~ '^[a-f0-9]{64}$' and "members"."learning_pensa_revisions"."snapshot"->>'id'="members"."learning_pensa_revisions"."id"::text and "members"."learning_pensa_revisions"."snapshot"->>'projectId'="members"."learning_pensa_revisions"."project_id"::text) is true)
);
--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_bindings" ADD CONSTRAINT "learning_pensa_binding_subject_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_checkpoints" ADD CONSTRAINT "learning_pensa_checkpoints_project_id_learning_pensa_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "members"."learning_pensa_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_checkpoints" ADD CONSTRAINT "learning_pensa_checkpoint_subject_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_checkpoints" ADD CONSTRAINT "learning_pensa_checkpoint_revision_fk" FOREIGN KEY ("project_id","revision_id") REFERENCES "members"."learning_pensa_revisions"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_checkpoints" ADD CONSTRAINT "learning_pensa_checkpoint_manifest_fk" FOREIGN KEY ("project_id","manifest_id") REFERENCES "members"."learning_pensa_manifests"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_cleanup_jobs" ADD CONSTRAINT "learning_pensa_cleanup_subject_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_cleanup_jobs" ADD CONSTRAINT "learning_pensa_cleanup_effect_fk" FOREIGN KEY ("project_id","effect_id") REFERENCES "members"."learning_pensa_effects"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_cleanup_jobs" ADD CONSTRAINT "learning_pensa_cleanup_manifest_fk" FOREIGN KEY ("project_id","manifest_id") REFERENCES "members"."learning_pensa_manifests"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_commands" ADD CONSTRAINT "learning_pensa_command_subject_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_drafts" ADD CONSTRAINT "learning_pensa_drafts_project_id_learning_pensa_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "members"."learning_pensa_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_drafts" ADD CONSTRAINT "learning_pensa_draft_base_fk" FOREIGN KEY ("project_id","base_revision_id") REFERENCES "members"."learning_pensa_revisions"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_effects" ADD CONSTRAINT "learning_pensa_effect_recipient_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_effects" ADD CONSTRAINT "learning_pensa_effect_author_fk" FOREIGN KEY ("author_kind","author_id","author_creator_account_snapshot_id","author_auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_effects" ADD CONSTRAINT "learning_pensa_effect_command_fk" FOREIGN KEY ("project_id","command_request_id","command_hash_version","command_sha256") REFERENCES "members"."learning_pensa_commands"("project_id","request_id","hash_version","request_sha256") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_manifest_objects" ADD CONSTRAINT "learning_pensa_manifest_object_manifest_fk" FOREIGN KEY ("project_id","manifest_id") REFERENCES "members"."learning_pensa_manifests"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_manifest_objects" ADD CONSTRAINT "learning_pensa_manifest_object_hash_fk" FOREIGN KEY ("object_id","project_id","sha256","bytes") REFERENCES "members"."learning_pensa_objects"("id","project_id","sha256","bytes") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_manifests" ADD CONSTRAINT "learning_pensa_manifest_effect_fk" FOREIGN KEY ("project_id","effect_id") REFERENCES "members"."learning_pensa_effects"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_messages" ADD CONSTRAINT "learning_pensa_messages_project_id_learning_pensa_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "members"."learning_pensa_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_messages" ADD CONSTRAINT "learning_pensa_message_subject_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_narrations" ADD CONSTRAINT "learning_pensa_narration_subject_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_narrations" ADD CONSTRAINT "learning_pensa_narration_effect_fk" FOREIGN KEY ("project_id","effect_id") REFERENCES "members"."learning_pensa_effects"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_narrations" ADD CONSTRAINT "learning_pensa_narration_object_fk" FOREIGN KEY ("object_id","project_id") REFERENCES "members"."learning_pensa_objects"("id","project_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_objects" ADD CONSTRAINT "learning_pensa_object_subject_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_objects" ADD CONSTRAINT "learning_pensa_object_effect_fk" FOREIGN KEY ("project_id","effect_id") REFERENCES "members"."learning_pensa_effects"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_operations" ADD CONSTRAINT "learning_pensa_operations_project_id_learning_pensa_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "members"."learning_pensa_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_operations" ADD CONSTRAINT "learning_pensa_operation_subject_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_operations" ADD CONSTRAINT "learning_pensa_operation_effect_fk" FOREIGN KEY ("project_id","effect_id") REFERENCES "members"."learning_pensa_effects"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_operations" ADD CONSTRAINT "learning_pensa_operation_draft_fk" FOREIGN KEY ("project_id","draft_id") REFERENCES "members"."learning_pensa_drafts"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_participants" ADD CONSTRAINT "learning_pensa_participants_project_id_learning_pensa_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "members"."learning_pensa_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_participants" ADD CONSTRAINT "learning_pensa_participant_binding_fk" FOREIGN KEY ("binding_id","subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."learning_pensa_bindings"("id","subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_progress" ADD CONSTRAINT "learning_pensa_progress_project_id_learning_pensa_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "members"."learning_pensa_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_progress" ADD CONSTRAINT "learning_pensa_progress_revision_fk" FOREIGN KEY ("project_id","revision_id") REFERENCES "members"."learning_pensa_revisions"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_projects" ADD CONSTRAINT "learning_pensa_project_binding_fk" FOREIGN KEY ("binding_id","subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."learning_pensa_bindings"("id","subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_projects" ADD CONSTRAINT "learning_pensa_active_revision_fk" FOREIGN KEY ("id","active_revision_id") REFERENCES "members"."learning_pensa_revisions"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_revisions" ADD CONSTRAINT "learning_pensa_revisions_project_id_learning_pensa_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "members"."learning_pensa_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_revisions" ADD CONSTRAINT "learning_pensa_revision_subject_fk" FOREIGN KEY ("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","creator_account_snapshot_id","auth_created_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pensa_revisions" ADD CONSTRAINT "learning_pensa_previous_revision_fk" FOREIGN KEY ("project_id","previous_revision_id") REFERENCES "members"."learning_pensa_revisions"("project_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "learning_pensa_active_draft_uq" ON "members"."learning_pensa_drafts" USING btree ("project_id") WHERE "members"."learning_pensa_drafts"."status" in ('collecting','needs_choice','ready');--> statement-breakpoint
CREATE INDEX "learning_pensa_message_page_idx" ON "members"."learning_pensa_messages" USING btree ("project_id","created_at","id");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_pensa_programmer_uq" ON "members"."learning_pensa_participants" USING btree ("project_id") WHERE "members"."learning_pensa_participants"."code" and "members"."learning_pensa_participants"."state"='active';--> statement-breakpoint
CREATE UNIQUE INDEX "learning_pensa_share_code_uq" ON "members"."learning_pensa_projects" USING btree ("share_code") WHERE "members"."learning_pensa_projects"."share_code" is not null;--> statement-breakpoint
CREATE INDEX "learning_pensa_project_owner_idx" ON "members"."learning_pensa_projects" USING btree ("subject_kind","subject_id","status");