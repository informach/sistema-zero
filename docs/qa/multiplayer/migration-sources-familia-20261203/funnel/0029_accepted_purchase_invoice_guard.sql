CREATE FUNCTION funil.guard_accepted_purchase_invoice()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE accepted funil.accepted_purchase_contracts%ROWTYPE;
BEGIN
  IF TG_OP='UPDATE' AND OLD.purchase_contract_id IS NOT NULL THEN
    IF ROW(NEW.payment_id,NEW.lead_id,NEW.coupon_code,NEW.offer_ref,NEW.customer_name,NEW.customer_email,
        NEW.customer_phone,NEW.customer_document,NEW.access_period_months,NEW.offer_snapshot,NEW.created_at)
      IS DISTINCT FROM ROW(OLD.payment_id,OLD.lead_id,OLD.coupon_code,OLD.offer_ref,OLD.customer_name,OLD.customer_email,
        OLD.customer_phone,OLD.customer_document,OLD.access_period_months,OLD.offer_snapshot,OLD.created_at)
      OR (NEW.purchase_contract_id IS DISTINCT FROM OLD.purchase_contract_id AND
        NOT (NEW.purchase_contract_id IS NULL AND NOT EXISTS (
          SELECT 1 FROM funil.accepted_purchase_contracts WHERE id=OLD.purchase_contract_id))) THEN
      RAISE EXCEPTION 'Accepted invoice definition is immutable'
        USING ERRCODE='23514',CONSTRAINT='accepted_purchase_invoice_immutable';
    END IF;
  END IF;
  IF NEW.purchase_contract_id IS NULL THEN RETURN NEW; END IF;
  SELECT * INTO accepted FROM funil.accepted_purchase_contracts WHERE id=NEW.purchase_contract_id;
  IF NOT FOUND OR accepted.lead_id IS DISTINCT FROM NEW.lead_id
    OR (accepted.kind='subscription' AND accepted.subscription_id IS NULL)
    OR (accepted.kind<>'subscription' AND accepted.payment_id IS DISTINCT FROM NEW.payment_id::text)
    OR NEW.offer_snapshot IS DISTINCT FROM accepted.context->'offerSnapshot'
    OR NEW.offer_ref IS DISTINCT FROM accepted.context->>'offerRef'
    OR NEW.coupon_code IS DISTINCT FROM accepted.context->'offerSnapshot'->>'couponCode'
    OR NEW.customer_name IS DISTINCT FROM accepted.context->>'nome'
    OR NEW.customer_email IS DISTINCT FROM accepted.context->>'email'
    OR NEW.customer_phone IS DISTINCT FROM accepted.context->>'telefone'
    OR NEW.customer_document IS DISTINCT FROM accepted.context->>'document'
    OR NEW.access_period_months IS DISTINCT FROM (accepted.context->>'accessPeriodMonths')::integer THEN
    RAISE EXCEPTION 'Invoice does not match its accepted purchase'
      USING ERRCODE='23514',CONSTRAINT='accepted_purchase_invoice_contract';
  END IF;
  IF TG_OP='UPDATE' AND OLD.purchase_contract_id IS NULL AND (
      NEW.payment_id IS DISTINCT FROM OLD.payment_id OR NEW.lead_id IS DISTINCT FROM OLD.lead_id
      OR NEW.created_at IS DISTINCT FROM OLD.created_at
      OR (OLD.offer_snapshot IS NOT NULL AND NEW.offer_snapshot IS DISTINCT FROM OLD.offer_snapshot)
      OR (OLD.offer_ref IS NOT NULL AND NEW.offer_ref IS DISTINCT FROM OLD.offer_ref)
      OR (OLD.coupon_code IS NOT NULL AND NEW.coupon_code IS DISTINCT FROM OLD.coupon_code)
      OR (OLD.customer_name IS NOT NULL AND NEW.customer_name IS DISTINCT FROM OLD.customer_name)
      OR (OLD.customer_email IS NOT NULL AND NEW.customer_email IS DISTINCT FROM OLD.customer_email)
      OR (OLD.customer_phone IS NOT NULL AND NEW.customer_phone IS DISTINCT FROM OLD.customer_phone)
      OR (OLD.customer_document IS NOT NULL AND NEW.customer_document IS DISTINCT FROM OLD.customer_document)
      OR (OLD.access_period_months IS NOT NULL AND NEW.access_period_months IS DISTINCT FROM OLD.access_period_months)) THEN
    RAISE EXCEPTION 'Existing invoice evidence cannot be rewritten'
      USING ERRCODE='23514',CONSTRAINT='accepted_purchase_invoice_legacy';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER accepted_purchase_invoice_guard
BEFORE INSERT OR UPDATE ON funil.lead_payments
FOR EACH ROW EXECUTE FUNCTION funil.guard_accepted_purchase_invoice();
