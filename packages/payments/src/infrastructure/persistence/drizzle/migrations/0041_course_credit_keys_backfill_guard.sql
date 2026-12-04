-- Indexação fonte-owned: nenhuma coluna de estado, valor ou recibo é duplicada.
-- O lock fecha a janela entre inventário/backfill e ativação do guard para writers antigos.
LOCK TABLE payments.payments IN SHARE ROW EXCLUSIVE MODE;
--> statement-breakpoint
CREATE FUNCTION payments.course_credit_document_keys(p_id uuid, p_consumer text, p_metadata jsonb)
RETURNS TABLE (claim_id uuid, consumer_id text, operation_id uuid, source_payment_id uuid)
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  claims jsonb;
  item jsonb;
  seen_ids uuid[] := ARRAY[]::uuid[];
  seen_ops uuid[] := ARRAY[]::uuid[];
  uuid_pattern text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
BEGIN
  IF p_consumer IS NULL OR length(p_consumer) < 1 OR length(p_consumer) > 200 THEN
    RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='COURSE_CREDIT_KEYS_INVALID';
  END IF;
  IF p_metadata ? 'courseCreditHistory' AND jsonb_typeof(p_metadata->'courseCreditHistory') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='COURSE_CREDIT_HISTORY_INVALID';
  END IF;
  claims := coalesce(p_metadata->'courseCreditHistory', '[]'::jsonb);
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(claims) x WHERE x->>'state' IS DISTINCT FROM 'RELEASED') THEN
    RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='COURSE_CREDIT_HISTORY_INVALID';
  END IF;
  IF p_metadata ? 'courseCredit' THEN
    IF jsonb_typeof(p_metadata->'courseCredit') IS DISTINCT FROM 'object' THEN
      RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='COURSE_CREDIT_KEYS_INVALID';
    END IF;
    claims := claims || jsonb_build_array(p_metadata->'courseCredit');
  END IF;
  FOR item IN SELECT value FROM jsonb_array_elements(claims) LOOP
    IF jsonb_typeof(item) IS DISTINCT FROM 'object'
      OR jsonb_typeof(item->'id') IS DISTINCT FROM 'string'
      OR jsonb_typeof(item->'operationId') IS DISTINCT FROM 'string'
      OR jsonb_typeof(item->'sourcePaymentId') IS DISTINCT FROM 'string'
      OR jsonb_typeof(item->'consumerId') IS DISTINCT FROM 'string'
      OR NOT (item->>'id' ~ uuid_pattern)
      OR NOT (item->>'operationId' ~ uuid_pattern)
      OR NOT (item->>'sourcePaymentId' ~ uuid_pattern)
      OR item->>'consumerId' IS DISTINCT FROM p_consumer THEN
      RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='COURSE_CREDIT_KEYS_INVALID';
    END IF;
    claim_id := (item->>'id')::uuid;
    operation_id := (item->>'operationId')::uuid;
    consumer_id := p_consumer;
    source_payment_id := (item->>'sourcePaymentId')::uuid;
    IF source_payment_id <> p_id OR claim_id = ANY(seen_ids) OR operation_id = ANY(seen_ops) THEN
      RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='COURSE_CREDIT_KEYS_AMBIGUOUS';
    END IF;
    seen_ids := array_append(seen_ids, claim_id);
    seen_ops := array_append(seen_ops, operation_id);
    RETURN NEXT;
  END LOOP;
END $$;
--> statement-breakpoint
-- Sem DISTINCT/latest-wins: colisão em qualquer fonte aborta todo o backfill.
DO $$
DECLARE source record;
BEGIN
  FOR source IN SELECT id, consumer_id, metadata FROM payments.payments
    WHERE metadata ? 'courseCredit' OR metadata ? 'courseCreditHistory' LOOP
    INSERT INTO payments.course_credit_keys
      SELECT * FROM payments.course_credit_document_keys(source.id, source.consumer_id, source.metadata)
      ON CONFLICT DO NOTHING;
  END LOOP;
  FOR source IN SELECT id, consumer_id, metadata FROM payments.payments
    WHERE metadata ? 'courseCredit' OR metadata ? 'courseCreditHistory' LOOP
    IF EXISTS (
      SELECT * FROM payments.course_credit_document_keys(source.id, source.consumer_id, source.metadata)
      EXCEPT SELECT claim_id, consumer_id, operation_id, source_payment_id
        FROM payments.course_credit_keys WHERE source_payment_id = source.id
    ) THEN
      RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='COURSE_CREDIT_KEYS_BACKFILL_CONFLICT';
    END IF;
  END LOOP;
END $$;
--> statement-breakpoint
CREATE FUNCTION payments.course_credit_keys_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='COURSE_CREDIT_KEYS_IMMUTABLE';
END $$;
--> statement-breakpoint
CREATE TRIGGER course_credit_keys_immutable BEFORE UPDATE OR DELETE ON payments.course_credit_keys
FOR EACH ROW EXECUTE FUNCTION payments.course_credit_keys_immutable();
--> statement-breakpoint
CREATE FUNCTION payments.course_credit_keys_match_source() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE source record; prior jsonb; source_id uuid;
BEGIN
  IF TG_TABLE_NAME = 'course_credit_keys' THEN source_id := NEW.source_payment_id;
  ELSE source_id := NEW.id; END IF;
  -- A imagem final da linha, mesmo se houver mais de um UPDATE na mesma transação.
  SELECT id, consumer_id, metadata INTO source FROM payments.payments WHERE id = source_id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF EXISTS (
    (SELECT * FROM payments.course_credit_document_keys(source.id, source.consumer_id, source.metadata)
     EXCEPT SELECT claim_id, consumer_id, operation_id, source_payment_id
       FROM payments.course_credit_keys WHERE source_payment_id = source.id)
    UNION ALL
    (SELECT claim_id, consumer_id, operation_id, source_payment_id
       FROM payments.course_credit_keys WHERE source_payment_id = source.id
     EXCEPT SELECT * FROM payments.course_credit_document_keys(source.id, source.consumer_id, source.metadata))
  ) THEN
    RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='COURSE_CREDIT_KEYS_SOURCE_MISMATCH';
  END IF;
  IF TG_TABLE_NAME = 'payments' AND TG_OP = 'UPDATE' THEN
    FOR prior IN
      SELECT value FROM jsonb_array_elements(coalesce(OLD.metadata->'courseCreditHistory', '[]'::jsonb))
      UNION ALL SELECT OLD.metadata->'courseCredit' WHERE OLD.metadata->'courseCredit'->>'state' = 'RELEASED'
    LOOP
      IF NOT (coalesce(source.metadata->'courseCreditHistory', '[]'::jsonb) @> jsonb_build_array(prior))
        AND (source.metadata->'courseCredit') IS DISTINCT FROM prior THEN
        RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='COURSE_CREDIT_RECEIPT_IMMUTABLE';
      END IF;
    END LOOP;
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
-- Presença obrigatória só no COMMIT permite ao DAO gravar CAS, chaves e outbox juntos.
-- Writer antigo que não projeta a reserva nova falha fechado, sem liberar a chave anterior.
CREATE CONSTRAINT TRIGGER course_credit_keys_match_source AFTER INSERT OR UPDATE ON payments.payments
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION payments.course_credit_keys_match_source();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER course_credit_keys_match_source AFTER INSERT ON payments.course_credit_keys
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION payments.course_credit_keys_match_source();
