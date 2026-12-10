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
  IF NEW.metadata->'refundOperation'->>'state'='EXECUTING'
     AND (NEW.metadata ? 'providerFinancialReviewLimit' OR EXISTS (SELECT 1 FROM jsonb_array_elements(current->'occurrences') c WHERE c->'resolution'='null'::jsonb))
     AND (OLD.metadata->'refundOperation'->>'state' IS DISTINCT FROM 'EXECUTING'
       OR NEW.metadata->'refundOperation'->'id' IS DISTINCT FROM OLD.metadata->'refundOperation'->'id'
       OR NEW.metadata->'refundOperation'->'executionId' IS DISTINCT FROM OLD.metadata->'refundOperation'->'executionId') THEN
    RAISE EXCEPTION 'Source under review cannot authorize another refund effect' USING ERRCODE='23514',CONSTRAINT='provider_review_new_refund';
  END IF;
  IF NEW.metadata->'planChangeCredit'->>'state' IN ('RESERVED','EXECUTING')
     AND (NEW.metadata ? 'providerFinancialReviewLimit' OR EXISTS (SELECT 1 FROM jsonb_array_elements(current->'occurrences') c WHERE c->'resolution'='null'::jsonb))
     AND (NEW.metadata->'planChangeCredit'->'state' IS DISTINCT FROM OLD.metadata->'planChangeCredit'->'state'
       OR NEW.metadata->'planChangeCredit'->'changeId' IS DISTINCT FROM OLD.metadata->'planChangeCredit'->'changeId'
       OR NEW.metadata->'planChangeCredit'->'executionId' IS DISTINCT FROM OLD.metadata->'planChangeCredit'->'executionId') THEN
    RAISE EXCEPTION 'Source under review cannot authorize another credit effect' USING ERRCODE='23514',CONSTRAINT='provider_review_new_credit';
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
DECLARE current_body jsonb; capacity text; actual_status text;
BEGIN
  SELECT s.body INTO current_body FROM payments.entitlement_source_heads h
    JOIN payments.entitlement_source_snapshots s ON s.source_kind=h.source_kind AND s.source_id=h.source_id AND s.source_version=h.source_version
    WHERE h.source_kind=kind AND h.source_id=check_provider_financial_review_head.source_id;
  capacity := payments.financial_source_capacity(kind,source_id);
  IF capacity IS NOT NULL THEN
    IF kind='payment' THEN SELECT status::text INTO actual_status FROM payments.payments WHERE id=source_id;
    ELSE SELECT status::text INTO actual_status FROM payments.subscriptions WHERE id=source_id; END IF;
    IF current_body->'facts'->>'unavailable' IS DISTINCT FROM capacity
       OR current_body->'facts'->'captures' IS DISTINCT FROM '[]'::jsonb
       OR current_body->'facts'->>'status' IS DISTINCT FROM actual_status THEN
      RAISE EXCEPTION 'Current financial head must retain explicit source unavailability' USING ERRCODE='23514',CONSTRAINT='provider_capacity_head';
    END IF;
    RETURN;
  ELSIF current_body->'facts' ? 'unavailable' THEN
    RAISE EXCEPTION 'Financial head cannot invent source unavailability' USING ERRCODE='23514',CONSTRAINT='provider_capacity_head';
  END IF;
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
          AND p.metadata->'providerFinancialReview'=c->'providerReview'))
    OR EXISTS (SELECT 1 FROM payments.payments p
      WHERE ((kind='payment' AND p.id=check_provider_financial_review_head.source_id)
        OR (kind='subscription' AND p.subscription_id=check_provider_financial_review_head.source_id))
        AND p.metadata ? 'providerFullRefundEvidence'
        AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(current_body->'facts'->'captures','[]'::jsonb)) c
          WHERE c->>'paymentId'=p.id::text AND c->>'state'='REFUNDED'
            AND c->'refundedAt'=p.metadata->'providerFullRefundEvidence'->'evidence'->'refundedAt')) THEN
    RAISE EXCEPTION 'Current financial head must retain every recorded capture review' USING ERRCODE='23514',CONSTRAINT='provider_review_head';
  END IF;
