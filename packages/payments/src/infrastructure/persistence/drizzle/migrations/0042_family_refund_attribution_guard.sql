-- Custom SQL migration file, put your code below! --
CREATE FUNCTION payments.guard_family_refund_attribution_v1() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE allocation jsonb; item jsonb; prior jsonb; component jsonb; total numeric;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.metadata->'familyCashAllocationV1' IS DISTINCT FROM NEW.metadata->'familyCashAllocationV1' THEN
      RAISE EXCEPTION 'family cash allocation is immutable' USING ERRCODE = '23514';
    END IF;
    FOR prior IN SELECT value FROM jsonb_array_elements(COALESCE(OLD.metadata->'partialRefunds', '[]'::jsonb)) LOOP
      SELECT value INTO item FROM jsonb_array_elements(COALESCE(NEW.metadata->'partialRefunds','[]'::jsonb))
        WHERE value->>'id' = prior->>'id';
      IF item IS NULL OR (item - ARRAY['state','observedAt','completedAt','providerStatus'])
          IS DISTINCT FROM (prior - ARRAY['state','observedAt','completedAt','providerStatus'])
        OR (prior->>'state' IN ('SUCCEEDED','REJECTED') AND item IS DISTINCT FROM prior) THEN
        RAISE EXCEPTION 'partial refund identity or receipt is immutable' USING ERRCODE = '23514';
      END IF;
    END LOOP;
  END IF;
  IF NEW.metadata ? 'familyCashAllocationV1' THEN
    IF jsonb_typeof(NEW.metadata->'familyCashAllocationV1') <> 'string' THEN
      RAISE EXCEPTION 'invalid family cash allocation' USING ERRCODE = '23514';
    END IF;
    allocation := (NEW.metadata->>'familyCashAllocationV1')::jsonb;
    IF allocation->>'version' <> '1' OR allocation->>'chargeKind' <> 'one_time'
      OR allocation->>'familyId' IS DISTINCT FROM NEW.metadata->>'familyId'
      OR allocation->>'orderId' IS DISTINCT FROM NEW.metadata->>'familyOrderId'
      OR allocation->>'chargeId' IS DISTINCT FROM NEW.metadata->>'chargeId'
      OR jsonb_typeof(allocation->'components') <> 'array'
      OR jsonb_array_length(allocation->'components') NOT BETWEEN 1 AND 20 THEN
      RAISE EXCEPTION 'invalid family cash allocation binding' USING ERRCODE = '23514';
    END IF;
    IF TG_OP = 'UPDATE' AND (OLD.consumer_id IS DISTINCT FROM NEW.consumer_id
      OR OLD.amount_in_cents IS DISTINCT FROM NEW.amount_in_cents) THEN
      RAISE EXCEPTION 'family cash source is immutable' USING ERRCODE = '23514';
    END IF;
    SELECT sum((value->>'cashCents')::numeric) INTO total FROM jsonb_array_elements(allocation->'components');
    IF total IS DISTINCT FROM NEW.amount_in_cents::numeric THEN
      RAISE EXCEPTION 'family cash allocation amount mismatch' USING ERRCODE = '23514';
    END IF;
  END IF;
  FOR item IN SELECT value FROM jsonb_array_elements(COALESCE(NEW.metadata->'partialRefunds', '[]'::jsonb)) LOOP
    IF allocation IS NOT NULL THEN
      IF item->>'version' IS DISTINCT FROM '2'
        OR item->'attribution'->>'qualification' IS DISTINCT FROM 'qualified'
        OR item->'attribution'->>'familyId' IS DISTINCT FROM allocation->>'familyId'
        OR item->'attribution'->>'orderId' IS DISTINCT FROM allocation->>'orderId'
        OR item->'attribution'->>'chargeId' IS DISTINCT FROM allocation->>'chargeId'
        OR item->'attribution'->>'allocationHash' IS DISTINCT FROM
          encode(sha256(convert_to(NEW.metadata->>'familyCashAllocationV1','UTF8')),'hex') THEN
        RAISE EXCEPTION 'qualified partial refund attribution required' USING ERRCODE = '23514';
      END IF;
      SELECT value INTO component FROM jsonb_array_elements(allocation->'components')
        WHERE value->>'componentId' = item->'attribution'->>'componentId';
      IF component IS NULL THEN
        RAISE EXCEPTION 'partial refund component mismatch' USING ERRCODE = '23514';
      END IF;
    ELSIF item->'attribution'->>'qualification' = 'qualified' THEN
      RAISE EXCEPTION 'qualified refund without original allocation' USING ERRCODE = '23514';
    END IF;
  END LOOP;
  IF allocation IS NOT NULL THEN
    FOR component IN SELECT value FROM jsonb_array_elements(allocation->'components') LOOP
      SELECT COALESCE(sum((value->>'amountInCents')::numeric),0) INTO total
        FROM jsonb_array_elements(COALESCE(NEW.metadata->'partialRefunds','[]'::jsonb))
        WHERE value->>'state' <> 'REJECTED'
          AND value->'attribution'->>'componentId' = component->>'componentId';
      IF total > (component->>'cashCents')::numeric THEN
        RAISE EXCEPTION 'partial refunds exceed component cash' USING ERRCODE = '23514';
      END IF;
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER family_refund_attribution_guard_v1
BEFORE INSERT OR UPDATE ON payments.payments
FOR EACH ROW EXECUTE FUNCTION payments.guard_family_refund_attribution_v1();
