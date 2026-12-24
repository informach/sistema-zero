-- Custom migration generated with db:generate --custom. No existing data is rewritten.
-- MP-55 (exclusão e retenção): a cerca de quem foi excluído vale no banco, como os limites.
-- 1. A lápide (`subject_purges`, 0027) nunca é apagada nem reescrita: só os instantes das varreduras
--    e da cópia fora do banco são gravados, uma vez cada.
-- 2. Sala, lugar, convite, pedido, vínculo de confiança e bilhete novos de quem tem lápide são
--    recusados (`subject_purged`). A conferência toma, por pessoa, a trava consultiva COMPARTILHADA
--    `mp.purge:<id>`; a exclusão grava a lápide com a mesma trava EXCLUSIVA. Assim, uma criação em
--    voo termina antes da lápide (e a exclusão a fecha depois), ou começa depois e é recusada.
--    A função é VOLATILE: a consulta da lápide vê o que foi gravado enquanto ela esperava a trava.
-- 3. A guarda das salas (refeita a partir da 0026, a mais nova) passa a aceitar, na sala fechada,
--    só tirar o nome de quem abriu (`host_label`) e o nome do jogo (`title`). O resto não muda.
CREATE FUNCTION multiplayer.guard_subject_purge() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, multiplayer AS $$
BEGIN
  IF TG_OP<>'UPDATE' THEN
    RAISE EXCEPTION 'A subject purge tombstone is permanent'
      USING ERRCODE='23514', CONSTRAINT='subject_purge_permanent';
  END IF;
  IF ROW(NEW.subject_id,NEW.source,NEW.fenced_at,NEW.second_sweep_due)
    IS DISTINCT FROM ROW(OLD.subject_id,OLD.source,OLD.fenced_at,OLD.second_sweep_due)
    -- O alcance só cresce: o perfil adulto cercado antes vira a conta inteira, nunca o contrário.
    OR (NEW.scope IS DISTINCT FROM OLD.scope AND NOT (OLD.scope='profile' AND NEW.scope='account'))
    OR (OLD.first_swept_at IS NOT NULL AND NEW.first_swept_at IS DISTINCT FROM OLD.first_swept_at)
    OR (OLD.second_swept_at IS NOT NULL AND NEW.second_swept_at IS DISTINCT FROM OLD.second_swept_at)
    OR (OLD.mirrored_at IS NOT NULL AND NEW.mirrored_at IS DISTINCT FROM OLD.mirrored_at)
  THEN
    RAISE EXCEPTION 'A subject purge tombstone only records its sweeps once'
      USING ERRCODE='23514', CONSTRAINT='subject_purge_permanent';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER guard_subject_purge BEFORE UPDATE OR DELETE ON multiplayer.subject_purges
FOR EACH ROW EXECUTE FUNCTION multiplayer.guard_subject_purge();
--> statement-breakpoint
CREATE TRIGGER guard_subject_purge_truncate BEFORE TRUNCATE ON multiplayer.subject_purges
FOR EACH STATEMENT EXECUTE FUNCTION multiplayer.guard_subject_purge();
--> statement-breakpoint
CREATE FUNCTION multiplayer.assert_subjects_not_purged(subjects uuid[]) RETURNS void
LANGUAGE plpgsql VOLATILE SET search_path = pg_catalog, multiplayer AS $$
DECLARE subject uuid;
BEGIN
  FOR subject IN SELECT DISTINCT s FROM unnest(subjects) AS s WHERE s IS NOT NULL ORDER BY 1 LOOP
    PERFORM pg_advisory_xact_lock_shared(hashtextextended('mp.purge:' || subject::text, 0));
  END LOOP;
  IF EXISTS (SELECT 1 FROM multiplayer.subject_purges p WHERE p.subject_id = ANY(subjects)) THEN
    RAISE EXCEPTION 'The subject was removed and cannot take part in rooms'
      USING ERRCODE='23514', CONSTRAINT='subject_purged';
  END IF;