END $$;
--> statement-breakpoint
CREATE FUNCTION payments.require_provider_financial_review_head() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE row_value jsonb := to_jsonb(NEW); kind text; checked_source_id uuid;
BEGIN
  IF TG_TABLE_NAME='payments' THEN
    IF NOT (NEW.metadata ? 'providerFinancialReview' OR NEW.metadata ? 'providerFullRefundEvidence') THEN RETURN NULL; END IF;
    kind := CASE WHEN NEW.subscription_id IS NULL THEN 'payment' ELSE 'subscription' END;
    checked_source_id := coalesce(NEW.subscription_id,NEW.id);
    -- A head inserted/advanced by this transaction necessarily has its own deferred
    -- snapshot check. Let that check inspect the final set once, rather than once
    -- for every child changed in the same bulk commit. An old head never qualifies.
    IF EXISTS (SELECT 1 FROM payments.entitlement_source_heads h
      WHERE h.source_kind=kind AND h.source_id=checked_source_id
        AND h.xmin::text=pg_current_xact_id()::text) THEN RETURN NULL; END IF;
  ELSE
    kind := row_value->>'source_kind'; checked_source_id := (row_value->>'source_id')::uuid;
  END IF;
  PERFORM payments.check_provider_financial_review_head(kind,checked_source_id);
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER provider_review_payment_head_guard AFTER INSERT OR UPDATE ON payments.payments
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW.metadata ? 'providerFinancialReview' OR NEW.metadata ? 'providerFullRefundEvidence')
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
--> statement-breakpoint
-- Full monetary evidence is bounded, owned and immutable. Authentication remains the reader's duty.
CREATE FUNCTION payments.provider_full_refund_valid(value jsonb, owner_row jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE native jsonb; receipt jsonb; refund jsonb; receipt_sum numeric; received numeric := 0;
  count integer := 0; seen_receipts text[] := ARRAY[]::text[]; seen_returns text[] := ARRAY[]::text[];
  seen_ids text[]; last_at text := ''; last_id text := '';
BEGIN
  IF jsonb_typeof(value) IS DISTINCT FROM 'object'
     OR value-ARRAY['paymentVersion','readStartedAt','observedAt','evidence'] IS DISTINCT FROM
       jsonb_build_object('version',1,'paymentId',owner_row->>'id','consumerId',owner_row->>'consumer_id')
     OR jsonb_typeof(value->'paymentVersion') IS DISTINCT FROM 'number'
     OR value->>'paymentVersion' !~ '^(0|[1-9][0-9]{0,15})$'
     OR (value->>'paymentVersion')::numeric > 9007199254740991
     OR (value->>'paymentVersion')::numeric >= (owner_row->>'version')::numeric
     OR NOT payments.provider_review_instant_valid(value->>'readStartedAt')
     OR NOT payments.provider_review_instant_valid(value->>'observedAt')
     OR value->>'observedAt' < value->>'readStartedAt'
     OR (value->>'observedAt')::timestamptz-(value->>'readStartedAt')::timestamptz >= interval '15 seconds'
     OR owner_row->>'status' IS DISTINCT FROM 'REFUNDED'
     OR owner_row->>'provider' IS DISTINCT FROM 'EFI'
     OR owner_row->>'method' IS DISTINCT FROM 'PIX'
     OR owner_row->>'currency' IS DISTINCT FROM 'BRL'
     OR owner_row->>'paid_at' IS NULL THEN RETURN false; END IF;
  native := value->'evidence';
  IF jsonb_typeof(native) IS DISTINCT FROM 'object'
     OR native-ARRAY['providerRefundId','refundedAt','receipts'] IS DISTINCT FROM jsonb_build_object(
       'version',1,'origin','AUTHENTICATED_PROVIDER_DETAIL','provider','EFI','method','PIX',
       'providerPaymentId',owner_row->>'provider_payment_id','currency','BRL','amountInCents',owner_row->>'amount_in_cents')
     OR owner_row->'txid' IS DISTINCT FROM native->'providerPaymentId'
     OR jsonb_typeof(native->'providerPaymentId') IS DISTINCT FROM 'string'
     OR native->>'providerPaymentId' !~ '^[a-zA-Z0-9]{26,35}$'
     OR jsonb_typeof(native->'amountInCents') IS DISTINCT FROM 'string'
     OR native->>'amountInCents' !~ '^[1-9][0-9]{0,11}$'
     OR jsonb_typeof(native->'providerRefundId') IS DISTINCT FROM 'string'
     OR native->>'providerRefundId' !~ '^[a-zA-Z0-9]{32}$'
     OR NOT payments.provider_review_instant_valid(native->>'refundedAt')
     OR native->>'refundedAt' > value->>'observedAt'
     OR (owner_row->>'paid_at')::timestamptz > (native->>'refundedAt')::timestamptz
     OR owner_row->'metadata'->'refundedAt' IS DISTINCT FROM native->'refundedAt'
     OR owner_row->'metadata'->'providerRefundId' IS DISTINCT FROM native->'providerRefundId'
     OR jsonb_typeof(native->'receipts') IS DISTINCT FROM 'array' THEN RETURN false; END IF;
  IF jsonb_array_length(native->'receipts') NOT BETWEEN 1 AND 100 THEN RETURN false; END IF;
  FOR receipt IN SELECT jsonb_array_elements(native->'receipts') LOOP
    IF jsonb_typeof(receipt) IS DISTINCT FROM 'object'
       OR receipt-ARRAY['endToEndId','amountInCents','paidAt','refunds'] <> '{}'::jsonb
       OR jsonb_typeof(receipt->'endToEndId') IS DISTINCT FROM 'string'
       OR receipt->>'endToEndId' !~ '^[a-zA-Z0-9]{32}$'
       OR receipt->>'endToEndId'=ANY(seen_receipts)
       OR jsonb_typeof(receipt->'amountInCents') IS DISTINCT FROM 'string'
       OR receipt->>'amountInCents' !~ '^[1-9][0-9]{0,11}$'
       OR NOT payments.provider_review_instant_valid(receipt->>'paidAt')
       OR jsonb_typeof(receipt->'refunds') IS DISTINCT FROM 'array' THEN RETURN false; END IF;
    IF jsonb_array_length(receipt->'refunds') NOT BETWEEN 1 AND 100 THEN RETURN false; END IF;
    seen_receipts := array_append(seen_receipts,receipt->>'endToEndId');
    seen_ids := ARRAY[]::text[]; receipt_sum := 0;
    FOR refund IN SELECT jsonb_array_elements(receipt->'refunds') LOOP
      count := count+1;
      IF count > 100 OR jsonb_typeof(refund) IS DISTINCT FROM 'object'
         OR refund-ARRAY['id','rtrId','amountInCents','settledAt'] <> '{}'::jsonb
         OR jsonb_typeof(refund->'id') IS DISTINCT FROM 'string'
         OR refund->>'id' !~ '^[a-zA-Z0-9]{1,35}$' OR refund->>'id'=ANY(seen_ids)
         OR jsonb_typeof(refund->'rtrId') IS DISTINCT FROM 'string'
         OR refund->>'rtrId' !~ '^[a-zA-Z0-9]{32}$' OR refund->>'rtrId'=ANY(seen_returns)
         OR jsonb_typeof(refund->'amountInCents') IS DISTINCT FROM 'string'
         OR refund->>'amountInCents' !~ '^[1-9][0-9]{0,11}$'
         OR NOT payments.provider_review_instant_valid(refund->>'settledAt')
         OR refund->>'settledAt' < receipt->>'paidAt' THEN RETURN false; END IF;
      seen_ids := array_append(seen_ids,refund->>'id'); seen_returns := array_append(seen_returns,refund->>'rtrId');
      receipt_sum := receipt_sum+(refund->>'amountInCents')::numeric;
      IF refund->>'settledAt' > last_at OR (refund->>'settledAt'=last_at AND (refund->>'rtrId') COLLATE "C" > last_id COLLATE "C") THEN
        last_at := refund->>'settledAt'; last_id := refund->>'rtrId';
      END IF;
    END LOOP;
    IF receipt_sum <> (receipt->>'amountInCents')::numeric THEN RETURN false; END IF;
    received := received+receipt_sum;
  END LOOP;
  RETURN received=(native->>'amountInCents')::numeric AND last_at=native->>'refundedAt' AND last_id=native->>'providerRefundId';
EXCEPTION WHEN invalid_text_representation OR numeric_value_out_of_range OR invalid_datetime_format OR datetime_field_overflow THEN RETURN false;
END $$;
--> statement-breakpoint
CREATE FUNCTION payments.guard_provider_full_refund() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE prior jsonb; current jsonb; prior_row jsonb; next_row jsonb; field text; context jsonb; item jsonb;
  old_operation jsonb; operation jsonb; own_receipt boolean;
BEGIN
  IF TG_OP='DELETE' THEN
    IF OLD.metadata ? 'providerFullRefundEvidence' THEN
      RAISE EXCEPTION 'Full refund evidence cannot be erased' USING ERRCODE='23514',CONSTRAINT='provider_full_refund_history';
    END IF;
    RETURN OLD;
  END IF;
  current := NEW.metadata->'providerFullRefundEvidence'; next_row := to_jsonb(NEW);
  IF TG_OP='UPDATE' THEN prior := OLD.metadata->'providerFullRefundEvidence'; prior_row := to_jsonb(OLD); END IF;
  IF prior IS NOT NULL AND current IS DISTINCT FROM prior THEN
    RAISE EXCEPTION 'Full refund evidence is immutable' USING ERRCODE='23514',CONSTRAINT='provider_full_refund_history';
  END IF;
  IF current IS NULL THEN
    IF NEW.metadata->'refundOperation'->>'state'='SUPERSEDED' THEN
      RAISE EXCEPTION 'Superseded operation requires owned full refund evidence' USING ERRCODE='23514',CONSTRAINT='provider_full_refund_shape';
    END IF;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(NEW.metadata->'providerFinancialReview'->'occurrences','[]'::jsonb)) c
      WHERE c->'resolution'->>'kind'='FULL_REFUND'
        AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(prior_row->'metadata'->'providerFinancialReview'->'occurrences','[]'::jsonb)) p
          WHERE p=c)) THEN
      RAISE EXCEPTION 'New full refund resolution requires native monetary evidence' USING ERRCODE='23514',CONSTRAINT='provider_full_refund_resolution';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP='INSERT' OR NOT payments.provider_full_refund_valid(current,next_row) THEN
    RAISE EXCEPTION 'Full refund evidence must match an existing source' USING ERRCODE='23514',CONSTRAINT='provider_full_refund_shape';
  END IF;
  FOREACH field IN ARRAY ARRAY['id','consumer_id','provider','method','provider_payment_id','txid','amount_in_cents','currency','subscription_id','paid_at'] LOOP
    IF next_row->field IS DISTINCT FROM prior_row->field THEN
      RAISE EXCEPTION 'Full refund source is immutable' USING ERRCODE='23514',CONSTRAINT='provider_full_refund_identity';
    END IF;
  END LOOP;
  IF prior IS NULL THEN
    IF OLD.status <> 'PAID' OR NEW.version <> OLD.version+1 OR (current->>'paymentVersion')::numeric <> OLD.version THEN
      RAISE EXCEPTION 'Full refund must use the original paid revision' USING ERRCODE='23514',CONSTRAINT='provider_full_refund_revision';
    END IF;
    PERFORM payments.assert_provider_settlement_read_fresh(NEW.id);
    context := current_setting('payments.provider_settlement_read')::jsonb;
    IF context->>'startedAt' IS DISTINCT FROM current->>'readStartedAt'
       OR (current->>'observedAt')::timestamptz > clock_timestamp() THEN
      RAISE EXCEPTION 'Full refund must retain its actual read lease' USING ERRCODE='23514',CONSTRAINT='provider_settlement_read_lease';
    END IF;
    FOR item IN SELECT jsonb_array_elements(coalesce(OLD.metadata->'providerFinancialReview'->'occurrences','[]'::jsonb)) LOOP
      IF item->'resolution'='null'::jsonb THEN
        PERFORM payments.assert_provider_settlement_read_fresh(NEW.id,(item->>'observedAt')::timestamptz);
      END IF;
    END LOOP;
    old_operation := OLD.metadata->'refundOperation'; operation := NEW.metadata->'refundOperation';
    IF old_operation IS NULL THEN
      IF operation IS NOT NULL OR NEW.metadata->'refundOperationHistory' IS DISTINCT FROM OLD.metadata->'refundOperationHistory' THEN
        RAISE EXCEPTION 'External cash cannot fabricate a local refund operation' USING ERRCODE='23514',CONSTRAINT='provider_full_refund_operation';
      END IF;
    ELSE
      SELECT EXISTS(SELECT 1 FROM jsonb_array_elements(current->'evidence'->'receipts') r,
        jsonb_array_elements(r->'refunds') f
        WHERE f->>'id'=old_operation->>'providerRefundId'
          AND f->'amountInCents'=old_operation->'amountInCents'
          AND f->>'settledAt'>=old_operation->>'startedAt') INTO own_receipt;
      IF operation-ARRAY['state','observedAt','completedAt','providerStatus'] IS DISTINCT FROM old_operation-ARRAY['state','observedAt','completedAt','providerStatus']
         OR operation->>'state' IS DISTINCT FROM (CASE WHEN old_operation->>'state'<>'REJECTED' AND own_receipt THEN 'SUCCEEDED' ELSE 'SUPERSEDED' END)
         OR operation->'observedAt' IS DISTINCT FROM current->'observedAt'
         OR operation->>'providerStatus' IS DISTINCT FROM 'DEVOLVIDO'
         OR NOT payments.provider_review_instant_valid(operation->>'completedAt')
         OR operation->>'completedAt'<current->>'observedAt'
         OR (operation->>'completedAt')::timestamptz>clock_timestamp()
         OR NEW.metadata->'refundOperationHistory' IS DISTINCT FROM (CASE WHEN old_operation->>'state'='REJECTED'
           THEN coalesce(OLD.metadata->'refundOperationHistory','[]'::jsonb)||jsonb_build_array(old_operation)
           ELSE OLD.metadata->'refundOperationHistory' END) THEN
        RAISE EXCEPTION 'Local refund completion must retain its actual execution evidence' USING ERRCODE='23514',CONSTRAINT='provider_full_refund_operation';
      END IF;
    END IF;
  ELSIF NEW.metadata->'refundOperation' IS DISTINCT FROM OLD.metadata->'refundOperation'
      OR NEW.metadata->'refundOperationHistory' IS DISTINCT FROM OLD.metadata->'refundOperationHistory' THEN
    RAISE EXCEPTION 'Completed refund operation is immutable' USING ERRCODE='23514',CONSTRAINT='provider_full_refund_operation';
  END IF;
  FOR item IN SELECT jsonb_array_elements(coalesce(NEW.metadata->'providerFinancialReview'->'occurrences','[]'::jsonb)) LOOP
    IF item->'resolution'='null'::jsonb OR (item->'resolution'->>'kind'='FULL_REFUND' AND
       (item->'resolution'->'refundedAt' IS DISTINCT FROM current->'evidence'->'refundedAt'
        OR item->'resolution'->'providerRefundId' IS DISTINCT FROM current->'evidence'->'providerRefundId')) THEN
      RAISE EXCEPTION 'Full refund resolution must retain its native receipt' USING ERRCODE='23514',CONSTRAINT='provider_full_refund_resolution';
    END IF;
  END LOOP;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER provider_full_refund_guard BEFORE INSERT OR UPDATE OR DELETE ON payments.payments
