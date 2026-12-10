-- Lote M do Sistema Zero Escola (08/12/2026): a junção do perfil da escola no da família.
-- A cópia que a junção grava em F nas tabelas canônicas e na fila dos objetos da aula leva
-- provenance = 'profile_merge' e o profile_merge_run_id (0309). As CHECKs da proveniência da 0306
-- passam a aceitar essa terceira forma, de novo NOT VALID: nenhuma linha existente é varrida agora
-- (todas nativas ou importadas, que seguem valendo), e o VALIDATE planejado na V4 continua valendo
-- com os mesmos nomes. A fila da aula: a cópia não tem intenção nativa, então vai sem bilhete.
-- Espera curta pelas travas: um pré-deploy ocupado falha e é repetido, sem segurar as gravações.
SET LOCAL lock_timeout = '5s';
--> statement-breakpoint
ALTER TABLE "members"."learning_creations" DROP CONSTRAINT "learning_creations_provenance_ck";
--> statement-breakpoint
ALTER TABLE "members"."learning_creations" ADD CONSTRAINT "learning_creations_provenance_ck" CHECK (((provenance='native_intent' and import_admission_id is null and profile_merge_run_id is null) or (provenance='history_import' and import_admission_id is not null and profile_merge_run_id is null) or (provenance='profile_merge' and import_admission_id is null and profile_merge_run_id is not null)) is true) NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" DROP CONSTRAINT "learning_creation_inventory_floors_provenance_ck";
--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" ADD CONSTRAINT "learning_creation_inventory_floors_provenance_ck" CHECK (((provenance='native_intent' and import_admission_id is null and profile_merge_run_id is null) or (provenance='history_import' and import_admission_id is not null and profile_merge_run_id is null) or (provenance='profile_merge' and import_admission_id is null and profile_merge_run_id is not null)) is true) NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" DROP CONSTRAINT "learning_studio_sealed_heads_provenance_ck";
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" ADD CONSTRAINT "learning_studio_sealed_heads_provenance_ck" CHECK (((provenance='native_intent' and import_admission_id is null and profile_merge_run_id is null) or (provenance='history_import' and import_admission_id is not null and profile_merge_run_id is null) or (provenance='profile_merge' and import_admission_id is null and profile_merge_run_id is not null)) is true) NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" DROP CONSTRAINT "learning_studio_sealed_objects_provenance_ck";
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" ADD CONSTRAINT "learning_studio_sealed_objects_provenance_ck" CHECK (((provenance='native_intent' and import_admission_id is null and profile_merge_run_id is null) or (provenance='history_import' and import_admission_id is not null and profile_merge_run_id is null) or (provenance='profile_merge' and import_admission_id is null and profile_merge_run_id is not null)) is true) NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" DROP CONSTRAINT "learning_pinta_causal_units_provenance_ck";
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" ADD CONSTRAINT "learning_pinta_causal_units_provenance_ck" CHECK (((provenance='native_intent' and import_admission_id is null and profile_merge_run_id is null) or (provenance='history_import' and import_admission_id is not null and profile_merge_run_id is null) or (provenance='profile_merge' and import_admission_id is null and profile_merge_run_id is not null)) is true) NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" DROP CONSTRAINT "learning_pinta_causal_objects_provenance_ck";
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" ADD CONSTRAINT "learning_pinta_causal_objects_provenance_ck" CHECK (((provenance='native_intent' and import_admission_id is null and profile_merge_run_id is null) or (provenance='history_import' and import_admission_id is not null and profile_merge_run_id is null) or (provenance='profile_merge' and import_admission_id is null and profile_merge_run_id is not null)) is true) NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" DROP CONSTRAINT "learning_lesson_creation_objects_provenance_ck";
--> statement-breakpoint
ALTER TABLE "members"."learning_lesson_creation_objects" ADD CONSTRAINT "learning_lesson_creation_objects_provenance_ck" CHECK (((provenance='native_intent' and import_admission_id is null and profile_merge_run_id is null and ticket_hash is not null) or (provenance='history_import' and import_admission_id is not null and profile_merge_run_id is null and ticket_hash is null) or (provenance='profile_merge' and import_admission_id is null and profile_merge_run_id is not null and ticket_hash is null)) is true) NOT VALID;
