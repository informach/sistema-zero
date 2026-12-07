-- Virada, lote V4: valida a proveniência que a 0297 criou NOT VALID. Deploy separado: o
-- VALIDATE varre a tabela com SHARE UPDATE EXCLUSIVE (leituras e escritas seguem).
ALTER TABLE "members"."learning_creations" VALIDATE CONSTRAINT "learning_creations_provenance_ck";
--> statement-breakpoint
ALTER TABLE "members"."learning_creations" VALIDATE CONSTRAINT "learning_creations_import_admission_fk";
--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" VALIDATE CONSTRAINT "learning_creation_inventory_floors_provenance_ck";
--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" VALIDATE CONSTRAINT "learning_creation_inventory_floors_import_admission_fk";
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" VALIDATE CONSTRAINT "learning_studio_sealed_heads_provenance_ck";
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" VALIDATE CONSTRAINT "learning_studio_sealed_heads_import_admission_fk";
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" VALIDATE CONSTRAINT "learning_studio_sealed_objects_provenance_ck";
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" VALIDATE CONSTRAINT "learning_studio_sealed_objects_import_admission_fk";
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" VALIDATE CONSTRAINT "learning_pinta_causal_units_provenance_ck";
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" VALIDATE CONSTRAINT "learning_pinta_causal_units_import_admission_fk";
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" VALIDATE CONSTRAINT "learning_pinta_causal_objects_provenance_ck";
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" VALIDATE CONSTRAINT "learning_pinta_causal_objects_import_admission_fk";
