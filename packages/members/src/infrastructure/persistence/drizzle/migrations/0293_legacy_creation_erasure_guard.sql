-- Custom 0293 (virada, lote V2, em cima da gerada 0292): apagar no armazenamento antigo (V1) em
-- qualquer modo da fonte. Fora do `legacy`, o gatilho por comando da 0219
-- (`guard_legacy_creation_source`) passa a aceitar um DELETE quando a transação atual tem uma
-- intenção de apagamento: a linha de `legacy_creation_erasure_intents` (a purga da conta) ou a de
-- `creation_subject_erasures` (o apagamento de UM sujeito: o par da exclusão da criança, a remoção
-- adulta e a própria purga, um sujeito por vez), ambas com `transaction_id =
-- pg_current_xact_id()::text`. A função ganha UM bloco (entre "legacy_creation_erasure_guard:" e
-- "/legacy_creation_erasure_guard"); o resto é a 0219 byte a byte, com a mesma trava compartilhada
-- e o mesmo FOR SHARE. INSERT, UPDATE e TRUNCATE seguem recusados com PZ003 fora do `legacy`, e o
-- DELETE sem intenção também.
-- Cada linha apagada tem de ser coberta pela intenção: o gatilho novo, por linha, BEFORE DELETE nas
-- seis tabelas V1 (`legacy_creation_erasure_guard`), não faz nada no `legacy` e, fora dele, só
-- aceita a linha do sujeito apagado nesta transação (público `kids` do perfil, `adult` da conta) ou
-- a linha que a purga cobre (`account_id` da conta ou `user_id` entre os `user_ids`). Linha de
-- outro dono: PZ003. O nome começa por "l" e vem antes dos gatilhos de cerca por linha das mesmas
-- tabelas ("pinta_*" e "studio_sealed_*"): o Postgres dispara os gatilhos do mesmo tipo em ordem
-- alfabética, então a recusa do dono vem antes de qualquer cerca.
-- As cercas da 0290 (Estúdio selado e paleta do Pinta) e a da 0291 (perfil removido) não mudam: a
-- purga já grava a cerca da conta (`account_deletion_fences`) antes de apagar, e o apagamento de um
-- sujeito grava `creation_subject_erasures` antes; a 0291 não vale para DELETE.
-- Roda inteira na transação do migrador. Os gatilhos novos pedem a trava das seis tabelas: sem
-- esperar atrás de gravadores vivos (um pre-deploy ocupado falha e é repetido, como a 0285).
LOCK TABLE members.creations, members.creation_inventory_floors, members.studio_sealed_heads,
  members.studio_sealed_objects, members.pinta_causal_units, members.pinta_causal_objects
  IN SHARE ROW EXCLUSIVE MODE NOWAIT;
--> statement-breakpoint
CREATE FUNCTION members.legacy_creation_erasure_open() RETURNS boolean
LANGUAGE sql VOLATILE SET search_path = pg_catalog AS $$
  SELECT EXISTS (
    SELECT 1 FROM members.legacy_creation_erasure_intents i
    WHERE i.transaction_id = pg_current_xact_id()::text
  ) OR EXISTS (
    SELECT 1 FROM members.creation_subject_erasures e
    WHERE e.transaction_id = pg_current_xact_id()::text
  )
$$;
--> statement-breakpoint
CREATE FUNCTION members.legacy_creation_erasure_covers(owner uuid, origin uuid, physical_audience text) RETURNS boolean
LANGUAGE sql VOLATILE SET search_path = pg_catalog AS $$
  SELECT EXISTS (
    SELECT 1 FROM members.legacy_creation_erasure_intents i
    WHERE i.transaction_id = pg_current_xact_id()::text AND i.scope = 'account_purge'
      AND (i.account_id = origin OR owner = ANY (i.user_ids))
  ) OR members.creation_subject_erasure_open(
    CASE WHEN physical_audience = 'adult' THEN 'adult_account' ELSE 'learner_profile' END, owner)
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION members.guard_legacy_creation_source() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path = pg_catalog AS $$
DECLARE
  current_mode text;
BEGIN
  PERFORM pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations', 0));
  -- FOR SHARE faz uma transação RR anterior recusar estado de controle ultrapassado.
  SELECT mode INTO current_mode FROM members.creation_source_controls
  WHERE id = 'creations' FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE = 'PZ004', MESSAGE = 'Creation source control unavailable';
  END IF;
  -- legacy_creation_erasure_guard: fora do legacy, só o DELETE de uma transação com intenção passa.
  IF TG_OP = 'DELETE' AND current_mode IS DISTINCT FROM 'legacy'
     AND members.legacy_creation_erasure_open() THEN
    RETURN NULL;
  END IF;
  -- /legacy_creation_erasure_guard
  IF current_mode IS DISTINCT FROM 'legacy' THEN
    RAISE EXCEPTION USING ERRCODE = 'PZ003', MESSAGE = 'Legacy creation source paused';
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE FUNCTION members.legacy_creation_erasure_row_guard() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path = pg_catalog AS $$
DECLARE
  current_mode text;
BEGIN
  IF TG_OP <> 'DELETE' OR TG_LEVEL <> 'ROW' OR TG_TABLE_SCHEMA <> 'members' OR TG_TABLE_NAME NOT IN (
    'creations','creation_inventory_floors','studio_sealed_heads','studio_sealed_objects','pinta_causal_units','pinta_causal_objects'
  ) THEN RAISE EXCEPTION 'Legacy creation relation is not registered'; END IF;
  -- O gatilho por comando (0219) já tomou a trava compartilhada da fonte e o FOR SHARE desta linha
  -- de controle na transação: o modo não muda até o fim dela.
  SELECT mode INTO current_mode FROM members.creation_source_controls
  WHERE id = 'creations' FOR SHARE;
  IF current_mode = 'legacy' THEN RETURN OLD; END IF;
  IF members.legacy_creation_erasure_covers(OLD.user_id, OLD.account_id, OLD.audience) THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION USING ERRCODE = 'PZ003', MESSAGE = 'Legacy creation source paused';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER legacy_creation_erasure_guard BEFORE DELETE ON members.creations
FOR EACH ROW EXECUTE FUNCTION members.legacy_creation_erasure_row_guard();
--> statement-breakpoint
CREATE TRIGGER legacy_creation_erasure_guard BEFORE DELETE ON members.creation_inventory_floors
FOR EACH ROW EXECUTE FUNCTION members.legacy_creation_erasure_row_guard();
--> statement-breakpoint
CREATE TRIGGER legacy_creation_erasure_guard BEFORE DELETE ON members.studio_sealed_heads
FOR EACH ROW EXECUTE FUNCTION members.legacy_creation_erasure_row_guard();
--> statement-breakpoint
CREATE TRIGGER legacy_creation_erasure_guard BEFORE DELETE ON members.studio_sealed_objects
FOR EACH ROW EXECUTE FUNCTION members.legacy_creation_erasure_row_guard();
--> statement-breakpoint
CREATE TRIGGER legacy_creation_erasure_guard BEFORE DELETE ON members.pinta_causal_units
FOR EACH ROW EXECUTE FUNCTION members.legacy_creation_erasure_row_guard();
--> statement-breakpoint
CREATE TRIGGER legacy_creation_erasure_guard BEFORE DELETE ON members.pinta_causal_objects
FOR EACH ROW EXECUTE FUNCTION members.legacy_creation_erasure_row_guard();
