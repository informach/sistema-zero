-- Additive nullable role, no chronological/counter/history backfill.
-- Creation provenance is supplied only by the existing native creation paths.
-- This guard proves local ownership, not settlement or a paid service period.
CREATE FUNCTION payments.initial_payment_owned(
  parent payments.subscriptions,
  child payments.payments
) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT parent.initial_payment_id = child.id
    AND (parent.provider_creation->>'state' = 'CONFIRMED'
      OR parent.first_charge_pricing->>'providerChargeId' = parent.initial_provider_payment_id)
    AND parent.provider_subscription_id IS NOT NULL
    AND child.subscription_id = parent.id
    AND child.consumer_id = parent.consumer_id
    AND child.provider = parent.provider
    AND child.provider_payment_id IS NOT NULL
    AND child.provider_payment_id = parent.initial_provider_payment_id
    AND length(child.provider_payment_id) BETWEEN 1 AND 200
    AND child.method = 'CREDIT_CARD'
    AND child.currency = parent.currency
    AND (parent.first_charge_pricing->>'providerChargeId' IS NULL
      OR parent.first_charge_pricing->>'providerChargeId' = child.provider_payment_id)
    AND child.amount_in_cents = CASE
      WHEN parent.first_charge_pricing->>'providerChargeId' = child.provider_payment_id
        THEN (parent.first_charge_pricing->>'amountInCents')::bigint
      ELSE parent.amount_in_cents END
    AND payments.financial_contract_metadata(child.metadata)
      = payments.financial_contract_metadata(parent.metadata);
$$;
--> statement-breakpoint
CREATE FUNCTION payments.guard_subscription_initial_payment() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE child payments.payments;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.initial_provider_payment_id IS NOT NULL
    AND NEW.initial_provider_payment_id IS DISTINCT FROM OLD.initial_provider_payment_id THEN
    RAISE EXCEPTION 'Cannot replace the native initial payment role'
      USING ERRCODE='23514', CONSTRAINT='subscription_initial_payment_immutable';
  END IF;
  IF NEW.initial_provider_payment_id IS NOT NULL AND (
    length(NEW.initial_provider_payment_id) NOT BETWEEN 1 AND 200
    OR (NEW.provider_creation->>'state' IS DISTINCT FROM 'CONFIRMED'
      AND NEW.first_charge_pricing->>'providerChargeId' IS DISTINCT FROM NEW.initial_provider_payment_id)
    OR (NEW.first_charge_pricing->>'providerChargeId' IS NOT NULL
      AND NEW.first_charge_pricing->>'providerChargeId' IS DISTINCT FROM NEW.initial_provider_payment_id)
    OR NEW.provider_subscription_id IS NULL
  ) THEN
    RAISE EXCEPTION 'Initial native identity requires confirmed creation'
      USING ERRCODE='23514', CONSTRAINT='subscription_initial_payment_owner';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.initial_payment_id IS NOT NULL
    AND NEW.initial_payment_id IS DISTINCT FROM OLD.initial_payment_id THEN
    RAISE EXCEPTION 'Cannot replace the initial payment role'
      USING ERRCODE='23514', CONSTRAINT='subscription_initial_payment_immutable';
  END IF;
  IF NEW.initial_payment_id IS NULL THEN RETURN NEW; END IF;
  -- SHARE conflicts with changes to non-key owner/amount/native fields too.
  -- A concurrent child edit commits first and is rechecked, or waits for this
  -- role to commit and is rejected by the deferred child guard below.
  SELECT * INTO child FROM payments.payments
    WHERE id=NEW.initial_payment_id FOR SHARE;
  IF child.id IS NULL OR payments.initial_payment_owned(NEW, child) IS NOT TRUE THEN
    RAISE EXCEPTION 'Initial payment belongs to another source'
      USING ERRCODE='23514', CONSTRAINT='subscription_initial_payment_owner';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER subscription_initial_payment_guard
BEFORE INSERT OR UPDATE ON payments.subscriptions
FOR EACH ROW EXECUTE FUNCTION payments.guard_subscription_initial_payment();
--> statement-breakpoint
CREATE FUNCTION payments.guard_initial_payment_child() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE parent payments.subscriptions; child payments.payments;
BEGIN
  SELECT * INTO parent FROM payments.subscriptions WHERE initial_payment_id=OLD.id;
  IF parent.id IS NULL THEN RETURN NULL; END IF;
  IF TG_OP = 'DELETE' OR ROW(
      NEW.id, NEW.subscription_id, NEW.consumer_id, NEW.provider,
      NEW.provider_payment_id, NEW.method, NEW.currency, NEW.amount_in_cents,
      payments.financial_contract_metadata(NEW.metadata)
    ) IS DISTINCT FROM ROW(
      OLD.id, OLD.subscription_id, OLD.consumer_id, OLD.provider,
      OLD.provider_payment_id, OLD.method, OLD.currency, OLD.amount_in_cents,
      payments.financial_contract_metadata(OLD.metadata)
    ) THEN
    RAISE EXCEPTION 'Cannot replace the native identity of the initial payment'
      USING ERRCODE='23514', CONSTRAINT='subscription_initial_payment_owner';
  END IF;
  SELECT * INTO child FROM payments.payments WHERE id=OLD.id;
  IF child.id IS NULL OR payments.initial_payment_owned(parent, child) IS NOT TRUE THEN
    RAISE EXCEPTION 'Cannot change the owner of the initial payment'
      USING ERRCODE='23514', CONSTRAINT='subscription_initial_payment_owner';
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER initial_payment_child_guard
AFTER UPDATE OR DELETE ON payments.payments
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION payments.guard_initial_payment_child();
