-- Virada, lote V4 (07/12/2026): a importação do histórico V1 das criações, no escuro.
-- 1. A proveniência das seis tabelas canônicas espelho entra NOT VALID: as linhas que já existem
--    (todas nativas, com o padrão 'native_intent') não são varridas agora. A 0298 valida, num
--    deploy separado. Nenhum gatilho novo nas tabelas canônicas vivas.
-- 2. Os gatilhos do corte (0233) passam a aceitar import_admission e import_commit (de captured
--    para captured). A ativação segue recusada até a V7.
-- 3. Os livros novos (objetos da importação, pré-cópia, linhas importadas, volta da pausa) só
--    crescem: um recibo medido nunca muda, nada se apaga.
ALTER TABLE "members"."learning_creations" ADD CONSTRAINT "learning_creations_provenance_ck" CHECK (((provenance='native_intent' and import_admission_id is null) or (provenance='history_import' and import_admission_id is not null)) is true) NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_creations" ADD CONSTRAINT "learning_creations_import_admission_fk" FOREIGN KEY ("import_admission_id") REFERENCES "members"."creation_source_cut_operations"("id") NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" ADD CONSTRAINT "learning_creation_inventory_floors_provenance_ck" CHECK (((provenance='native_intent' and import_admission_id is null) or (provenance='history_import' and import_admission_id is not null)) is true) NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_creation_inventory_floors" ADD CONSTRAINT "learning_creation_inventory_floors_import_admission_fk" FOREIGN KEY ("import_admission_id") REFERENCES "members"."creation_source_cut_operations"("id") NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" ADD CONSTRAINT "learning_studio_sealed_heads_provenance_ck" CHECK (((provenance='native_intent' and import_admission_id is null) or (provenance='history_import' and import_admission_id is not null)) is true) NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_heads" ADD CONSTRAINT "learning_studio_sealed_heads_import_admission_fk" FOREIGN KEY ("import_admission_id") REFERENCES "members"."creation_source_cut_operations"("id") NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" ADD CONSTRAINT "learning_studio_sealed_objects_provenance_ck" CHECK (((provenance='native_intent' and import_admission_id is null) or (provenance='history_import' and import_admission_id is not null)) is true) NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_studio_sealed_objects" ADD CONSTRAINT "learning_studio_sealed_objects_import_admission_fk" FOREIGN KEY ("import_admission_id") REFERENCES "members"."creation_source_cut_operations"("id") NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" ADD CONSTRAINT "learning_pinta_causal_units_provenance_ck" CHECK (((provenance='native_intent' and import_admission_id is null) or (provenance='history_import' and import_admission_id is not null)) is true) NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_units" ADD CONSTRAINT "learning_pinta_causal_units_import_admission_fk" FOREIGN KEY ("import_admission_id") REFERENCES "members"."creation_source_cut_operations"("id") NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" ADD CONSTRAINT "learning_pinta_causal_objects_provenance_ck" CHECK (((provenance='native_intent' and import_admission_id is null) or (provenance='history_import' and import_admission_id is not null)) is true) NOT VALID;
--> statement-breakpoint
ALTER TABLE "members"."learning_pinta_causal_objects" ADD CONSTRAINT "learning_pinta_causal_objects_import_admission_fk" FOREIGN KEY ("import_admission_id") REFERENCES "members"."creation_source_cut_operations"("id") NOT VALID;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION members.guard_creation_cut_operation_row() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_source_cut_operations'::regclass OR
    NEW.kind NOT IN ('begin','capture','reconcile','seal_manifest','abort','import_admission','import_commit') THEN
    RAISE EXCEPTION 'Creation cut operation is not enabled' USING ERRCODE='23514';
  END IF;
  IF (NEW.record->>'version') IS DISTINCT FROM 'creation-source-cut-operation-v1'
    OR (NEW.record->>'actorId') IS DISTINCT FROM NEW.actor_id::text
    OR (NEW.record->>'requestHash') IS DISTINCT FROM NEW.request_hash
    OR (NEW.record#>>'{command,purpose}') IS DISTINCT FROM 'creation_source_cut_v1'
    OR (NEW.record#>>'{command,id}') IS DISTINCT FROM NEW.id::text
    OR (NEW.record#>>'{command,action}') IS DISTINCT FROM NEW.kind
    OR (NEW.record#>>'{result,view,id}') IS DISTINCT FROM NEW.cut_id::text
    OR (NEW.record#>>'{result,view,revision}') IS DISTINCT FROM NEW.result_revision::text
    OR (NEW.record->>'createdAt') IS DISTINCT FROM to_char(NEW.created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') THEN
    RAISE EXCEPTION 'Creation cut operation fields diverge' USING ERRCODE='23514';
  END IF;
  IF NEW.kind='import_admission' AND ((NEW.record#>>'{command,keyHash}') IS DISTINCT FROM NEW.key_hash
    OR (NEW.record#>>'{command,itemHash}') IS DISTINCT FROM NEW.item_hash
    OR (NEW.record#>>'{command,sourceHash}') IS DISTINCT FROM NEW.source_hash) THEN
    RAISE EXCEPTION 'Creation import admission fields diverge' USING ERRCODE='23514';
  END IF;
  IF NEW.kind='import_commit' AND ((NEW.record#>>'{command,admissionId}') IS DISTINCT FROM NEW.admission_id::text
    OR (NEW.record#>>'{command,admissionHash}') IS DISTINCT FROM NEW.admission_hash) THEN
    RAISE EXCEPTION 'Creation import commit fields diverge' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION members.check_creation_cut_receipt(p_cut uuid,p_revision integer,p_before jsonb,p_after jsonb,p_hash text)
RETURNS void LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
DECLARE accepted members.creation_source_cut_operations%ROWTYPE;
BEGIN
  SELECT o.* INTO accepted FROM members.creation_source_cut_operations o
    WHERE o.cut_id=p_cut AND o.result_revision=p_revision
    AND o.xmin::text::bigint=mod(pg_current_xact_id()::text::numeric,4294967296)::bigint;
  IF NOT FOUND OR accepted.result_view_hash IS DISTINCT FROM p_hash
    OR (accepted.record#>'{result,view}') IS DISTINCT FROM p_after
    OR (accepted.record->'beforeView') IS DISTINCT FROM coalesce(p_before,'null'::jsonb) THEN
    RAISE EXCEPTION 'Creation cut needs its accepted receipt in the same transaction' USING ERRCODE='23514';
  END IF;
  IF p_before IS NULL THEN
    IF accepted.kind<>'begin' OR accepted.id<>p_cut OR p_revision<>0 THEN
      RAISE EXCEPTION 'Creation cut genesis receipt diverges' USING ERRCODE='23514';
    END IF;
  ELSE
    IF accepted.kind='begin' OR accepted.record#>>'{command,cutId}' IS DISTINCT FROM p_cut::text
      OR accepted.record#>>'{command,expectedRevision}' IS DISTINCT FROM (p_revision-1)::text
      OR NOT EXISTS(SELECT 1 FROM members.creation_source_cut_operations prior
        WHERE prior.cut_id=p_cut AND prior.result_revision=p_revision-1
        AND prior.record#>'{result,view}'=p_before)
      OR NOT ((accepted.kind='capture' AND p_before->>'state'='capturing' AND p_after->>'state' IN ('capturing','captured'))
        OR (accepted.kind='reconcile' AND p_before->>'state' IN ('capturing','captured') AND p_after->>'state'=p_before->>'state')
        OR (accepted.kind='seal_manifest' AND p_before->>'state'='captured' AND p_after->>'state'='manifest_sealed')
        OR (accepted.kind='abort' AND p_after->>'state'='aborted')
        OR (accepted.kind IN ('import_admission','import_commit') AND p_before->>'state'='captured' AND p_after->>'state'='captured')) THEN
      RAISE EXCEPTION 'Creation cut receipt transition diverges' USING ERRCODE='23514';
    END IF;
  END IF;
END $$;
--> statement-breakpoint
CREATE FUNCTION members.guard_creation_history_ledger_statement() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID NOT IN ('members.creation_source_import_objects'::regclass,'members.creation_history_precopies'::regclass,
    'members.creation_history_import_rows'::regclass,'members.creation_source_unfreezes'::regclass) THEN
    RAISE EXCEPTION 'Creation history ledger relation is not registered' USING ERRCODE='23514';
  END IF;
  RAISE EXCEPTION 'Creation history ledger is append only' USING ERRCODE='23514';
END $$;
--> statement-breakpoint
CREATE TRIGGER creation_import_objects_append_only BEFORE DELETE OR TRUNCATE ON members.creation_source_import_objects
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_history_ledger_statement();
--> statement-breakpoint
CREATE TRIGGER creation_history_precopies_append_only BEFORE DELETE OR TRUNCATE ON members.creation_history_precopies
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_history_ledger_statement();
--> statement-breakpoint
CREATE TRIGGER creation_history_import_rows_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON members.creation_history_import_rows
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_history_ledger_statement();
--> statement-breakpoint
CREATE TRIGGER creation_source_unfreezes_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON members.creation_source_unfreezes
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_history_ledger_statement();
--> statement-breakpoint
-- Um objeto nasce na transação da própria admissão; depois só sai de planejado para medido.
CREATE FUNCTION members.guard_creation_import_object_row() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_source_import_objects'::regclass THEN
    RAISE EXCEPTION 'Creation history ledger relation is not registered' USING ERRCODE='23514';
  END IF;
  IF TG_OP='INSERT' THEN
    IF NOT EXISTS(SELECT 1 FROM members.creation_source_cut_operations o
      WHERE o.id=NEW.admission_id AND o.kind='import_admission' AND o.cut_id=NEW.cut_id
        AND o.xmin::text::bigint=mod(pg_current_xact_id()::text::numeric,4294967296)::bigint) THEN
      RAISE EXCEPTION 'Creation import object needs its admission in the same transaction' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.state<>'planned' OR NEW.state<>'measured'
    OR (to_jsonb(NEW)-ARRAY['state','receipt','receipt_hash']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['state','receipt','receipt_hash']) THEN
    RAISE EXCEPTION 'Creation import object receipt is immutable' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER creation_import_objects_row BEFORE INSERT OR UPDATE ON members.creation_source_import_objects
  FOR EACH ROW EXECUTE FUNCTION members.guard_creation_import_object_row();
--> statement-breakpoint
CREATE FUNCTION members.guard_creation_history_precopy_row() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_history_precopies'::regclass THEN
    RAISE EXCEPTION 'Creation history ledger relation is not registered' USING ERRCODE='23514';
  END IF;
  IF OLD.state<>'planned' OR NEW.state<>'measured'
    OR (to_jsonb(NEW)-ARRAY['state','receipt','receipt_hash','measured_at']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['state','receipt','receipt_hash','measured_at']) THEN
    RAISE EXCEPTION 'Creation history precopy receipt is immutable' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER creation_history_precopies_row BEFORE UPDATE ON members.creation_history_precopies
  FOR EACH ROW EXECUTE FUNCTION members.guard_creation_history_precopy_row();
--> statement-breakpoint
-- A linha do livro nasce na transação do próprio commit da importação.
CREATE FUNCTION members.guard_creation_history_import_row() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_history_import_rows'::regclass THEN
    RAISE EXCEPTION 'Creation history ledger relation is not registered' USING ERRCODE='23514';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM members.creation_source_cut_operations o
    WHERE o.id=NEW.commit_id AND o.kind='import_commit' AND o.cut_id=NEW.cut_id AND o.admission_id=NEW.admission_id
      AND o.xmin::text::bigint=mod(pg_current_xact_id()::text::numeric,4294967296)::bigint) THEN
    RAISE EXCEPTION 'Creation history import row needs its commit in the same transaction' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER creation_history_import_rows_row BEFORE INSERT ON members.creation_history_import_rows
  FOR EACH ROW EXECUTE FUNCTION members.guard_creation_history_import_row();
