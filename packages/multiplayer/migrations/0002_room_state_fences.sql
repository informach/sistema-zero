-- Custom migration generated with db:generate --custom. No existing data is rewritten.
-- INSERT fixtures/imports still need boundary validation; updates preserve the admitted binding.
CREATE FUNCTION multiplayer.guard_room_update() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, multiplayer AS $$
BEGIN
  IF ROW(NEW.publication_id,NEW.revision,NEW.author_account_id,NEW.author_profile_id,
    NEW.author_slot,NEW.audience,NEW.ownership_version,NEW.ownership_receipt_hash,
    NEW.space_kind,NEW.space_id,NEW.rules_hash,NEW.kernel_hash,NEW.manifest,NEW.created_at)
    IS DISTINCT FROM
    ROW(OLD.publication_id,OLD.revision,OLD.author_account_id,OLD.author_profile_id,
    OLD.author_slot,OLD.audience,OLD.ownership_version,OLD.ownership_receipt_hash,
    OLD.space_kind,OLD.space_id,OLD.rules_hash,OLD.kernel_hash,OLD.manifest,OLD.created_at)
  THEN
    RAISE EXCEPTION 'The room publication binding is immutable'
      USING ERRCODE='23514', CONSTRAINT='room_binding_immutable';
  END IF;
  IF OLD.status='closed' AND NEW IS DISTINCT FROM OLD THEN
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
    OR NEW.policy_version<OLD.policy_version THEN
    RAISE EXCEPTION 'Durable positions and rights versions cannot move backwards'
      USING ERRCODE='23514', CONSTRAINT='room_durable_monotonic';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER guard_room_update BEFORE UPDATE ON multiplayer.rooms
FOR EACH ROW EXECUTE FUNCTION multiplayer.guard_room_update();
--> statement-breakpoint
CREATE FUNCTION multiplayer.guard_room_journal() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, multiplayer AS $$
DECLARE current_room multiplayer.rooms;
BEGIN
  IF TG_OP='UPDATE' THEN
    RAISE EXCEPTION 'A durable journal entry is append-only'
      USING ERRCODE='23514', CONSTRAINT='room_journal_append_only';
  END IF;
  -- Shared row lock serializes this insert against a concurrent generation CAS.
  SELECT * INTO current_room FROM multiplayer.rooms WHERE id=NEW.room_id FOR SHARE;
  IF NOT FOUND OR current_room.generation<>NEW.generation THEN
    RAISE EXCEPTION 'The room writer generation is stale'
      USING ERRCODE='23514', CONSTRAINT='room_write_generation_fence';
  END IF;
  IF TG_TABLE_NAME<>'room_events' AND current_room.status='closed' THEN
    RAISE EXCEPTION 'A closed room cannot receive game writes'
      USING ERRCODE='23514', CONSTRAINT='room_write_closed';
  END IF;
  IF TG_TABLE_NAME='upgrade_ticket_uses' THEN
    IF current_room.process_id<>NEW.process_id THEN
      RAISE EXCEPTION 'Only the owner process can consume an upgrade ticket'
        USING ERRCODE='23514', CONSTRAINT='room_upgrade_process_fence';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER guard_command_journal BEFORE INSERT OR UPDATE ON multiplayer.room_commands
FOR EACH ROW EXECUTE FUNCTION multiplayer.guard_room_journal();
--> statement-breakpoint
CREATE TRIGGER guard_checkpoint_journal BEFORE INSERT OR UPDATE ON multiplayer.room_checkpoints
FOR EACH ROW EXECUTE FUNCTION multiplayer.guard_room_journal();
--> statement-breakpoint
CREATE TRIGGER guard_input_journal BEFORE INSERT OR UPDATE ON multiplayer.room_input_batches
FOR EACH ROW EXECUTE FUNCTION multiplayer.guard_room_journal();
--> statement-breakpoint
CREATE TRIGGER guard_event_journal BEFORE INSERT OR UPDATE ON multiplayer.room_events
FOR EACH ROW EXECUTE FUNCTION multiplayer.guard_room_journal();
--> statement-breakpoint
CREATE TRIGGER guard_upgrade_ticket BEFORE INSERT OR UPDATE ON multiplayer.upgrade_ticket_uses
FOR EACH ROW EXECUTE FUNCTION multiplayer.guard_room_journal();