END;
$$;
--> statement-breakpoint
CREATE FUNCTION multiplayer.guard_purged_subject() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, multiplayer AS $$
BEGIN
  IF TG_TABLE_NAME='rooms' THEN
    IF TG_OP='INSERT' THEN
      PERFORM multiplayer.assert_subjects_not_purged(
        ARRAY[NEW.author_account_id,NEW.author_profile_id,NEW.host_profile_id]);
    ELSIF NEW.host_profile_id IS DISTINCT FROM OLD.host_profile_id THEN
      PERFORM multiplayer.assert_subjects_not_purged(ARRAY[NEW.host_profile_id]);
    END IF;
  ELSIF TG_TABLE_NAME='room_participants' THEN
    IF NEW.status<>'left' THEN
      IF TG_OP='INSERT' THEN
        PERFORM multiplayer.assert_subjects_not_purged(ARRAY[NEW.profile_id,NEW.session_account_id]);
      ELSIF OLD.status='left'
        OR (OLD.status='reserved' AND NEW.status='connected')
        OR (NEW.reservation_id IS NOT NULL AND NEW.reservation_id IS DISTINCT FROM OLD.reservation_id)
        OR (NEW.session_id IS NOT NULL AND NEW.session_id IS DISTINCT FROM OLD.session_id)
      THEN
        PERFORM multiplayer.assert_subjects_not_purged(ARRAY[NEW.profile_id,NEW.session_account_id]);
      END IF;
    END IF;
  ELSIF TG_TABLE_NAME='room_invitations' THEN
    PERFORM multiplayer.assert_subjects_not_purged(
      ARRAY[NEW.issuer_profile_id,NEW.recipient_profile_id]);
  ELSIF TG_TABLE_NAME='admission_requests' THEN
    IF TG_OP='INSERT' THEN
      PERFORM multiplayer.assert_subjects_not_purged(
        ARRAY[NEW.profile_id,NEW.participant_account_id]);
    ELSIF NEW.status IN ('pending','approved','guardian_pending')
      AND NEW.status IS DISTINCT FROM OLD.status
    THEN
      PERFORM multiplayer.assert_subjects_not_purged(
        ARRAY[NEW.profile_id,NEW.participant_account_id]);
    END IF;
  ELSIF TG_TABLE_NAME='trusted_play_links' THEN
    PERFORM multiplayer.assert_subjects_not_purged(
      ARRAY[NEW.profile_id,NEW.friend_profile_id,NEW.created_by_account_id]);
  ELSIF TG_TABLE_NAME='upgrade_ticket_uses' THEN
    PERFORM multiplayer.assert_subjects_not_purged(ARRAY[NEW.profile_id]);
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER guard_purged_room BEFORE INSERT OR UPDATE OF host_profile_id ON multiplayer.rooms
FOR EACH ROW EXECUTE FUNCTION multiplayer.guard_purged_subject();
--> statement-breakpoint
CREATE TRIGGER guard_purged_participant BEFORE INSERT OR UPDATE ON multiplayer.room_participants
FOR EACH ROW EXECUTE FUNCTION multiplayer.guard_purged_subject();
--> statement-breakpoint
CREATE TRIGGER guard_purged_invitation BEFORE INSERT ON multiplayer.room_invitations
FOR EACH ROW EXECUTE FUNCTION multiplayer.guard_purged_subject();
--> statement-breakpoint
CREATE TRIGGER guard_purged_admission BEFORE INSERT OR UPDATE OF status ON multiplayer.admission_requests
FOR EACH ROW EXECUTE FUNCTION multiplayer.guard_purged_subject();
--> statement-breakpoint
CREATE TRIGGER guard_purged_trusted_link BEFORE INSERT ON multiplayer.trusted_play_links
FOR EACH ROW EXECUTE FUNCTION multiplayer.guard_purged_subject();
--> statement-breakpoint
CREATE TRIGGER guard_purged_upgrade_ticket BEFORE INSERT ON multiplayer.upgrade_ticket_uses
FOR EACH ROW EXECUTE FUNCTION multiplayer.guard_purged_subject();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION multiplayer.guard_room_update() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, multiplayer AS $$
BEGIN
  IF ROW(NEW.origin_kind,NEW.publication_id,NEW.project_id,NEW.source_hash,NEW.revision,
    NEW.author_account_id,NEW.author_profile_id,
    NEW.author_slot,NEW.audience,NEW.ownership_version,NEW.ownership_receipt_hash,
    NEW.space_kind,NEW.space_id,NEW.school_institution_id,NEW.school_class_id,NEW.school_lesson_id,NEW.school_block_id,NEW.rules_hash,
    NEW.kernel_hash,NEW.manifest,NEW.created_at,NEW.artifact_lease_url)
    IS DISTINCT FROM
    ROW(OLD.origin_kind,OLD.publication_id,OLD.project_id,OLD.source_hash,OLD.revision,
    OLD.author_account_id,OLD.author_profile_id,
    OLD.author_slot,OLD.audience,OLD.ownership_version,OLD.ownership_receipt_hash,
    OLD.space_kind,OLD.space_id,OLD.school_institution_id,OLD.school_class_id,OLD.school_lesson_id,OLD.school_block_id,OLD.rules_hash,
    OLD.kernel_hash,OLD.manifest,OLD.created_at,OLD.artifact_lease_url)
  THEN
    RAISE EXCEPTION 'The room publication binding is immutable'
      USING ERRCODE='23514', CONSTRAINT='room_binding_immutable';
  END IF;
  IF OLD.status='closed' AND NEW IS DISTINCT FROM OLD AND NOT (
    (OLD.artifact_released_at IS NULL AND NEW.artifact_released_at IS NOT NULL
      AND to_jsonb(NEW) - 'artifact_released_at' = to_jsonb(OLD) - 'artifact_released_at')
    OR (
      -- MP-55: a sala fechada só perde nomes (quem abriu e o jogo), nunca ganha nem troca.
      (NEW.host_label IS NULL OR NEW.host_label IS NOT DISTINCT FROM OLD.host_label)
      AND (NEW.title IS NULL OR NEW.title IS NOT DISTINCT FROM OLD.title)
      AND to_jsonb(NEW) - 'host_label' - 'title' = to_jsonb(OLD) - 'host_label' - 'title'
    )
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
