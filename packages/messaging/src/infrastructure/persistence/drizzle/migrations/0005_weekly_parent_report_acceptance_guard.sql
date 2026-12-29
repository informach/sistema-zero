-- Aceite novo: a verificação é diferida até o fechamento da transação.
-- Atualizações do worker não repetem autoridade já aceita nem renovam seu prazo.
CREATE FUNCTION messaging.guard_weekly_parent_report_insert() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  ctx jsonb := NEW.parent_report_acceptance;
  original_start timestamptz;
  original_end timestamptz;
  authority_end timestamptz;
  admission_end timestamptz;
  accepted_at timestamptz;
  week_start date;
  guardian_generation text;
  expected_key text;
BEGIN
  IF ctx IS NULL THEN
    IF NEW.template_key = 'weekly-report' THEN
      RAISE EXCEPTION 'Aceite qualificado obrigatório.' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;
  IF jsonb_typeof(ctx) IS DISTINCT FROM 'object'
    OR ctx->>'schemaVersion' IS DISTINCT FROM '1'
    OR ctx->>'purpose' IS DISTINCT FROM 'weekly_parent_report_v2'
    OR NEW.consumer_id IS DISTINCT FROM 'members'
    OR NEW.channel IS DISTINCT FROM 'email'
    OR NEW.template_key IS DISTINCT FROM 'weekly-report'
    OR coalesce(ctx->>'fingerprint','') !~ '^[0-9a-f]{64}$'
    OR coalesce(ctx->>'scopeFingerprint','') !~ '^[0-9a-f]{64}$'
    OR coalesce(ctx->>'authorizationSnapshotHash','') !~ '^[0-9a-f]{64}$'
    OR coalesce(ctx#>>'{intent,weekKey}','') !~ '^w:[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    OR coalesce(ctx#>>'{intent,guardian,generationCreatedAt}','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{6}Z$'
  THEN
    RAISE EXCEPTION 'Contexto de aceite inválido.' USING ERRCODE = '23514';
  END IF;
  -- Casts e campos ausentes falham fechados, sem expor o documento ou o destinatário.
  BEGIN
    original_start := (ctx#>>'{originalWindow,checkedAt}')::timestamptz;
    original_end := (ctx#>>'{originalWindow,validUntil}')::timestamptz;
    authority_end := (ctx->>'authorityValidUntil')::timestamptz;
    admission_end := (ctx->>'admissionExpiresAt')::timestamptz;
    accepted_at := (ctx->>'acceptedAt')::timestamptz;
    week_start := substring(ctx#>>'{intent,weekKey}' from 3)::date;
    guardian_generation := ctx#>>'{intent,guardian,generationCreatedAt}';
    PERFORM (ctx#>>'{intent,guardian,accountId}')::uuid;
    PERFORM guardian_generation::timestamptz;
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Contexto de aceite inválido.' USING ERRCODE = '23514';
  END;
  expected_key := 'weekly-report-v2:' || (ctx#>>'{intent,guardian,accountId}') || ':' || guardian_generation || ':' || (ctx#>>'{intent,weekKey}');
  IF original_start IS NULL OR original_end IS NULL OR authority_end IS NULL
    OR admission_end IS NULL OR accepted_at IS NULL OR week_start IS NULL
    OR expected_key IS NULL
    OR extract(isodow from week_start) <> 1
    OR admission_end IS DISTINCT FROM ((week_start + 7)::timestamp AT TIME ZONE 'America/Sao_Paulo')
    OR ctx->>'intentKey' IS DISTINCT FROM expected_key
    OR NEW.idempotency_key IS DISTINCT FROM expected_key
    OR original_end <= original_start OR original_end > original_start + interval '2 seconds'
    OR authority_end <= original_start OR authority_end > original_end
    OR accepted_at < original_start
    OR accepted_at < (week_start::timestamp AT TIME ZONE 'America/Sao_Paulo')
    OR accepted_at >= least(original_end,authority_end,admission_end)
    OR clock_timestamp() < accepted_at
    OR clock_timestamp() >= least(original_end,authority_end,admission_end)
  THEN
    RAISE EXCEPTION 'Janela de aceite encerrada ou contexto divergente.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER weekly_parent_report_insert_guard
AFTER INSERT ON messaging.messages DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION messaging.guard_weekly_parent_report_insert();
--> statement-breakpoint
CREATE FUNCTION messaging.guard_weekly_parent_report_update() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.parent_report_acceptance IS DISTINCT FROM OLD.parent_report_acceptance
    OR (OLD.template_key IS DISTINCT FROM 'weekly-report' AND NEW.template_key = 'weekly-report')
  THEN
    RAISE EXCEPTION 'Contexto de aceite imutável.' USING ERRCODE = '23514';
  END IF;
  IF OLD.parent_report_acceptance IS NOT NULL AND
    ROW(NEW.id,NEW.channel,NEW.template_key,NEW.template_id,NEW.consumer_id,NEW.idempotency_key,
      NEW.recipient_name,NEW.recipient_email,NEW.recipient_phone,NEW.variables,NEW.attachments,
      NEW.rendered_subject,NEW.rendered_body,NEW.sender_id,NEW.created_at)
    IS DISTINCT FROM
    ROW(OLD.id,OLD.channel,OLD.template_key,OLD.template_id,OLD.consumer_id,OLD.idempotency_key,
      OLD.recipient_name,OLD.recipient_email,OLD.recipient_phone,OLD.variables,OLD.attachments,
      OLD.rendered_subject,OLD.rendered_body,OLD.sender_id,OLD.created_at)
  THEN
    RAISE EXCEPTION 'Conteúdo de aceite imutável.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER weekly_parent_report_update_guard BEFORE UPDATE ON messaging.messages
FOR EACH ROW EXECUTE FUNCTION messaging.guard_weekly_parent_report_update();
--> statement-breakpoint
-- Contexto desconhecido ou corrompido é preservado, nunca convertido em ausência de aceite.
CREATE FUNCTION messaging.weekly_parent_report_admission_closed(ctx jsonb, observed_at timestamptz DEFAULT clock_timestamp()) RETURNS boolean
LANGUAGE plpgsql AS $$
BEGIN
  IF jsonb_typeof(ctx) IS DISTINCT FROM 'object'
    OR ctx->>'schemaVersion' IS DISTINCT FROM '1'
    OR ctx->>'purpose' IS DISTINCT FROM 'weekly_parent_report_v2'
    OR coalesce(ctx->>'admissionExpiresAt','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z$'
  THEN RETURN false; END IF;
  RETURN observed_at >= (ctx->>'admissionExpiresAt')::timestamptz;
EXCEPTION WHEN OTHERS THEN RETURN false;
END;
$$;
