-- Nullable legacy rows are not reconstructed or automatically authorized.
CREATE FUNCTION payments.provider_creation_valid(value jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE stamp text;
BEGIN
  IF value IS NULL THEN RETURN true; END IF;
  IF jsonb_typeof(value) IS DISTINCT FROM 'object'
    OR NOT (value ?& ARRAY['version','mode','requestHash','state','executionId','startedAt'])
    OR value - ARRAY['version','mode','requestHash','state','executionId','startedAt'] <> '{}'::jsonb
    OR value->'version' IS DISTINCT FROM '1'::jsonb
    OR value->>'mode' NOT IN ('SYNC','ASYNC')
    OR value->>'state' NOT IN ('PREPARED','EXECUTING','UNKNOWN','CONFIRMED')
    OR value->>'mode' IS NULL OR value->>'state' IS NULL THEN RETURN false; END IF;
  IF NOT (value->'requestHash' = 'null'::jsonb AND value->>'mode' = 'ASYNC') AND
    (jsonb_typeof(value->'requestHash') IS DISTINCT FROM 'string'
      OR length(value->>'requestHash') NOT BETWEEN 1 AND 256
      OR value->>'requestHash' !~ '^[!-~]+$') THEN RETURN false; END IF;
  IF value->>'state' = 'PREPARED' THEN
    RETURN value->'executionId' = 'null'::jsonb AND value->'startedAt' = 'null'::jsonb;
  END IF;
  IF jsonb_typeof(value->'executionId') IS DISTINCT FROM 'string'
    OR value->>'executionId' !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    OR jsonb_typeof(value->'startedAt') IS DISTINCT FROM 'string' THEN RETURN false; END IF;
  stamp := value->>'startedAt';
  IF stamp !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z$' THEN RETURN false; END IF;
  RETURN to_char(stamp::timestamptz AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') = stamp;
EXCEPTION WHEN OTHERS THEN RETURN false;
END;
$$;
--> statement-breakpoint
CREATE FUNCTION payments.guard_provider_creation() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  prior jsonb;
  current jsonb := NEW.provider_creation;
  old_row jsonb;
  new_row jsonb := to_jsonb(NEW);
  external_key text;
  external_id text;
BEGIN
  IF TG_TABLE_NAME = 'payments' THEN external_key := 'provider_payment_id';
  ELSE external_key := 'provider_subscription_id'; END IF;
  external_id := new_row->>external_key;
  IF NOT payments.provider_creation_valid(current) THEN
    RAISE EXCEPTION 'Invalid provider creation record' USING ERRCODE='23514', CONSTRAINT='provider_creation_shape';
  END IF;
  IF TG_OP = 'UPDATE' THEN prior := OLD.provider_creation; old_row := to_jsonb(OLD); END IF;

  -- An old worker must fail in the database before it can send another POST.
  IF TG_OP = 'UPDATE' AND TG_TABLE_NAME = 'payments' AND
    (new_row->'charge_attempts' IS DISTINCT FROM old_row->'charge_attempts'
      OR new_row->'charge_claimed_at' IS DISTINCT FROM old_row->'charge_claimed_at') THEN
    IF prior IS NULL OR current IS NULL OR prior->>'state' <> 'PREPARED'
      OR current->>'state' <> 'EXECUTING' OR current->>'mode' <> 'ASYNC'
      OR (new_row->>'charge_attempts')::integer <> (old_row->>'charge_attempts')::integer + 1
      OR new_row->>'charge_claimed_at' IS NULL THEN
      RAISE EXCEPTION 'Claim requires a new durable asynchronous execution' USING ERRCODE='23514', CONSTRAINT='provider_creation_claim';
    END IF;
  END IF;

  IF current IS NULL THEN
    IF prior IS NOT NULL THEN
      RAISE EXCEPTION 'Cannot erase provider creation' USING ERRCODE='23514', CONSTRAINT='provider_creation_transition';
    END IF;
    RETURN NEW;
  END IF;

  IF prior IS NULL THEN
    IF current->>'state' <> 'PREPARED' OR new_row->>'status' <> 'PENDING' OR external_id IS NOT NULL
      OR (TG_TABLE_NAME = 'subscriptions' AND current->>'mode' <> 'SYNC')
      OR (current->>'mode' = 'ASYNC' AND new_row->>'method' NOT IN ('PIX','BOLETO'))
      OR (TG_OP = 'INSERT' AND current->'requestHash' = 'null'::jsonb)
      OR (TG_OP = 'UPDATE' AND (TG_TABLE_NAME <> 'payments' OR current->>'mode' <> 'ASYNC'
        OR current->'requestHash' <> 'null'::jsonb
        OR old_row->>'charge_attempts' <> '0' OR old_row->>'charge_claimed_at' IS NOT NULL)) THEN
      RAISE EXCEPTION 'Creation requires original preparation or an unclaimed legacy row' USING ERRCODE='23514', CONSTRAINT='provider_creation_transition';
    END IF;
  ELSE
    IF current - ARRAY['state','executionId','startedAt'] IS DISTINCT FROM prior - ARRAY['state','executionId','startedAt']
      OR (prior->>'state' <> 'PREPARED' AND
        (current->'executionId' IS DISTINCT FROM prior->'executionId' OR current->'startedAt' IS DISTINCT FROM prior->'startedAt'))
      OR (current->>'state' IS DISTINCT FROM prior->>'state' AND NOT (
        (prior->>'state' = 'PREPARED' AND current->>'state' = 'EXECUTING') OR
        (prior->>'state' = 'EXECUTING' AND current->>'state' IN ('UNKNOWN','CONFIRMED')) OR
        (prior->>'state' = 'UNKNOWN' AND current->>'state' = 'CONFIRMED')
      )) THEN
      RAISE EXCEPTION 'Provider creation cannot restart or change identity' USING ERRCODE='23514', CONSTRAINT='provider_creation_transition';
    END IF;
    IF new_row->'id' IS DISTINCT FROM old_row->'id'
      OR new_row->'consumer_id' IS DISTINCT FROM old_row->'consumer_id'
      OR new_row->'idempotency_key' IS DISTINCT FROM old_row->'idempotency_key'
      OR new_row->'provider' IS DISTINCT FROM old_row->'provider'
      OR new_row->'method' IS DISTINCT FROM old_row->'method'
      OR new_row->'amount_in_cents' IS DISTINCT FROM old_row->'amount_in_cents'
      OR new_row->'currency' IS DISTINCT FROM old_row->'currency'
      OR (old_row->>external_key IS NOT NULL AND external_id IS DISTINCT FROM old_row->>external_key) THEN
      RAISE EXCEPTION 'Original financial identity cannot change' USING ERRCODE='23514', CONSTRAINT='provider_creation_identity';
    END IF;
  END IF;
  IF (current->>'state' = 'CONFIRMED' AND (external_id IS NULL OR external_id = ''))
    OR (current->>'state' <> 'CONFIRMED' AND external_id IS NOT NULL) THEN
    RAISE EXCEPTION 'External identity must agree with creation state' USING ERRCODE='23514', CONSTRAINT='provider_creation_identity';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER payment_provider_creation_guard BEFORE INSERT OR UPDATE ON payments.payments
FOR EACH ROW EXECUTE FUNCTION payments.guard_provider_creation();
--> statement-breakpoint
CREATE TRIGGER subscription_provider_creation_guard BEFORE INSERT OR UPDATE ON payments.subscriptions
FOR EACH ROW EXECUTE FUNCTION payments.guard_provider_creation();
