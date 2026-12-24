-- Custom migration generated with db:generate --custom. No existing data is rewritten.
-- MP-27 (23/12/2026): o pin da revisão da publicação na sala. A capacidade do lease
-- (`artifact_lease_url`) entra no vínculo imutável; o prazo do pin (`artifact_lease_until`) só
-- avança; e a sala fechada aceita uma única mudança: gravar uma vez quando o pin foi solto
-- (`artifact_released_at`), sem tocar em mais nada. O resto da guarda é o da 0022, sem mudança.
CREATE OR REPLACE FUNCTION multiplayer.guard_room_update() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, multiplayer AS $$
BEGIN
  IF ROW(NEW.origin_kind,NEW.publication_id,NEW.project_id,NEW.source_hash,NEW.revision,
    NEW.author_account_id,NEW.author_profile_id,
    NEW.author_slot,NEW.audience,NEW.ownership_version,NEW.ownership_receipt_hash,
    NEW.space_kind,NEW.space_id,NEW.school_institution_id,NEW.school_class_id,NEW.rules_hash,
    NEW.kernel_hash,NEW.manifest,NEW.created_at,NEW.artifact_lease_url)
    IS DISTINCT FROM
    ROW(OLD.origin_kind,OLD.publication_id,OLD.project_id,OLD.source_hash,OLD.revision,
    OLD.author_account_id,OLD.author_profile_id,
    OLD.author_slot,OLD.audience,OLD.ownership_version,OLD.ownership_receipt_hash,
    OLD.space_kind,OLD.space_id,OLD.school_institution_id,OLD.school_class_id,OLD.rules_hash,
    OLD.kernel_hash,OLD.manifest,OLD.created_at,OLD.artifact_lease_url)
  THEN
    RAISE EXCEPTION 'The room publication binding is immutable'
      USING ERRCODE='23514', CONSTRAINT='room_binding_immutable';
  END IF;
  IF OLD.status='closed' AND NEW IS DISTINCT FROM OLD AND NOT (
    OLD.artifact_released_at IS NULL AND NEW.artifact_released_at IS NOT NULL
    AND to_jsonb(NEW) - 'artifact_released_at' = to_jsonb(OLD) - 'artifact_released_at'
  ) THEN
    RAISE EXCEPTION 'A closed room cannot be changed'
      USING ERRCODE='23514', CONSTRAINT='room_closed_terminal';
  END IF;
  IF NEW.generation IS DISTINCT FROM OLD.generation THEN
    IF NOT (NEW.generation=OLD.generation+1 AND NEW.status='recovering'
      AND OLD.status IN ('lobby','running','recovering')
      AND NEW.process_id IS DISTINCT FROM OLD.process_id) THEN
      RAISE EXCEPTION 'Recovery must advance the generation and replace its owner'
        USING ERRCODE='23514', CONSTRAINT='room_generation_fence';
    END IF;
  ELSIF NEW.process_id IS DISTINCT FROM OLD.process_id THEN
    RAISE EXCEPTION 'Changing the process requires a new generation'
      USING ERRCODE='23514', CONSTRAINT='room_process_fence';
  ELSIF NEW.status='recovering' AND OLD.status<>'recovering' THEN
    RAISE EXCEPTION 'Recovery requires a new generation'
      USING ERRCODE='23514', CONSTRAINT='room_generation_fence';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
    (OLD.status='reserved' AND NEW.status IN ('lobby','draining','closed')) OR
    (OLD.status='lobby' AND NEW.status IN ('running','recovering','draining','closed')) OR
    (OLD.status='running' AND NEW.status IN ('recovering','draining','closed')) OR
    (OLD.status='recovering' AND NEW.status IN ('lobby','running','draining','closed')) OR
    (OLD.status='draining' AND NEW.status='closed')
  ) THEN
    RAISE EXCEPTION 'Invalid room state transition'
      USING ERRCODE='23514', CONSTRAINT='room_state_transition';
  END IF;
  IF NEW.durable_tick<OLD.durable_tick OR NEW.durable_cursor<OLD.durable_cursor
    OR NEW.checkpoint_cursor<OLD.checkpoint_cursor OR NEW.rights_epoch<OLD.rights_epoch
    OR NEW.policy_version<OLD.policy_version
    OR NEW.artifact_lease_until<OLD.artifact_lease_until THEN
    RAISE EXCEPTION 'Durable positions and rights versions cannot move backwards'
      USING ERRCODE='23514', CONSTRAINT='room_durable_monotonic';
  END IF;
  RETURN NEW;
END;
$$;
