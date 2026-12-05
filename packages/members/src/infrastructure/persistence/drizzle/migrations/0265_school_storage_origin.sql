ALTER TABLE "members"."lesson_creation_intents" DROP CONSTRAINT "lesson_creation_intents_object_origin_uq";--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" DROP CONSTRAINT "learning_creation_floors_generation_fk";
--> statement-breakpoint
ALTER TABLE "members"."learning_creations" DROP CONSTRAINT "learning_creations_generation_fk";
--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" DROP CONSTRAINT "lesson_creation_objects_intent_fk";
--> statement-breakpoint
ALTER TABLE "members"."learning_molda_objects" DROP CONSTRAINT "learning_molda_objects_generation_fk";
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" DROP CONSTRAINT "learning_pinta_objects_generation_fk";
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" DROP CONSTRAINT "learning_pinta_units_generation_fk";
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" DROP CONSTRAINT "learning_studio_heads_generation_fk";
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" DROP CONSTRAINT "learning_studio_objects_generation_fk";
--> statement-breakpoint
ALTER TABLE "members"."lesson_creation_intents" DROP CONSTRAINT "lesson_creation_intents_generation_fk";
--> statement-breakpoint
ALTER TABLE "members"."numbered_creation_intents" DROP CONSTRAINT "numbered_creation_intents_generation_fk";
--> statement-breakpoint
ALTER TABLE "members"."creation_subject_generations" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_creations" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_molda_objects" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."lesson_creation_intents" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."numbered_creation_intents" ALTER COLUMN "creator_account_snapshot_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "members"."creation_subject_generations" ADD CONSTRAINT "creation_subject_generations_institution_origin_fk" FOREIGN KEY ("subject_id","institution_origin_sha256","auth_created_at") REFERENCES "members"."canonical_learner_profiles"("profile_id","institution_origin_sha256","origin_auth_created_at") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" ADD CONSTRAINT "learning_creation_floors_generation_fk" FOREIGN KEY ("subject_kind","subject_id","storage_origin_key") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","storage_origin_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_creations" ADD CONSTRAINT "learning_creations_generation_fk" FOREIGN KEY ("subject_kind","subject_id","storage_origin_key") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","storage_origin_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" ADD CONSTRAINT "lesson_creation_objects_intent_fk" FOREIGN KEY ("subject_kind","subject_id","storage_origin_key","auth_created_at","operation_id","tool","block_id","revision","ticket_hash") REFERENCES "members"."lesson_creation_intents"("subject_kind","subject_id","storage_origin_key","auth_created_at","operation_id","tool","block_id","revision","ticket_hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_molda_objects" ADD CONSTRAINT "learning_molda_objects_generation_fk" FOREIGN KEY ("subject_kind","subject_id","storage_origin_key") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","storage_origin_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" ADD CONSTRAINT "learning_pinta_objects_generation_fk" FOREIGN KEY ("subject_kind","subject_id","storage_origin_key") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","storage_origin_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" ADD CONSTRAINT "learning_pinta_units_generation_fk" FOREIGN KEY ("subject_kind","subject_id","storage_origin_key") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","storage_origin_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" ADD CONSTRAINT "learning_studio_heads_generation_fk" FOREIGN KEY ("subject_kind","subject_id","storage_origin_key") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","storage_origin_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" ADD CONSTRAINT "learning_studio_objects_generation_fk" FOREIGN KEY ("subject_kind","subject_id","storage_origin_key") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","storage_origin_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."lesson_creation_intents" ADD CONSTRAINT "lesson_creation_intents_generation_fk" FOREIGN KEY ("subject_kind","subject_id","storage_origin_key","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","storage_origin_key","auth_created_at") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."numbered_creation_intents" ADD CONSTRAINT "numbered_creation_intents_generation_fk" FOREIGN KEY ("subject_kind","subject_id","storage_origin_key","auth_created_at") REFERENCES "members"."creation_subject_generations"("subject_kind","subject_id","storage_origin_key","auth_created_at") ON DELETE no action ON UPDATE no action;