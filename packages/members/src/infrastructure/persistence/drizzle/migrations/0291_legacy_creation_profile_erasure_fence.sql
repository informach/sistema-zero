-- Custom 0291 (virada, lote V1): os gravadores V1 obedecem a cerca do perfil removido. A função
-- `legacy_creation_profile_fence` (0285) ganha UM bloco (entre "0291 learner_profile_fence" e
-- "/0291"): recusa, com o SQLSTATE PZ005, o INSERT e o UPDATE de uma linha V1 do público kids cujo
-- dono é um perfil cercado (`learner_profile_erasure_fences`, 0289, ou
-- `canonical_learner_profiles.deleted_at`). O DELETE não passa por este gatilho: o apagamento das
-- criações do sujeito apaga sob a cerca. Um UPDATE que só solta a linha passa (o arrendamento da
-- limpeza, a reserva pendente zerada, a unidade do Pinta vencida): os trabalhadores de retirada
-- seguem andando para o perfil cercado. O resto da função é a 0285 byte a byte, e os seis gatilhos
-- `legacy_creation_profile_fence` continuam os mesmos (OR REPLACE mantém a função). Só CREATE
-- FUNCTION: roda inteira na transação do migrador, sem travar tabela.
-- A leitura da cerca não toma trava (a 0285 proíbe a trava do perfil depois da trava de quota) e usa
-- a fotografia de cada comando: os gravadores V1 rodam no isolamento padrão (cada comando vê o que
-- já foi confirmado) e seguram a trava `creation-quota` do dono durante a gravação, e a cerca e o
-- apagamento vêm sob a mesma trava. Um gravador em REPEATABLE READ com a fotografia anterior à cerca
-- não seria recusado; nenhum gravador V1 roda assim.
CREATE FUNCTION members.learner_profile_creations_closed(profile uuid) RETURNS boolean
LANGUAGE sql VOLATILE SET search_path = pg_catalog AS $$
  SELECT EXISTS (
    SELECT 1 FROM members.learner_profile_erasure_fences f WHERE f.profile_id = profile
  ) OR EXISTS (
    SELECT 1 FROM members.canonical_learner_profiles c
    WHERE c.profile_id = profile AND c.deleted_at IS NOT NULL
  )
$$;
--> statement-breakpoint
CREATE FUNCTION members.legacy_creation_release_only(relation text, old_row jsonb, new_row jsonb) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = pg_catalog AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM jsonb_each(new_row) n
    LEFT JOIN jsonb_each(old_row) o ON o.key = n.key
    WHERE n.value IS DISTINCT FROM o.value
      AND n.key NOT IN ('locked_at', 'attempts', 'not_before')
      AND NOT (left(n.key, 8) = 'pending_' AND n.value = 'null'::jsonb)
      AND NOT (relation = 'pinta_causal_units' AND (
        (n.key IN ('intent', 'pages') AND n.value = 'null'::jsonb)
        OR (n.key = 'state' AND n.value IN ('"expired"'::jsonb, '"aborted"'::jsonb))
      ))
  )
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION members.legacy_creation_profile_fence() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE observed members.creation_profile_origins%ROWTYPE;
BEGIN
  IF TG_TABLE_SCHEMA <> 'members' OR TG_TABLE_NAME NOT IN (
    'creations','creation_inventory_floors','studio_sealed_heads','studio_sealed_objects','pinta_causal_units','pinta_causal_objects'
  ) THEN RAISE EXCEPTION 'Legacy creation relation is not registered'; END IF;
  -- 0291 learner_profile_fence: the removed profile never gains V1 content again; releases pass.
  IF TG_OP = 'INSERT' THEN
    IF NEW.audience = 'kids' AND members.learner_profile_creations_closed(NEW.user_id) THEN
      RAISE EXCEPTION USING ERRCODE = 'PZ005', MESSAGE = 'Learner profile creations are closed';
    END IF;
  ELSIF ((OLD.audience = 'kids' AND members.learner_profile_creations_closed(OLD.user_id))
      OR (NEW.audience = 'kids' AND members.learner_profile_creations_closed(NEW.user_id)))
    AND NOT members.legacy_creation_release_only(TG_TABLE_NAME, to_jsonb(OLD), to_jsonb(NEW)) THEN
    RAISE EXCEPTION USING ERRCODE = 'PZ005', MESSAGE = 'Learner profile creations are closed';
  END IF;
  -- /0291
  IF TG_OP='UPDATE' AND OLD.audience='kids' AND EXISTS (
    SELECT 1 FROM members.creation_profile_origins WHERE profile_id=OLD.user_id AND origin='institutional'
  ) THEN RAISE EXCEPTION 'Institutional creation requires the canonical writer'; END IF;
  IF NEW.audience <> 'kids' THEN RETURN NEW; END IF;
  -- Unique conflict is the inter-transaction fence even when a legacy RR snapshot predates admission.
  -- Never acquire the profile lock after the old writer's quota lock.
  INSERT INTO members.creation_profile_origins(profile_id,origin)
  VALUES (NEW.user_id,'legacy_file_write') ON CONFLICT DO NOTHING;
  SELECT * INTO observed FROM members.creation_profile_origins WHERE profile_id=NEW.user_id FOR SHARE;
  IF NOT FOUND OR observed.origin <> 'legacy_file_write' THEN
    RAISE EXCEPTION 'Institutional creation requires the canonical writer';
  END IF;
  RETURN NEW;
END $$;
