CREATE FUNCTION funil.guard_accepted_purchase_contract()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    IF NEW.payment_id IS NOT NULL OR NEW.subscription_id IS NOT NULL THEN
      RAISE EXCEPTION 'Accepted purchase must be reserved before its financial source'
        USING ERRCODE='23514',CONSTRAINT='accepted_purchase_reserve_first';
    END IF;
  ELSE
    IF ROW(NEW.id,NEW.idempotency_key,NEW.lead_id,NEW.kind,NEW.request_hash,NEW.context_hash,NEW.context,NEW.captured_at)
      IS DISTINCT FROM ROW(OLD.id,OLD.idempotency_key,OLD.lead_id,OLD.kind,OLD.request_hash,OLD.context_hash,OLD.context,OLD.captured_at) THEN
      RAISE EXCEPTION 'Accepted purchase definition is immutable'
        USING ERRCODE='23514',CONSTRAINT='accepted_purchase_immutable';
    END IF;
    IF (OLD.payment_id IS NOT NULL AND NEW.payment_id IS DISTINCT FROM OLD.payment_id)
      OR (OLD.subscription_id IS NOT NULL AND NEW.subscription_id IS DISTINCT FROM OLD.subscription_id) THEN
      RAISE EXCEPTION 'Accepted financial source is immutable'
        USING ERRCODE='23514',CONSTRAINT='accepted_purchase_source_immutable';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER accepted_purchase_contract_guard
BEFORE INSERT OR UPDATE ON funil.accepted_purchase_contracts
FOR EACH ROW EXECUTE FUNCTION funil.guard_accepted_purchase_contract();
