-- New guards only. No reconstruction, erasure or modification of historical metadata/snapshots.
CREATE FUNCTION payments.provider_review_instant_valid(stamp text) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  IF stamp IS NULL OR stamp !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z$'
     OR left(stamp,4) < '0100' THEN RETURN false; END IF;
  RETURN to_char(stamp::timestamptz AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') = stamp;
EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN RETURN false;
END $$;
--> statement-breakpoint
CREATE FUNCTION payments.provider_financial_review_valid(value jsonb, owner_row jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  item jsonb; resolution jsonb; reason text; stamp text; previous_stamp text := '';
  seen_ids text[] := ARRAY[]::text[]; previous_closure jsonb := '{}'::jsonb;
BEGIN
  IF jsonb_typeof(value) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
  IF (value-'occurrences') IS DISTINCT FROM jsonb_build_object(
      'version',1,'origin','AUTHENTICATED_PROVIDER_DETAIL','paymentId',owner_row->>'id',
      'consumerId',owner_row->>'consumer_id','provider','EFI','method',owner_row->>'method',
      'providerPaymentId',owner_row->>'provider_payment_id','txid',owner_row->'txid',
      'amountInCents',owner_row->>'amount_in_cents','currency','BRL')
     OR owner_row->>'provider' IS DISTINCT FROM 'EFI'
     OR owner_row->>'currency' IS DISTINCT FROM 'BRL'
     OR length(value->>'consumerId') NOT BETWEEN 1 AND 1024
     OR jsonb_typeof(value->'providerPaymentId') IS DISTINCT FROM 'string'
     OR (value->>'amountInCents') !~ '^[1-9][0-9]{0,19}$'
     OR jsonb_typeof(value->'occurrences') IS DISTINCT FROM 'array' THEN RETURN false; END IF;
  IF jsonb_array_length(value->'occurrences') NOT BETWEEN 1 AND 64 THEN RETURN false; END IF;
  IF value->>'method' = 'PIX' THEN
    IF jsonb_typeof(value->'txid') IS DISTINCT FROM 'string'
       OR value->>'txid' !~ '^[a-zA-Z0-9]{26,35}$'
       OR value->'txid' IS DISTINCT FROM value->'providerPaymentId' THEN RETURN false; END IF;
  ELSIF value->>'method' IN ('BOLETO','CREDIT_CARD') THEN
    IF value->'txid' IS DISTINCT FROM 'null'::jsonb
       OR value->>'providerPaymentId' !~ '^[1-9][0-9]{0,63}$' THEN RETURN false; END IF;
  ELSE RETURN false;
  END IF;
  FOR item IN SELECT jsonb_array_elements(value->'occurrences') LOOP
    IF jsonb_typeof(item) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
    IF NOT (item ?& ARRAY['id','reason','observedAt','resolution'])
       OR item-ARRAY['id','reason','observedAt','resolution'] <> '{}'::jsonb
       OR jsonb_typeof(item->'id') IS DISTINCT FROM 'string'
       OR item->>'id' !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       OR jsonb_typeof(item->'reason') IS DISTINCT FROM 'string'
       OR item->>'reason' NOT IN ('MANUAL_SETTLEMENT','CONTESTED','REFUND_OBSERVED')
       OR jsonb_typeof(item->'observedAt') IS DISTINCT FROM 'string'
       OR NOT payments.provider_review_instant_valid(item->>'observedAt') THEN RETURN false; END IF;
    reason := item->>'reason'; stamp := item->>'observedAt'; resolution := item->'resolution';
    IF item->>'id' = ANY(seen_ids) OR stamp < previous_stamp THEN RETURN false; END IF;
    IF previous_closure ? reason THEN
      IF previous_closure->reason = 'null'::jsonb OR stamp < previous_closure->>reason THEN RETURN false; END IF;
    END IF;
    IF resolution IS DISTINCT FROM 'null'::jsonb THEN
      IF jsonb_typeof(resolution) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
      IF jsonb_typeof(resolution->'observedAt') IS DISTINCT FROM 'string'
         OR NOT payments.provider_review_instant_valid(resolution->>'observedAt')
         OR resolution->>'observedAt' < stamp THEN RETURN false; END IF;
      IF resolution->>'kind' = 'ACTUAL_PAYMENT' THEN
        IF NOT (resolution ?& ARRAY['kind','observedAt','paidAt'])
           OR resolution-ARRAY['kind','observedAt','paidAt'] <> '{}'::jsonb
           OR reason <> 'MANUAL_SETTLEMENT'
           OR jsonb_typeof(resolution->'paidAt') IS DISTINCT FROM 'string'
           OR NOT payments.provider_review_instant_valid(resolution->>'paidAt')
           OR resolution->>'paidAt' > resolution->>'observedAt' THEN RETURN false; END IF;
      ELSIF resolution->>'kind' = 'FULL_REFUND' THEN
        IF NOT (resolution ?& ARRAY['kind','observedAt','refundedAt','providerRefundId'])
           OR resolution-ARRAY['kind','observedAt','refundedAt','providerRefundId'] <> '{}'::jsonb
           OR jsonb_typeof(resolution->'providerRefundId') IS DISTINCT FROM 'string'
           OR length(resolution->>'providerRefundId') NOT BETWEEN 1 AND 200
           OR resolution->>'providerRefundId' !~ '^[a-zA-Z0-9]+$'
           OR jsonb_typeof(resolution->'refundedAt') IS DISTINCT FROM 'string'
           OR NOT payments.provider_review_instant_valid(resolution->>'refundedAt')
           OR resolution->>'refundedAt' > resolution->>'observedAt' THEN RETURN false; END IF;
      ELSE RETURN false;
      END IF;
    END IF;
    previous_closure := previous_closure || jsonb_build_object(reason,resolution->>'observedAt');
    seen_ids := array_append(seen_ids,item->>'id'); previous_stamp := stamp;
  END LOOP;
  RETURN true;
END $$;
--> statement-breakpoint
-- Transaction-local evidence is set only by the repository receiving the original read lease.
-- No environment variable, public metadata field or callback timestamp can supply this context.
CREATE FUNCTION payments.assert_provider_settlement_read_fresh(payment_id uuid, warning_at timestamptz DEFAULT NULL) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE raw_context text := current_setting('payments.provider_settlement_read',true); context jsonb; started timestamptz; checked timestamptz;
BEGIN
  IF raw_context IS NULL OR raw_context='' THEN
    RAISE EXCEPTION 'Provider settlement requires its original read lease' USING ERRCODE='23514',CONSTRAINT='provider_settlement_read_lease';
  END IF;
  BEGIN context := raw_context::jsonb;
  EXCEPTION WHEN invalid_text_representation THEN
    RAISE EXCEPTION 'Invalid provider settlement read lease' USING ERRCODE='23514',CONSTRAINT='provider_settlement_read_lease';
  END;
  IF jsonb_typeof(context) IS DISTINCT FROM 'object' OR context-ARRAY['paymentId','startedAt'] <> '{}'::jsonb
     OR context->>'paymentId' IS DISTINCT FROM payment_id::text
     OR jsonb_typeof(context->'startedAt') IS DISTINCT FROM 'string'
     OR NOT payments.provider_review_instant_valid(context->>'startedAt') THEN
    RAISE EXCEPTION 'Provider settlement read lease does not own this payment' USING ERRCODE='23514',CONSTRAINT='provider_settlement_read_lease';
  END IF;
  started := (context->>'startedAt')::timestamptz; checked := clock_timestamp();
  IF checked < started OR checked-started >= interval '15 seconds'
     OR (warning_at IS NOT NULL AND started < warning_at) THEN
    RAISE EXCEPTION 'Original provider settlement read lease expired' USING ERRCODE='23514',CONSTRAINT='provider_settlement_read_lease';
  END IF;
END $$;
--> statement-breakpoint
CREATE FUNCTION payments.guard_provider_financial_review() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE prior jsonb; current jsonb; old_row jsonb; new_row jsonb; field text; item jsonb; idx integer; prior_length integer := 0;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.metadata ? 'providerFinancialReview' THEN
      RAISE EXCEPTION 'Financial review history cannot be erased' USING ERRCODE='23514',CONSTRAINT='provider_review_history';
    END IF;
    RETURN OLD;
  END IF;
  current := NEW.metadata->'providerFinancialReview'; new_row := to_jsonb(NEW);
  IF TG_OP = 'UPDATE' THEN prior := OLD.metadata->'providerFinancialReview'; old_row := to_jsonb(OLD); END IF;
  IF prior IS NOT NULL AND current IS NULL THEN
    RAISE EXCEPTION 'Financial review history cannot be erased' USING ERRCODE='23514',CONSTRAINT='provider_review_history';
  END IF;
  IF current IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' OR NOT payments.provider_financial_review_valid(current,new_row) THEN
    RAISE EXCEPTION 'Financial review requires an existing owned source and valid provenance' USING ERRCODE='23514',CONSTRAINT='provider_review_shape';
  END IF;
  IF current IS DISTINCT FROM prior AND NEW.version <> OLD.version+1 THEN
    RAISE EXCEPTION 'Financial review transition must advance its payment revision' USING ERRCODE='23514',CONSTRAINT='provider_review_revision';
  END IF;
  FOREACH field IN ARRAY ARRAY['id','consumer_id','provider','method','provider_payment_id','txid','amount_in_cents','currency','subscription_id'] LOOP
    IF new_row->field IS DISTINCT FROM old_row->field THEN
      RAISE EXCEPTION 'Financial review source cannot change' USING ERRCODE='23514',CONSTRAINT='provider_review_identity';
    END IF;
  END LOOP;
  IF prior IS NOT NULL THEN
    IF NOT payments.provider_financial_review_valid(prior,old_row)
       OR current-'occurrences' IS DISTINCT FROM prior-'occurrences'
       OR jsonb_array_length(current->'occurrences') < jsonb_array_length(prior->'occurrences') THEN
      RAISE EXCEPTION 'Financial review history cannot be replaced' USING ERRCODE='23514',CONSTRAINT='provider_review_history';
    END IF;
    prior_length := jsonb_array_length(prior->'occurrences');
    FOR idx IN 0..prior_length-1 LOOP
      IF (current->'occurrences'->idx)-'resolution' IS DISTINCT FROM (prior->'occurrences'->idx)-'resolution'
         OR ((prior->'occurrences'->idx->'resolution') <> 'null'::jsonb
           AND current->'occurrences'->idx->'resolution' IS DISTINCT FROM prior->'occurrences'->idx->'resolution') THEN
        RAISE EXCEPTION 'Financial review occurrence cannot change or reopen' USING ERRCODE='23514',CONSTRAINT='provider_review_history';
      END IF;
    END LOOP;
  END IF;
  FOR idx IN prior_length..jsonb_array_length(current->'occurrences')-1 LOOP
    IF current->'occurrences'->idx->'resolution' IS DISTINCT FROM 'null'::jsonb THEN
      RAISE EXCEPTION 'New review occurrence must start unresolved' USING ERRCODE='23514',CONSTRAINT='provider_review_history';
    END IF;
  END LOOP;
  FOR item IN SELECT jsonb_array_elements(current->'occurrences') LOOP
    IF item->'resolution'->>'kind' = 'ACTUAL_PAYMENT' AND NEW.paid_at IS NOT NULL
       AND (item->'resolution'->>'paidAt')::timestamptz IS DISTINCT FROM NEW.paid_at THEN
      RAISE EXCEPTION 'Financial review resolution must match recorded payment' USING ERRCODE='23514',CONSTRAINT='provider_review_resolution';
    END IF;
    IF item->'resolution'->>'kind' = 'FULL_REFUND' THEN
      IF NEW.status <> 'REFUNDED' OR jsonb_typeof(NEW.metadata->'refundedAt') IS DISTINCT FROM 'string'
         OR NOT payments.provider_review_instant_valid(NEW.metadata->>'refundedAt')
         OR item->'resolution'->>'refundedAt' IS DISTINCT FROM NEW.metadata->>'refundedAt' THEN
        RAISE EXCEPTION 'Financial review resolution must match recorded refund' USING ERRCODE='23514',CONSTRAINT='provider_review_resolution';
      END IF;
    END IF;
  END LOOP;
  FOR idx IN 0..jsonb_array_length(current->'occurrences')-1 LOOP
    item := current->'occurrences'->idx;
    IF item->'resolution' <> 'null'::jsonb AND
       (prior IS NULL OR prior->'occurrences'->idx->'resolution' IS NULL OR prior->'occurrences'->idx->'resolution'='null'::jsonb) THEN
      PERFORM payments.assert_provider_settlement_read_fresh(NEW.id,(item->>'observedAt')::timestamptz);
    END IF;
  END LOOP;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER provider_financial_review_guard BEFORE INSERT OR UPDATE OR DELETE ON payments.payments
FOR EACH ROW EXECUTE FUNCTION payments.guard_provider_financial_review();
--> statement-breakpoint
CREATE FUNCTION payments.check_provider_financial_review_head(kind text, source_id uuid) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE current_body jsonb;
BEGIN
  SELECT s.body INTO current_body FROM payments.entitlement_source_heads h
    JOIN payments.entitlement_source_snapshots s ON s.source_kind=h.source_kind AND s.source_id=h.source_id AND s.source_version=h.source_version
    WHERE h.source_kind=kind AND h.source_id=check_provider_financial_review_head.source_id;
  IF EXISTS (SELECT 1 FROM payments.payments p
    WHERE ((kind='payment' AND p.id=check_provider_financial_review_head.source_id)
        OR (kind='subscription' AND p.subscription_id=check_provider_financial_review_head.source_id))
      AND p.status IN ('PAID','REFUNDED') AND p.metadata ? 'providerFinancialReview'
      AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(current_body->'facts'->'captures','[]'::jsonb)) c
        WHERE c->>'paymentId'=p.id::text AND c->'providerReview'=p.metadata->'providerFinancialReview'))
    OR EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(current_body->'facts'->'captures','[]'::jsonb)) c
      WHERE c ? 'providerReview' AND NOT EXISTS (SELECT 1 FROM payments.payments p
        WHERE p.id::text=c->>'paymentId' AND p.status IN ('PAID','REFUNDED')
          AND ((kind='payment' AND p.id=check_provider_financial_review_head.source_id)
            OR (kind='subscription' AND p.subscription_id=check_provider_financial_review_head.source_id))
          AND p.metadata->'providerFinancialReview'=c->'providerReview')) THEN
    RAISE EXCEPTION 'Current financial head must retain every recorded capture review' USING ERRCODE='23514',CONSTRAINT='provider_review_head';
  END IF;
