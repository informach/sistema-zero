-- Manifesto somente. Importação, bytes e ativação continuam fechados até protocolo próprio.
-- Nenhum GUC/flag de manutenção ou exceção genérica de purga libera estes recibos.
CREATE FUNCTION members.guard_creation_cut_immutable_statement() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID NOT IN ('members.creation_source_cuts'::regclass,
    'members.creation_source_cut_items'::regclass,'members.creation_source_cut_operations'::regclass) THEN
    RAISE EXCEPTION 'Creation cut relation is not registered' USING ERRCODE='23514';
  END IF;
  RAISE EXCEPTION 'Creation cut receipt is immutable' USING ERRCODE='23514';
END $$;
--> statement-breakpoint
CREATE TRIGGER creation_cut_operations_insert_only
  BEFORE UPDATE OR DELETE OR TRUNCATE ON members.creation_source_cut_operations
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_cut_immutable_statement();
--> statement-breakpoint
CREATE TRIGGER creation_cut_items_no_delete
  BEFORE DELETE OR TRUNCATE ON members.creation_source_cut_items
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_cut_immutable_statement();
--> statement-breakpoint
CREATE TRIGGER creation_cut_headers_no_delete
  BEFORE DELETE OR TRUNCATE ON members.creation_source_cuts
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_cut_immutable_statement();
--> statement-breakpoint
-- A trava da fonte precede qualquer row lock, inclusive para SQL direto.
CREATE FUNCTION members.guard_creation_cut_frozen_statement() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID NOT IN ('members.creation_source_cuts'::regclass,
    'members.creation_source_cut_items'::regclass,'members.creation_source_cut_operations'::regclass) THEN
    RAISE EXCEPTION 'Creation cut relation is not registered' USING ERRCODE='23514';
  END IF;
  PERFORM pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0));
  IF NOT EXISTS(SELECT 1 FROM members.creation_source_controls c
    JOIN members.creation_source_operations o ON (o.id,o.mode,o.version)=(c.operation_id,c.mode,c.version)
    WHERE c.id='creations' AND c.mode='frozen' AND c.version=1) THEN
    RAISE EXCEPTION 'Creation cut requires the accepted frozen source' USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE TRIGGER creation_cut_headers_frozen BEFORE INSERT OR UPDATE ON members.creation_source_cuts
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_cut_frozen_statement();
--> statement-breakpoint
CREATE TRIGGER creation_cut_items_frozen BEFORE INSERT OR UPDATE ON members.creation_source_cut_items
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_cut_frozen_statement();
--> statement-breakpoint
CREATE TRIGGER creation_cut_operations_frozen BEFORE INSERT ON members.creation_source_cut_operations
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_cut_frozen_statement();
--> statement-breakpoint
CREATE FUNCTION members.guard_creation_cut_header_row() RETURNS trigger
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
       OR OLD.state NOT IN ('capturing','captured','manifest_sealed')
       OR NOT ((OLD.state='capturing' AND NEW.state IN ('capturing','captured','aborted'))
         OR (OLD.state='captured' AND NEW.state IN ('captured','manifest_sealed','aborted'))
         OR (OLD.state='manifest_sealed' AND NEW.state='aborted')) THEN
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
CREATE TRIGGER creation_cut_header_row BEFORE INSERT OR UPDATE ON members.creation_source_cuts
  FOR EACH ROW EXECUTE FUNCTION members.guard_creation_cut_header_row();
