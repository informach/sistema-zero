-- Readers retain exact historical hashes when the initial role is unknown.
-- A current head must agree with the explicit owned role, even under capacity review.
CREATE FUNCTION payments.check_financial_initial_payment_head(kind text, source_id uuid)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE facts jsonb; initial_id uuid; owned boolean;
BEGIN
  SELECT s.body->'facts' INTO facts
    FROM payments.entitlement_source_heads h
    JOIN payments.entitlement_source_snapshots s
      ON s.source_kind=h.source_kind AND s.source_id=h.source_id AND s.source_version=h.source_version
    WHERE h.source_kind=kind AND h.source_id=check_financial_initial_payment_head.source_id;
  IF kind='subscription' THEN
    SELECT initial_payment_id INTO initial_id FROM payments.subscriptions
      WHERE id=check_financial_initial_payment_head.source_id;
  END IF;
  IF initial_id IS NULL THEN
    IF coalesce(facts ? 'initialPaymentId',false) THEN
      RAISE EXCEPTION 'Financial head cannot invent an initial payment role'
        USING ERRCODE='23514', CONSTRAINT='financial_initial_payment_head';
    END IF;
    RETURN;
  END IF;
  SELECT payments.initial_payment_owned(s,p) INTO owned
    FROM payments.subscriptions s JOIN payments.payments p ON p.id=s.initial_payment_id
    WHERE s.id=check_financial_initial_payment_head.source_id;
  IF owned IS NOT TRUE OR facts->'initialPaymentId' IS DISTINCT FROM to_jsonb(initial_id::text) THEN
    RAISE EXCEPTION 'Financial head must retain its proven initial payment role'
      USING ERRCODE='23514', CONSTRAINT='financial_initial_payment_head';
  END IF;
END;
$$;
--> statement-breakpoint
CREATE FUNCTION payments.require_financial_initial_payment_head() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME='subscriptions' THEN
    PERFORM payments.check_financial_initial_payment_head('subscription',NEW.id);
  ELSE
    PERFORM payments.check_financial_initial_payment_head(NEW.source_kind,NEW.source_id);
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER financial_initial_subscription_head_guard
AFTER INSERT OR UPDATE ON payments.subscriptions DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW WHEN (NEW.initial_payment_id IS NOT NULL)
EXECUTE FUNCTION payments.require_financial_initial_payment_head();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER financial_initial_snapshot_head_guard
AFTER INSERT ON payments.entitlement_source_snapshots DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION payments.require_financial_initial_payment_head();
