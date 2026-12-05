-- Source ownership and accepted financial evidence survive empty rights and account deletion.
CREATE FUNCTION members.guard_financial_entitlement_source_head()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Financial source ownership cannot be deleted'
      USING ERRCODE='23514', CONSTRAINT='financial_source_head_immutable';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF ROW(NEW.source_kind,NEW.source_id,NEW.account_id,NEW.consumer_id,NEW.contract_hash,NEW.created_at)
        IS DISTINCT FROM ROW(OLD.source_kind,OLD.source_id,OLD.account_id,OLD.consumer_id,OLD.contract_hash,OLD.created_at)
      OR NEW.snapshot->'facts'->'purchaseContract' IS DISTINCT FROM OLD.snapshot->'facts'->'purchaseContract'
      OR NEW.source_version < OLD.source_version
      OR (OLD.deletion_fenced_at IS NOT NULL AND NEW.deletion_fenced_at IS DISTINCT FROM OLD.deletion_fenced_at)
      OR (NEW.source_version = OLD.source_version AND (
        ROW(NEW.event_id,NEW.snapshot_hash,NEW.input_hash,NEW.snapshot)
          IS DISTINCT FROM ROW(OLD.event_id,OLD.snapshot_hash,OLD.input_hash,OLD.snapshot)
        OR NEW.source_observed_at < OLD.source_observed_at)) THEN
      RAISE EXCEPTION 'Financial source ownership or accepted version cannot be rewritten'
        USING ERRCODE='23514', CONSTRAINT='financial_source_head_immutable';
    END IF;
  END IF;
  IF NOT ((NEW.snapshot->'sourceVersion'=to_jsonb(NEW.source_version)
      AND NEW.snapshot->'facts'->'source'->>'kind'=NEW.source_kind
      AND NEW.snapshot->'facts'->'source'->>'id'=NEW.source_id::text
      AND NEW.snapshot->'facts'->>'consumerId'=NEW.consumer_id) IS TRUE) THEN
    RAISE EXCEPTION 'Financial snapshot does not match its head'
      USING ERRCODE='23514', CONSTRAINT='financial_source_head_snapshot';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER financial_entitlement_source_head_guard
BEFORE INSERT OR UPDATE OR DELETE ON members.financial_entitlement_source_heads
FOR EACH ROW EXECUTE FUNCTION members.guard_financial_entitlement_source_head();
--> statement-breakpoint
CREATE FUNCTION members.guard_financial_source_receipt()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
  IF OLD.source='payments.entitlement-source'
      OR (TG_OP='UPDATE' AND NEW.source='payments.entitlement-source') THEN
    IF TG_OP='DELETE' THEN
      RAISE EXCEPTION 'Financial receipts cannot be deleted'
        USING ERRCODE='23514', CONSTRAINT='financial_source_receipt_immutable';
    END IF;
    IF ROW(NEW.event_id,NEW.source,NEW.aggregate_id,NEW.source_version,NEW.payload_hash,NEW.received_at)
        IS DISTINCT FROM ROW(OLD.event_id,OLD.source,OLD.aggregate_id,OLD.source_version,OLD.payload_hash,OLD.received_at)
      OR (OLD.processed_at IS NOT NULL AND ROW(NEW.processed_at,NEW.outcome)
        IS DISTINCT FROM ROW(OLD.processed_at,OLD.outcome)) THEN
      RAISE EXCEPTION 'Accepted financial receipts cannot be rewritten'
        USING ERRCODE='23514', CONSTRAINT='financial_source_receipt_immutable';
    END IF;
  END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER financial_source_receipt_guard
BEFORE UPDATE OR DELETE ON members.hosting_inbox
FOR EACH ROW EXECUTE FUNCTION members.guard_financial_source_receipt();
--> statement-breakpoint
CREATE FUNCTION members.require_financial_source_receipt()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $$
DECLARE current_head members.financial_entitlement_source_heads%ROWTYPE;
BEGIN
  -- Re-read the final head: a transaction may advance the same source more than once.
  SELECT * INTO current_head FROM members.financial_entitlement_source_heads
    WHERE source_kind=NEW.source_kind AND source_id=NEW.source_id;
  IF NOT FOUND OR NOT EXISTS (
    SELECT 1 FROM members.hosting_inbox AS receipt
    WHERE receipt.event_id=current_head.event_id AND receipt.source='payments.entitlement-source'
      AND receipt.aggregate_id=current_head.source_kind || ':' || current_head.source_id::text
      AND receipt.source_version=current_head.source_version AND receipt.payload_hash=current_head.input_hash
      AND receipt.processed_at IS NOT NULL
      AND (receipt.outcome='applied' OR (current_head.deletion_fenced_at IS NOT NULL AND receipt.outcome='obsolete'))
  ) THEN
    RAISE EXCEPTION 'Financial head must commit with its completed receipt'
      USING ERRCODE='23514', CONSTRAINT='financial_source_receipt_missing';
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER financial_source_completed_receipt
AFTER INSERT OR UPDATE ON members.financial_entitlement_source_heads
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION members.require_financial_source_receipt();
