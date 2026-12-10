-- New tables only. No historical money rewrite or inference from existing buyers.
CREATE FUNCTION payments.guard_entitlement_source_snapshot() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE previous_version bigint;
BEGIN
  IF TG_OP <> 'INSERT' THEN
    RAISE EXCEPTION 'Financial source snapshots are immutable' USING ERRCODE = '23514';
  END IF;
  SELECT source_version INTO previous_version FROM payments.entitlement_source_heads
    WHERE source_kind = NEW.source_kind AND source_id = NEW.source_id;
  IF NEW.source_version <> coalesce(previous_version, 0) + 1 OR
     (length(NEW.consumer_id) BETWEEN 1 AND 1024 AND
      NEW.body->'sourceVersion' = to_jsonb(NEW.source_version) AND
      NEW.body->'facts'->'source' = jsonb_build_object('kind', NEW.source_kind, 'id', NEW.source_id::text) AND
      NEW.body->'facts'->>'consumerId' = NEW.consumer_id AND
      (NEW.body->>'capturedAt')::timestamptz = NEW.captured_at) IS NOT TRUE THEN
    RAISE EXCEPTION 'Financial snapshot identity or sequence mismatch' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER entitlement_source_snapshot_guard
BEFORE INSERT OR UPDATE OR DELETE ON payments.entitlement_source_snapshots
FOR EACH ROW EXECUTE FUNCTION payments.guard_entitlement_source_snapshot();
--> statement-breakpoint
CREATE FUNCTION payments.guard_entitlement_source_head() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Financial source heads cannot be forgotten' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF NEW.source_kind <> OLD.source_kind OR NEW.source_id <> OLD.source_id OR
       NEW.consumer_id <> OLD.consumer_id OR NEW.source_version <> OLD.source_version + 1 OR
       NEW.updated_at < OLD.updated_at THEN
      RAISE EXCEPTION 'Financial source head cannot regress or change ownership' USING ERRCODE = '23514';
    END IF;
  ELSIF NEW.source_version <> 1 THEN
    RAISE EXCEPTION 'Financial source head must start at one' USING ERRCODE = '23514';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM payments.entitlement_source_snapshots s
    WHERE s.source_kind = NEW.source_kind AND s.source_id = NEW.source_id AND s.source_version = NEW.source_version
      AND s.consumer_id = NEW.consumer_id AND s.content_hash = NEW.content_hash
      AND s.snapshot_hash = NEW.snapshot_hash AND s.captured_at = NEW.updated_at) THEN
    RAISE EXCEPTION 'Financial head does not match its full snapshot' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER entitlement_source_head_guard
BEFORE INSERT OR UPDATE OR DELETE ON payments.entitlement_source_heads
FOR EACH ROW EXECUTE FUNCTION payments.guard_entitlement_source_head();
--> statement-breakpoint
-- Deferred until COMMIT: a snapshot cannot be committed without its head and
-- exact small outbox pointer, regardless of the insert order inside the writer.
CREATE FUNCTION payments.check_entitlement_source_publication() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM payments.entitlement_source_heads h
    WHERE h.source_kind = NEW.source_kind AND h.source_id = NEW.source_id
      AND h.consumer_id = NEW.consumer_id AND h.source_version >= NEW.source_version) OR
     NOT EXISTS (SELECT 1 FROM payments.outbox o WHERE o.id = NEW.event_id
       AND o.aggregate_id = NEW.source_id::text AND o.event_name = 'entitlement_source.changed'
       AND o.payload = jsonb_build_object('version', 1, 'eventId', NEW.event_id::text,
         'source', jsonb_build_object('kind', NEW.source_kind, 'id', NEW.source_id::text),
         'consumerId', NEW.consumer_id, 'sourceVersion', NEW.source_version, 'snapshotHash', NEW.snapshot_hash)) THEN
    RAISE EXCEPTION 'Financial snapshot requires its head and outbox pointer in the same commit' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER entitlement_source_publication_guard
AFTER INSERT ON payments.entitlement_source_snapshots DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION payments.check_entitlement_source_publication();