FOR EACH ROW EXECUTE FUNCTION payments.guard_provider_full_refund();
--> statement-breakpoint
-- A reversal is also permission to spend the source again. Bind its dependent rows through COMMIT.
CREATE FUNCTION payments.guard_credit_reversal_read() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE prior jsonb; current jsonb := NEW.metadata->'planChangeCredit'; raw_context text;
  context jsonb; target payments.subscriptions%ROWTYPE; cash payments.payments%ROWTYPE;
BEGIN
  IF current->>'state' IS DISTINCT FROM 'RELEASED' THEN RETURN NEW; END IF;
  IF TG_OP='UPDATE' THEN prior := OLD.metadata->'planChangeCredit'; END IF;
  IF current IS NOT DISTINCT FROM prior THEN RETURN NEW; END IF;
  IF TG_OP='INSERT' OR prior IS NULL OR NEW.version <> OLD.version+1
     OR prior->>'sourcePaymentId' IS DISTINCT FROM OLD.id::text
     OR prior->>'consumerId' IS DISTINCT FROM OLD.consumer_id
     OR prior->>'sourceAmountInCents' IS DISTINCT FROM OLD.amount_in_cents::text
     OR prior->'sourcePeriod' IS DISTINCT FROM OLD.cycle_access->'period'
     OR current-ARRAY['state','observedAt','targetPaymentId','releaseReason'] IS DISTINCT FROM prior-ARRAY['state','observedAt','targetPaymentId','releaseReason'] THEN
    RAISE EXCEPTION 'Credit release requires its original owned claim' USING ERRCODE='23514',CONSTRAINT='credit_reversal_source';
  END IF;
  IF current->>'releaseReason'='BEFORE_TARGET_EXECUTION' THEN
    IF prior->>'state' IS DISTINCT FROM 'RESERVED' OR prior->'executionId' IS DISTINCT FROM 'null'::jsonb
       OR prior->'startedAt' IS DISTINCT FROM 'null'::jsonb OR current->'targetPaymentId' IS DISTINCT FROM prior->'targetPaymentId' THEN
      RAISE EXCEPTION 'Executed credit cannot be released as unstarted' USING ERRCODE='23514',CONSTRAINT='credit_reversal_source';
    END IF;
    RETURN NEW;
  END IF;
  IF (current->>'releaseReason' IN ('TARGET_REFUNDED_AND_CANCELED','TARGET_UNPAID_AND_CANCELED')) IS NOT TRUE
     OR (prior->>'state' IN ('EXECUTING','UNKNOWN','APPLIED')) IS NOT TRUE THEN
    RAISE EXCEPTION 'Credit reversal requires actual execution provenance' USING ERRCODE='23514',CONSTRAINT='credit_reversal_source';
  END IF;
  PERFORM payments.assert_provider_settlement_read_fresh(NEW.id);
  raw_context := nullif(current_setting('payments.credit_reversal_read',true),'');
  IF raw_context IS NULL THEN
    RAISE EXCEPTION 'Credit reversal requires its original dependency read' USING ERRCODE='23514',CONSTRAINT='credit_reversal_read';
  END IF;
  BEGIN context := raw_context::jsonb;
  EXCEPTION WHEN invalid_text_representation THEN
    RAISE EXCEPTION 'Invalid credit reversal dependency read' USING ERRCODE='23514',CONSTRAINT='credit_reversal_read';
  END;
  IF jsonb_typeof(context) IS DISTINCT FROM 'object'
     OR context-ARRAY['sourcePaymentId','sourcePaymentVersion','targetSubscriptionId','targetSubscriptionVersion','targetPaymentId','targetPaymentVersion'] <> '{}'::jsonb
     OR context->>'sourcePaymentId' IS DISTINCT FROM OLD.id::text
     OR context->'sourcePaymentVersion' IS DISTINCT FROM to_jsonb(OLD.version)
     OR context->'targetSubscriptionId' IS DISTINCT FROM prior->'targetSubscriptionId'
     OR context->'targetPaymentId' IS DISTINCT FROM current->'targetPaymentId'
     OR NOT payments.provider_review_instant_valid(current->>'observedAt')
     OR (current->>'observedAt')::timestamptz > clock_timestamp()
     OR current->>'observedAt' < current_setting('payments.provider_settlement_read')::jsonb->>'startedAt' THEN
    RAISE EXCEPTION 'Credit reversal read does not own the source and target' USING ERRCODE='23514',CONSTRAINT='credit_reversal_read';
  END IF;
  -- Writers take both source advisory locks in sorted order before any row lock.
  -- Row locks also fence older writers that have not adopted the journal protocol.
  SELECT * INTO target FROM payments.subscriptions WHERE id=(context->>'targetSubscriptionId')::uuid FOR SHARE;
  SELECT * INTO cash FROM payments.payments WHERE id=(context->>'targetPaymentId')::uuid FOR SHARE;
  IF target.id IS NULL OR cash.id IS NULL
     OR context->'targetSubscriptionVersion' IS DISTINCT FROM to_jsonb(target.version)
     OR context->'targetPaymentVersion' IS DISTINCT FROM to_jsonb(cash.version)
     OR target.consumer_id IS DISTINCT FROM OLD.consumer_id OR cash.consumer_id IS DISTINCT FROM OLD.consumer_id
     OR cash.subscription_id IS DISTINCT FROM target.id OR cash.provider IS DISTINCT FROM target.provider
     OR target.provider IS DISTINCT FROM 'EFI' OR cash.method IS DISTINCT FROM 'CREDIT_CARD'
     OR target.currency IS DISTINCT FROM 'BRL' OR cash.currency IS DISTINCT FROM 'BRL'
     OR target.status NOT IN ('CANCELED','EXPIRED')
     OR target.idempotency_key IS DISTINCT FROM prior->>'targetIdempotencyKey'
     OR target.metadata->'accountUserId' IS DISTINCT FROM prior->'accountId'
     OR target.metadata->'leadId' IS DISTINCT FROM prior->'targetLeadId'
     OR target.metadata->'planChangeId' IS DISTINCT FROM prior->'changeId'
     OR target.metadata->>'planChangeCreditSource' IS DISTINCT FROM OLD.id::text
     OR target.first_charge_pricing->>'providerChargeId' IS DISTINCT FROM cash.provider_payment_id
     OR cash.amount_in_cents IS DISTINCT FROM (target.first_charge_pricing->>'amountInCents')::bigint
     OR target.amount_in_cents-cash.amount_in_cents IS DISTINCT FROM (prior->>'amountInCents')::bigint
     OR EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(cash.metadata->'providerFinancialReview'->'occurrences','[]'::jsonb)) c WHERE c->'resolution'='null'::jsonb) THEN
    RAISE EXCEPTION 'Credit reversal dependencies changed or do not own the claim' USING ERRCODE='23514',CONSTRAINT='credit_reversal_dependencies';
  END IF;
  IF current->>'releaseReason'='TARGET_REFUNDED_AND_CANCELED' THEN
    IF NOT payments.provider_full_refund_valid(cash.metadata->'providerFullRefundEvidence',to_jsonb(cash)) THEN
      RAISE EXCEPTION 'Credit reversal needs qualified full returned cash' USING ERRCODE='23514',CONSTRAINT='credit_reversal_money';
    END IF;
  ELSIF cash.status NOT IN ('FAILED','EXPIRED','CANCELED') OR cash.paid_at IS NOT NULL
     OR EXISTS (SELECT 1 FROM payments.subscription_paid_cycles c WHERE c.subscription_id=target.id AND c.provider_payment_id=cash.provider_payment_id)
     OR NOT payments.provider_review_instant_valid(prior->>'startedAt')
     OR clock_timestamp()-(prior->>'startedAt')::timestamptz < interval '120 seconds' THEN
    RAISE EXCEPTION 'Credit reversal cannot treat a paid or executing target as unpaid' USING ERRCODE='23514',CONSTRAINT='credit_reversal_money';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER credit_reversal_read_guard BEFORE INSERT OR UPDATE ON payments.payments