--> statement-breakpoint
CREATE FUNCTION members.guard_creation_cut_item_row() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_source_cut_items'::regclass THEN
    RAISE EXCEPTION 'Creation cut relation is not registered' USING ERRCODE='23514';
  END IF;
  IF TG_OP='UPDATE' THEN
    IF (to_jsonb(NEW)-'is_current') IS DISTINCT FROM (to_jsonb(OLD)-'is_current')
      OR (NOT OLD.is_current AND NEW.is_current) THEN
      RAISE EXCEPTION 'Creation cut snapshot is append only' USING ERRCODE='23514';
    END IF;
  ELSIF NOT NEW.is_current OR (NEW.item_revision>0 AND NOT EXISTS(
      SELECT 1 FROM members.creation_source_cut_items p WHERE p.cut_id=NEW.cut_id AND p.key_hash=NEW.key_hash
      AND p.item_hash=NEW.previous_item_hash AND p.item_revision=NEW.item_revision-1 AND NOT p.is_current)) THEN
    RAISE EXCEPTION 'Creation cut snapshot predecessor is not accepted' USING ERRCODE='23514';
  END IF;
  IF (NEW.snapshot->>'revision') IS DISTINCT FROM NEW.item_revision::text
    OR (NEW.snapshot->>'previousItemHash') IS DISTINCT FROM NEW.previous_item_hash
    OR (NEW.snapshot->>'keyHash') IS DISTINCT FROM NEW.key_hash
    OR (NEW.snapshot->>'sourceHash') IS DISTINCT FROM NEW.source_hash
    OR (NEW.snapshot->>'summaryHash') IS DISTINCT FROM NEW.summary_hash
    OR (NEW.snapshot#>>'{key,userId}') IS DISTINCT FROM NEW.user_id::text
    OR (NEW.snapshot#>>'{key,physicalAudience}') IS DISTINCT FROM NEW.physical_audience
    OR (NEW.snapshot#>>'{key,scope}') IS DISTINCT FROM NEW.scope
    OR (NEW.snapshot#>>'{key,tool}') IS DISTINCT FROM NEW.tool::text
    OR (NEW.snapshot#>>'{key,scopeRef}') IS DISTINCT FROM NEW.scope_ref
    OR (NEW.snapshot#>>'{classification,state}') IS DISTINCT FROM NEW.classification
    OR (NEW.snapshot#>>'{classification,decisionId}') IS DISTINCT FROM NEW.decision_id::text THEN
    RAISE EXCEPTION 'Creation cut snapshot fields diverge' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER creation_cut_item_row BEFORE INSERT OR UPDATE ON members.creation_source_cut_items
  FOR EACH ROW EXECUTE FUNCTION members.guard_creation_cut_item_row();
--> statement-breakpoint
CREATE FUNCTION members.guard_creation_cut_operation_row() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID<>'members.creation_source_cut_operations'::regclass OR
    NEW.kind NOT IN ('begin','capture','reconcile','seal_manifest','abort') THEN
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
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER creation_cut_operation_row BEFORE INSERT ON members.creation_source_cut_operations
  FOR EACH ROW EXECUTE FUNCTION members.guard_creation_cut_operation_row();
--> statement-breakpoint
-- xmin liga o recibo ao writer desta TX, não a uma operação histórica com JSON recalculado.
CREATE FUNCTION members.check_creation_cut_receipt(p_cut uuid,p_revision integer,p_before jsonb,p_after jsonb,p_hash text)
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
        OR (accepted.kind='abort' AND p_after->>'state'='aborted')) THEN
      RAISE EXCEPTION 'Creation cut receipt transition diverges' USING ERRCODE='23514';
    END IF;
  END IF;
END $$;
--> statement-breakpoint
CREATE FUNCTION members.guard_creation_cut_header_receipt() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
DECLARE before_view jsonb;
BEGIN
  IF TG_RELID<>'members.creation_source_cuts'::regclass THEN
    RAISE EXCEPTION 'Creation cut relation is not registered' USING ERRCODE='23514';
  END IF;
  IF TG_OP='UPDATE' THEN before_view:=OLD.view; END IF;
  PERFORM members.check_creation_cut_receipt(NEW.id,NEW.revision,before_view,NEW.view,NEW.view_hash);
  IF TG_OP='INSERT' AND NOT EXISTS(SELECT 1 FROM members.creation_source_cut_operations o
    WHERE o.id=NEW.id AND o.actor_id=NEW.created_by AND o.created_at=NEW.created_at
      AND o.record#>'{command,freeze}'=NEW.view->'freeze') THEN
    RAISE EXCEPTION 'Creation cut genesis identity diverges' USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER creation_cut_header_receipt AFTER INSERT OR UPDATE ON members.creation_source_cuts
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION members.guard_creation_cut_header_receipt();
--> statement-breakpoint
CREATE FUNCTION members.guard_creation_cut_operation_receipt() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
DECLARE head members.creation_source_cuts%ROWTYPE;
BEGIN
  IF TG_RELID<>'members.creation_source_cut_operations'::regclass THEN
    RAISE EXCEPTION 'Creation cut relation is not registered' USING ERRCODE='23514';
  END IF;
  SELECT h.* INTO head FROM members.creation_source_cuts h WHERE h.id=NEW.cut_id
    AND h.xmin::text::bigint=mod(pg_current_xact_id()::text::numeric,4294967296)::bigint;
  IF NOT FOUND OR head.revision<>NEW.result_revision OR head.view_hash<>NEW.result_view_hash
    OR head.view IS DISTINCT FROM NEW.record#>'{result,view}' THEN
    RAISE EXCEPTION 'Creation cut receipt needs its header in the same transaction' USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER creation_cut_operation_receipt AFTER INSERT ON members.creation_source_cut_operations
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION members.guard_creation_cut_operation_receipt();
--> statement-breakpoint
CREATE FUNCTION members.guard_creation_cut_item_receipt() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
DECLARE latest members.creation_source_cut_items%ROWTYPE; total bigint; currents bigint; highest integer;
BEGIN
  IF TG_RELID<>'members.creation_source_cut_items'::regclass THEN
    RAISE EXCEPTION 'Creation cut relation is not registered' USING ERRCODE='23514';
  END IF;
  SELECT count(*),count(*) FILTER(WHERE i.is_current),max(i.item_revision) INTO total,currents,highest
    FROM members.creation_source_cut_items i WHERE i.cut_id=NEW.cut_id AND i.key_hash=NEW.key_hash;
  SELECT i.* INTO latest FROM members.creation_source_cut_items i
    WHERE i.cut_id=NEW.cut_id AND i.key_hash=NEW.key_hash AND i.is_current;
  IF currents<>1 OR total<>highest+1 OR latest.item_revision<>highest OR NOT EXISTS(
    SELECT 1 FROM members.creation_source_cut_operations o JOIN members.creation_source_cuts h ON h.id=o.cut_id AND h.revision=o.result_revision
    WHERE o.cut_id=NEW.cut_id AND o.kind IN ('capture','reconcile')
      AND o.xmin::text::bigint=mod(pg_current_xact_id()::text::numeric,4294967296)::bigint
      AND o.record#>'{result,items}' @> jsonb_build_array(latest.snapshot)
      AND ((o.kind='capture' AND latest.item_revision=0 AND latest.plan_id=o.id)
        OR (o.kind='reconcile' AND latest.item_revision>0 AND o.record#>'{command,items}' @>
          jsonb_build_array(jsonb_build_object('key',latest.snapshot->'key','expectedItemHash',latest.previous_item_hash))))) THEN
    RAISE EXCEPTION 'Creation cut snapshot needs its successor and accepted receipt' USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER creation_cut_item_receipt AFTER INSERT OR UPDATE ON members.creation_source_cut_items
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION members.guard_creation_cut_item_receipt();
