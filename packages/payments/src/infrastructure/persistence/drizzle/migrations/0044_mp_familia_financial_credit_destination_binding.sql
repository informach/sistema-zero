-- Retain the native destination of a credit allocation. No historical money or metadata is rewritten.
-- Reader-first rollout: deploy consumers of optional capture.financing before this producer.
CREATE FUNCTION payments.guard_credit_destination_binding() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF (OLD.metadata ? 'planChangeCreditSource' OR OLD.metadata ? 'planChangeId')
    AND ROW(NEW.metadata->'planChangeCreditSource',NEW.metadata->'planChangeId',
      NEW.metadata->'accountUserId',NEW.metadata->'leadId',NEW.idempotency_key,
      NEW.first_charge_pricing->'amountInCents',NEW.amount_in_cents) IS DISTINCT FROM
      ROW(OLD.metadata->'planChangeCreditSource',OLD.metadata->'planChangeId',
        OLD.metadata->'accountUserId',OLD.metadata->'leadId',OLD.idempotency_key,
        OLD.first_charge_pricing->'amountInCents',OLD.amount_in_cents) THEN
    RAISE EXCEPTION 'Cannot replace the original credit destination binding'
      USING ERRCODE='23514',CONSTRAINT='credit_destination_binding';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER credit_destination_binding_guard BEFORE UPDATE ON payments.subscriptions
FOR EACH ROW EXECUTE FUNCTION payments.guard_credit_destination_binding();

--> statement-breakpoint
CREATE OR REPLACE FUNCTION payments.financial_source_capacity(kind text, source_id uuid) RETURNS text
LANGUAGE plpgsql STABLE AS $$
DECLARE capture_count bigint; input_bytes numeric; limited boolean;
  credit_role_unknown boolean := false; parent_amount bigint;
BEGIN
  IF kind NOT IN ('payment','subscription') OR kind IS NULL THEN
    RAISE EXCEPTION 'Invalid financial source kind' USING ERRCODE='23514';
  END IF;
  IF EXISTS (SELECT 1 FROM payments.payments p
    WHERE ((kind='payment' AND p.id=source_id) OR (kind='subscription' AND p.subscription_id=source_id))
      AND p.metadata ? 'providerFinancialReviewLimit'
      AND NOT payments.provider_financial_review_limit_valid(p.metadata->'providerFinancialReviewLimit',to_jsonb(p))) THEN
    RAISE EXCEPTION 'Invalid owned financial capacity marker' USING ERRCODE='23514',CONSTRAINT='provider_capacity_shape';
  END IF;
  SELECT EXISTS(SELECT 1 FROM payments.payments p
    WHERE ((kind='payment' AND p.id=source_id) OR (kind='subscription' AND p.subscription_id=source_id))
      AND p.metadata ? 'providerFinancialReviewLimit') INTO limited;
  IF limited THEN RETURN 'PROVIDER_REVIEW_HISTORY_LIMIT'; END IF;
  SELECT count(*) INTO capture_count FROM (SELECT 1 FROM payments.payments p
    WHERE ((kind='payment' AND p.id=source_id) OR (kind='subscription' AND p.subscription_id=source_id))
      AND p.status IN ('PAID','REFUNDED') LIMIT 4097) bounded;
  IF capture_count>4096 THEN RETURN 'CAPTURE_LIMIT'; END IF;
  IF kind='subscription' THEN
    SELECT initial_payment_id IS NULL AND (metadata ? 'planChangeCreditSource' OR metadata ? 'planChangeId'),
      amount_in_cents INTO credit_role_unknown,parent_amount FROM payments.subscriptions WHERE id=source_id;
  END IF;
  -- Include each bounded unqualified financing marker before transporting capture bodies.
  SELECT coalesce(sum(octet_length(jsonb_build_object(
      'paymentId',p.id::text,'providerPaymentId',p.provider_payment_id,'state',p.status::text,
      'amountInCents',p.amount_in_cents::text,'currency',p.currency,
      'paidAt',p.paid_at::text,'refundedAt',null,'billingPeriod',p.cycle_access,'ledgerConfirmed',false,
      'metadata',payments.financial_projection_metadata(p.metadata))::text)
      +CASE WHEN credit_role_unknown AND p.amount_in_cents<>parent_amount THEN 64 ELSE 0 END)
      ,0) INTO input_bytes FROM payments.payments p
    WHERE ((kind='payment' AND p.id=source_id) OR (kind='subscription' AND p.subscription_id=source_id))
      AND p.status IN ('PAID','REFUNDED');
  -- Reserve bounded source/snapshot headers in the existing 2 MiB budget.
  IF input_bytes+8192>2097152 THEN RETURN 'SOURCE_BYTES_LIMIT'; END IF;
  RETURN NULL;
END $$;