FOR EACH ROW EXECUTE FUNCTION payments.guard_credit_reversal_read();
--> statement-breakpoint
-- Only these persisted finance fields are needed. Explicit JSON nulls remain invalid, not absent.
CREATE FUNCTION payments.financial_projection_metadata(value jsonb) RETURNS jsonb
LANGUAGE sql IMMUTABLE AS $$
  SELECT coalesce(jsonb_object_agg(key,item),'{}'::jsonb) FROM jsonb_each(value) AS fields(key,item)
  WHERE key IN ('purchaseContractId','purchaseContractHash','providerFinancialReview',
    'providerFinancialReviewLimit','providerFullRefundEvidence','refundOperation','refundedAt','providerRefundId')
$$;
--> statement-breakpoint
CREATE FUNCTION payments.financial_contract_metadata(value jsonb) RETURNS jsonb
LANGUAGE sql IMMUTABLE AS $$
  SELECT coalesce(jsonb_object_agg(key,item),'{}'::jsonb) FROM jsonb_each(value) AS fields(key,item)
  WHERE key IN ('purchaseContractId','purchaseContractHash')
$$;
--> statement-breakpoint
CREATE FUNCTION payments.provider_financial_review_limit_valid(value jsonb, owner_row jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE history jsonb := owner_row->'metadata'->'providerFinancialReview'; item jsonb;
BEGIN
  IF jsonb_typeof(value) IS DISTINCT FROM 'object'
     OR value-ARRAY['id','paymentVersion','reason','observedAt'] IS DISTINCT FROM jsonb_build_object(
       'version',1,'origin','AUTHENTICATED_PROVIDER_DETAIL','paymentId',owner_row->>'id',
       'consumerId',owner_row->>'consumer_id','provider','EFI','method',owner_row->>'method',
       'providerPaymentId',owner_row->>'provider_payment_id','txid',owner_row->'txid',
       'amountInCents',owner_row->>'amount_in_cents','currency','BRL','occurrenceLimit',64)
     OR jsonb_typeof(value->'id') IS DISTINCT FROM 'string'
     OR value->>'id' !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     OR jsonb_typeof(value->'paymentVersion') IS DISTINCT FROM 'number'
     OR value->>'paymentVersion' !~ '^(0|[1-9][0-9]{0,15})$'
     OR (value->>'paymentVersion')::numeric > 9007199254740991
     OR (value->>'paymentVersion')::numeric > (owner_row->>'version')::numeric
     OR jsonb_typeof(value->'reason') IS DISTINCT FROM 'string'
     OR value->>'reason' NOT IN ('MANUAL_SETTLEMENT','CONTESTED','REFUND_OBSERVED')
     OR jsonb_typeof(value->'observedAt') IS DISTINCT FROM 'string'
     OR NOT payments.provider_review_instant_valid(value->>'observedAt')
     OR NOT payments.provider_financial_review_valid(history,owner_row) THEN RETURN false; END IF;
  IF jsonb_array_length(history->'occurrences') <> 64 THEN RETURN false; END IF;
  FOR item IN SELECT jsonb_array_elements(history->'occurrences') LOOP
    IF item->>'id'=value->>'id' OR item->>'observedAt'>value->>'observedAt' THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END $$;
--> statement-breakpoint
-- Preflight stays in SQL: no allocation/transport of all financial bodies when over budget.
-- The byte budget includes the input needed to validate provenance, not just the outgoing captures.
CREATE FUNCTION payments.financial_source_capacity(kind text, source_id uuid) RETURNS text
LANGUAGE plpgsql STABLE AS $$
DECLARE capture_count bigint; input_bytes numeric; limited boolean;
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
  SELECT coalesce(sum(octet_length(jsonb_build_object(
      'paymentId',p.id::text,'providerPaymentId',p.provider_payment_id,'state',p.status::text,
      'amountInCents',p.amount_in_cents::text,'currency',p.currency,
      'paidAt',p.paid_at::text,'refundedAt',null,'billingPeriod',p.cycle_access,'ledgerConfirmed',false,
      'metadata',payments.financial_projection_metadata(p.metadata))::text))
      ,0) INTO input_bytes FROM payments.payments p
    WHERE ((kind='payment' AND p.id=source_id) OR (kind='subscription' AND p.subscription_id=source_id))
      AND p.status IN ('PAID','REFUNDED');
  -- Reserve bounded source/snapshot headers in the existing 2 MiB budget.
  IF input_bytes+8192>2097152 THEN RETURN 'SOURCE_BYTES_LIMIT'; END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE FUNCTION payments.guard_provider_financial_review_limit() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE current jsonb := NEW.metadata->'providerFinancialReviewLimit'; prior jsonb;
BEGIN
  IF TG_OP='UPDATE' THEN prior := OLD.metadata->'providerFinancialReviewLimit'; END IF;
  IF prior IS NOT NULL AND current IS DISTINCT FROM prior THEN
    RAISE EXCEPTION 'Financial capacity evidence cannot change or disappear' USING ERRCODE='23514',CONSTRAINT='provider_capacity_history';
  END IF;
  IF current IS NULL THEN RETURN NEW; END IF;
  IF TG_OP='INSERT' OR NOT payments.provider_financial_review_limit_valid(current,to_jsonb(NEW)) THEN
    RAISE EXCEPTION 'Financial capacity evidence requires an owned existing source' USING ERRCODE='23514',CONSTRAINT='provider_capacity_shape';
  END IF;
  IF prior IS NULL AND (NEW.version<>OLD.version+1
      OR current->>'paymentVersion' IS DISTINCT FROM OLD.version::text
      OR NEW.metadata->'providerFinancialReview' IS DISTINCT FROM OLD.metadata->'providerFinancialReview') THEN
    RAISE EXCEPTION 'Financial capacity evidence requires its original revision and retained history' USING ERRCODE='23514',CONSTRAINT='provider_capacity_revision';
  END IF;
  IF NEW.metadata ? 'providerFullRefundEvidence' AND NOT (OLD.metadata ? 'providerFullRefundEvidence') THEN
    PERFORM payments.assert_provider_settlement_read_fresh(NEW.id,(current->>'observedAt')::timestamptz);
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER provider_financial_review_limit_guard BEFORE INSERT OR UPDATE ON payments.payments
FOR EACH ROW EXECUTE FUNCTION payments.guard_provider_financial_review_limit();
