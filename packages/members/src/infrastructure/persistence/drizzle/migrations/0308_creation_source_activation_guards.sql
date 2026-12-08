-- Virada, lote V7a (08/12/2026): a ativação da fonte canônica das criações, por código.
-- 1. Os recibos do corte aceitam a ativação (do manifesto selado para activated) e a desativação
--    (de activated de volta ao manifesto selado). O resto das funções é a 0233/0306 byte a byte.
-- 2. O livro das operações da fonte só cresce. Uma operação canonical/2 só nasce na transação
--    que grava o recibo `activate` do corte, ativa o corte e vira a linha de controle para ela.
-- 3. A linha de controle só fica em canonical apontando para uma ativação cujo corte segue
--    activated (uma ativação desfeita não volta por um UPDATE). Sair de canonical só com a
--    desativação da mesma ativação na mesma transação (o mesmo xmin); um UPDATE direto é recusado.
-- 4. Os livros novos: os pulados do selo (só na transação do selo), a desativação (só junto com a
--    linha de controle de volta à pausa e o recibo `deactivate`) e a renovação do vínculo revisado
--    (só na pausa do freeze dela; nunca muda; sai em cascata com o vínculo).
CREATE OR REPLACE FUNCTION members.guard_creation_cut_operation_row() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_source_cut_operations'::regclass OR
    NEW.kind NOT IN ('begin','capture','reconcile','seal_manifest','abort','import_admission','import_commit','activate','deactivate') THEN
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
  -- 0308 creation_source_activation: o recibo da ativação leva o mesmo freeze do corte.
  IF NEW.kind='activate' AND (NEW.record#>>'{command,freeze,operationId}') IS DISTINCT FROM
    (NEW.record#>>'{result,view,freeze,operationId}') THEN
    RAISE EXCEPTION 'Creation source activation freeze diverges' USING ERRCODE='23514';
  END IF;
  -- /0308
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
        OR (accepted.kind IN ('import_admission','import_commit') AND p_before->>'state'='captured' AND p_after->>'state'='captured')
        OR (accepted.kind='activate' AND p_before->>'state'='manifest_sealed' AND p_after->>'state'='activated')
        OR (accepted.kind='deactivate' AND p_before->>'state'='activated' AND p_after->>'state'='manifest_sealed')) THEN
      RAISE EXCEPTION 'Creation cut receipt transition diverges' USING ERRCODE='23514';
    END IF;
  END IF;
END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION members.guard_creation_cut_header_row() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_source_cuts'::regclass THEN
    RAISE EXCEPTION 'Creation cut relation is not registered' USING ERRCODE='23514';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM members.creation_source_controls c WHERE c.id='creations'
    AND (c.operation_id,c.mode,c.version)=(NEW.freeze_operation_id,NEW.freeze_mode,NEW.freeze_version)) THEN
    RAISE EXCEPTION 'Creation cut source changed' USING ERRCODE='23514';
  END IF;
  IF TG_OP='INSERT' THEN
    IF NEW.revision<>0 OR NEW.state<>'capturing' THEN
      RAISE EXCEPTION 'Creation cut must begin at revision zero' USING ERRCODE='23514';
    END IF;
  ELSE
    IF (to_jsonb(NEW)-ARRAY['revision','state','view','view_hash','chain_hash','manifest_hash','updated_at'])
       IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['revision','state','view','view_hash','chain_hash','manifest_hash','updated_at'])
       OR NEW.revision<>OLD.revision+1 OR NEW.updated_at<OLD.updated_at
       OR OLD.state NOT IN ('capturing','captured','manifest_sealed','activated')
       OR NOT ((OLD.state='capturing' AND NEW.state IN ('capturing','captured','aborted'))
         OR (OLD.state='captured' AND NEW.state IN ('captured','manifest_sealed','aborted'))
         OR (OLD.state='manifest_sealed' AND NEW.state IN ('aborted','activated'))
         OR (OLD.state='activated' AND NEW.state='manifest_sealed')) THEN
      RAISE EXCEPTION 'Creation cut header transition is not accepted' USING ERRCODE='23514';
    END IF;
  END IF;
  IF (NEW.view->>'id') IS DISTINCT FROM NEW.id::text
    OR (NEW.view->>'revision') IS DISTINCT FROM NEW.revision::text
    OR (NEW.view->>'state') IS DISTINCT FROM NEW.state
    OR (NEW.view->>'chainHash') IS DISTINCT FROM NEW.chain_hash
    OR (NEW.view->>'manifestHash') IS DISTINCT FROM NEW.manifest_hash
    OR (NEW.view#>>'{freeze,operationId}') IS DISTINCT FROM NEW.freeze_operation_id::text
    OR (NEW.view#>>'{freeze,version}') IS DISTINCT FROM NEW.freeze_version::text
    OR (NEW.view->>'createdAt') IS DISTINCT FROM to_char(NEW.created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
    OR (NEW.view->>'updatedAt') IS DISTINCT FROM to_char(NEW.updated_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') THEN
    RAISE EXCEPTION 'Creation cut header fields diverge' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE FUNCTION members.guard_creation_activation_ledger_statement() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID NOT IN ('members.creation_source_operations'::regclass,'members.creation_source_cut_skips'::regclass,
    'members.creation_source_deactivations'::regclass,'members.creation_subject_binding_renewals'::regclass) THEN
    RAISE EXCEPTION 'Creation activation ledger relation is not registered' USING ERRCODE='23514';
  END IF;
  RAISE EXCEPTION 'Creation activation ledger is append only' USING ERRCODE='23514';
END $$;
--> statement-breakpoint
CREATE TRIGGER creation_source_operations_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON members.creation_source_operations
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_activation_ledger_statement();
--> statement-breakpoint
CREATE TRIGGER creation_source_cut_skips_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON members.creation_source_cut_skips
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_activation_ledger_statement();
--> statement-breakpoint
CREATE TRIGGER creation_source_deactivations_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON members.creation_source_deactivations
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_activation_ledger_statement();
--> statement-breakpoint
-- A renovação sai com o vínculo (o apagamento do sujeito e a purga apagam o vínculo, em cascata).
CREATE TRIGGER creation_subject_binding_renewals_no_update BEFORE UPDATE OR TRUNCATE ON members.creation_subject_binding_renewals
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_activation_ledger_statement();
--> statement-breakpoint
-- Só a cascata do vínculo apaga a renovação: com o vínculo ainda lá, o DELETE direto recusa.
CREATE FUNCTION members.guard_creation_binding_renewal_delete() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_subject_binding_renewals'::regclass THEN
    RAISE EXCEPTION 'Creation activation ledger relation is not registered' USING ERRCODE='23514';
  END IF;
  IF EXISTS(SELECT 1 FROM members.creation_subject_bindings b
      WHERE (b.user_id,b.physical_audience,b.scope,b.tool,b.scope_ref)=(OLD.user_id,OLD.physical_audience,OLD.scope,OLD.tool,OLD.scope_ref)) THEN
    RAISE EXCEPTION 'Creation binding renewal leaves only with its binding' USING ERRCODE='23514';
  END IF;
  RETURN OLD;
END $$;
--> statement-breakpoint
CREATE TRIGGER creation_subject_binding_renewals_delete BEFORE DELETE ON members.creation_subject_binding_renewals
  FOR EACH ROW EXECUTE FUNCTION members.guard_creation_binding_renewal_delete();
--> statement-breakpoint
-- A operação canonical/2 só existe com a ativação inteira na mesma transação.
CREATE FUNCTION members.guard_creation_source_activation() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_source_operations'::regclass THEN
    RAISE EXCEPTION 'Creation activation ledger relation is not registered' USING ERRCODE='23514';
  END IF;
  IF NEW.mode<>'canonical' THEN RETURN NULL; END IF;
  IF NOT EXISTS(SELECT 1 FROM members.creation_source_cut_operations o
      JOIN members.creation_source_cuts k ON k.id=o.cut_id AND k.state='activated'
        AND k.revision=o.result_revision
        AND k.xmin::text::bigint=mod(pg_current_xact_id()::text::numeric,4294967296)::bigint
      WHERE o.id=NEW.id AND o.kind='activate'
        AND o.xmin::text::bigint=mod(pg_current_xact_id()::text::numeric,4294967296)::bigint
        AND (NEW.record#>>'{command,cutId}')=k.id::text
        AND (NEW.record#>>'{before,operationId}')=k.freeze_operation_id::text)
    OR NOT EXISTS(SELECT 1 FROM members.creation_source_controls c WHERE c.id='creations'
      AND c.mode='canonical' AND c.version=2 AND c.operation_id=NEW.id
      AND c.xmin::text::bigint=mod(pg_current_xact_id()::text::numeric,4294967296)::bigint) THEN
    RAISE EXCEPTION 'Creation source activation needs its sealed cut and the control in the same transaction' USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER creation_source_operations_activation AFTER INSERT ON members.creation_source_operations
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION members.guard_creation_source_activation();
--> statement-breakpoint
-- A linha de controle só fica em canonical apontando para uma ativação com o corte activated, e o
-- recibo da ativação é a transição mais recente do corte. Sair de canonical (para qualquer outro
-- estado) só com a desativação dessa ativação na mesma transação.
CREATE FUNCTION members.guard_creation_source_canonical_control() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_source_controls'::regclass THEN
    RAISE EXCEPTION 'Creation activation ledger relation is not registered' USING ERRCODE='23514';
  END IF;
  IF TG_OP='UPDATE' AND OLD.mode='canonical'
    AND (NEW.mode,NEW.version,NEW.operation_id) IS DISTINCT FROM (OLD.mode,OLD.version,OLD.operation_id)
    AND NOT EXISTS(SELECT 1 FROM members.creation_source_deactivations d
      WHERE d.activation_operation_id=OLD.operation_id
        AND d.xmin::text::bigint=mod(pg_current_xact_id()::text::numeric,4294967296)::bigint) THEN
    RAISE EXCEPTION 'Creation source leaves canonical only with its deactivation in the same transaction' USING ERRCODE='23514';
  END IF;
  IF NEW.mode<>'canonical' THEN RETURN NULL; END IF;
  IF NOT EXISTS(SELECT 1 FROM members.creation_source_operations s
      JOIN members.creation_source_cut_operations o ON o.id=s.id AND o.kind='activate'
      JOIN members.creation_source_cuts k ON k.id=o.cut_id AND k.state='activated'
        AND k.revision=o.result_revision
      WHERE s.id=NEW.operation_id AND s.mode='canonical' AND s.version=2
        AND k.freeze_operation_id::text=(s.record#>>'{before,operationId}')) THEN
    RAISE EXCEPTION 'Creation source control needs an activation with its cut activated' USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER creation_source_controls_canonical AFTER INSERT OR UPDATE ON members.creation_source_controls
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION members.guard_creation_source_canonical_control();
--> statement-breakpoint
-- Os pulados nascem na transação do próprio selo.
CREATE FUNCTION members.guard_creation_cut_skip_row() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_source_cut_skips'::regclass THEN
    RAISE EXCEPTION 'Creation activation ledger relation is not registered' USING ERRCODE='23514';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM members.creation_source_cut_operations o
    WHERE o.id=NEW.seal_operation_id AND o.kind='seal_manifest' AND o.cut_id=NEW.cut_id
      AND o.xmin::text::bigint=mod(pg_current_xact_id()::text::numeric,4294967296)::bigint) THEN
    RAISE EXCEPTION 'Creation cut skip needs its seal in the same transaction' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER creation_source_cut_skips_row BEFORE INSERT ON members.creation_source_cut_skips
  FOR EACH ROW EXECUTE FUNCTION members.guard_creation_cut_skip_row();
--> statement-breakpoint
-- A desativação só existe junto com a linha de controle de volta à pausa e o recibo do corte.
CREATE FUNCTION members.guard_creation_source_deactivation() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_source_deactivations'::regclass THEN
    RAISE EXCEPTION 'Creation activation ledger relation is not registered' USING ERRCODE='23514';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM members.creation_source_controls c WHERE c.id='creations'
      AND c.mode='frozen' AND c.version=1 AND c.operation_id=NEW.freeze_operation_id
      AND c.xmin::text::bigint=mod(pg_current_xact_id()::text::numeric,4294967296)::bigint)
    OR NOT EXISTS(SELECT 1 FROM members.creation_source_cut_operations o
      JOIN members.creation_source_cuts k ON k.id=o.cut_id AND k.state='manifest_sealed'
        AND k.revision=o.result_revision AND k.freeze_operation_id=NEW.freeze_operation_id
      WHERE o.cut_id=NEW.cut_id AND o.kind='deactivate'
        AND (o.record#>>'{command,activationOperationId}')=NEW.activation_operation_id::text
        AND o.xmin::text::bigint=mod(pg_current_xact_id()::text::numeric,4294967296)::bigint) THEN
    RAISE EXCEPTION 'Creation source deactivation needs the control back to the freeze and its cut receipt in the same transaction' USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER creation_source_deactivations_with_control AFTER INSERT ON members.creation_source_deactivations
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION members.guard_creation_source_deactivation();
--> statement-breakpoint
-- A renovação só na pausa do próprio freeze, na sequência, com o mesmo sujeito e criador do vínculo.
CREATE FUNCTION members.guard_creation_binding_renewal_row() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_subject_binding_renewals'::regclass THEN
    RAISE EXCEPTION 'Creation activation ledger relation is not registered' USING ERRCODE='23514';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM members.creation_source_controls c WHERE c.id='creations'
      AND c.mode='frozen' AND c.version=1 AND c.operation_id=NEW.freeze_operation_id)
    OR NOT EXISTS(SELECT 1 FROM members.creation_subject_bindings b
      WHERE (b.user_id,b.physical_audience,b.scope,b.tool,b.scope_ref)=(NEW.user_id,NEW.physical_audience,NEW.scope,NEW.tool,NEW.scope_ref)
        AND b.subject_kind=NEW.subject_kind AND b.creator_account_snapshot_id=NEW.creator_account_snapshot_id
        AND b.source='reviewed_history')
    OR NEW.renewal_seq<>1+coalesce((SELECT max(r.renewal_seq) FROM members.creation_subject_binding_renewals r
      WHERE (r.user_id,r.physical_audience,r.scope,r.tool,r.scope_ref)=(NEW.user_id,NEW.physical_audience,NEW.scope,NEW.tool,NEW.scope_ref)),0) THEN
    RAISE EXCEPTION 'Creation binding renewal diverges from its binding or freeze' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER creation_subject_binding_renewals_row BEFORE INSERT ON members.creation_subject_binding_renewals
  FOR EACH ROW EXECUTE FUNCTION members.guard_creation_binding_renewal_row();