END $$;
--> statement-breakpoint
CREATE FUNCTION payments.require_provider_financial_review_head() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE row_value jsonb := to_jsonb(NEW); kind text; source_id uuid;
BEGIN
  IF TG_TABLE_NAME='payments' THEN
    IF NOT (NEW.metadata ? 'providerFinancialReview') THEN RETURN NULL; END IF;
    kind := CASE WHEN NEW.subscription_id IS NULL THEN 'payment' ELSE 'subscription' END;
    source_id := coalesce(NEW.subscription_id,NEW.id);
  ELSE
    kind := row_value->>'source_kind'; source_id := (row_value->>'source_id')::uuid;
  END IF;
  PERFORM payments.check_provider_financial_review_head(kind,source_id);
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER provider_review_payment_head_guard AFTER INSERT OR UPDATE ON payments.payments
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW.metadata ? 'providerFinancialReview')
EXECUTE FUNCTION payments.require_provider_financial_review_head();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER provider_review_snapshot_head_guard AFTER INSERT ON payments.entitlement_source_snapshots
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION payments.require_provider_financial_review_head();
--> statement-breakpoint
-- Recheck after the journal and outbox have run, not merely before the first UPDATE.
CREATE FUNCTION payments.require_provider_settlement_read() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM payments.assert_provider_settlement_read_fresh(NEW.id);
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER provider_settlement_read_guard AFTER INSERT OR UPDATE ON payments.payments
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
WHEN (nullif(current_setting('payments.provider_settlement_read',true),'') IS NOT NULL)
EXECUTE FUNCTION payments.require_provider_settlement_read();
