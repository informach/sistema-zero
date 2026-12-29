-- Custom 0290 (virada, peça 1): as cinco cercas de permanência das criações também aceitam o
-- DELETE das linhas de UM sujeito quando o apagamento desse sujeito (creation_subject_erasures,
-- 0289) foi gravado ou repetido NESTA transação. O resto das funções da 0220 fica igual, byte a
-- byte (os blocos novos ficam entre "0290 creation_subject_erasures" e "/0290"). Os gatilhos
-- continuam os mesmos (OR REPLACE mantém a função). Só CREATE FUNCTION: roda inteira na transação
-- do migrador.
CREATE FUNCTION members.creation_subject_erasure_open(erased_kind text, erased_id uuid) RETURNS boolean
LANGUAGE sql VOLATILE SET search_path = pg_catalog AS $$
  SELECT EXISTS (
    SELECT 1 FROM members.creation_subject_erasures e
    WHERE e.subject_kind = erased_kind AND e.subject_id = erased_id
      AND e.transaction_id = pg_current_xact_id()::text
  )
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION members.pinta_graph_individual_write() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  owner_row RECORD;
  native_store boolean;
  owner_id uuid;
  owner_origin uuid;
  owner_kind text;
  old_alive boolean := false;
  new_alive boolean := false;
  indexed_change boolean := false;
  protected boolean;
  data_floor integer := 1;
BEGIN
  IF TG_RELID NOT IN ('members.creations'::regclass,'members.learning_creations'::regclass) THEN
    RAISE EXCEPTION 'Creation protocol relation is not registered' USING ERRCODE='23514';
  END IF;
  native_store := TG_RELID='members.learning_creations'::regclass;
  IF TG_OP = 'UPDATE' THEN
    IF native_store THEN
      IF (OLD.subject_kind,OLD.subject_id,OLD.creator_account_snapshot_id,OLD.audience,OLD.tool,OLD.item_id)
        IS DISTINCT FROM (NEW.subject_kind,NEW.subject_id,NEW.creator_account_snapshot_id,NEW.audience,NEW.tool,NEW.item_id) THEN
        RAISE EXCEPTION 'Pinta ownership and creation identity are immutable' USING ERRCODE='23514';
      END IF;
    ELSIF (OLD.user_id,OLD.account_id,OLD.audience,OLD.tool,OLD.item_id)
       IS DISTINCT FROM (NEW.user_id,NEW.account_id,NEW.audience,NEW.tool,NEW.item_id) THEN
    RAISE EXCEPTION 'Pinta ownership and creation identity are immutable' USING ERRCODE='23514';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN owner_row := OLD; ELSE owner_row := NEW; END IF;
  IF native_store THEN
    owner_id := owner_row.subject_id; owner_origin := owner_row.creator_account_snapshot_id;
    owner_kind := owner_row.subject_kind;
  ELSE
    owner_id := owner_row.user_id; owner_origin := owner_row.account_id; owner_kind := NULL;
  END IF;
  IF owner_row.tool <> 'pinta' OR owner_row.item_id = 'sz-pinta-palettes'
     OR current_setting('members.pinta_graph_writer',true) = 'unit-v1' THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
  END IF;
  IF TG_OP <> 'INSERT' THEN old_alive := OLD.deleted_at IS NULL AND OLD.storage_ref IS NOT NULL; END IF;
  IF TG_OP <> 'DELETE' THEN new_alive := NEW.deleted_at IS NULL AND NEW.storage_ref IS NOT NULL; END IF;
  -- Account deletion has installed its permanent fence under this same quota lock.
  IF TG_OP = 'DELETE' AND ((NOT native_store AND EXISTS (
      SELECT 1 FROM members.account_deletion_fences WHERE account_id=owner_origin
    )) OR (native_store AND owner_kind='adult_account' AND (
      EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=owner_id)
      OR EXISTS(SELECT 1 FROM members.adult_removal_peer_receipts WHERE target_account_id=owner_id)
    ))) THEN RETURN OLD; END IF;
  -- 0290 creation_subject_erasures: DELETE do sujeito cujo apagamento esta transação gravou.
  IF TG_OP = 'DELETE' THEN
    IF members.creation_subject_erasure_open(
        coalesce(owner_kind, CASE WHEN owner_row.audience = 'adult' THEN 'adult_account' ELSE 'learner_profile' END),
        owner_id) THEN RETURN OLD; END IF;
  END IF; -- /0290
  -- Physical compaction of an already invisible row cannot change the snapshot.
  IF TG_OP = 'DELETE' AND NOT old_alive AND OLD.pending_unit IS NULL THEN RETURN OLD; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('creation-quota:' || owner_id::text,0));
  IF native_store THEN
    SELECT requires_causal_read INTO protected FROM members.learning_creation_inventory_floors
      WHERE subject_kind=owner_kind AND subject_id=owner_id AND audience=owner_row.audience AND tool='pinta';
  ELSE
    SELECT requires_causal_read INTO protected FROM members.creation_inventory_floors
      WHERE user_id=owner_id AND audience=owner_row.audience AND tool='pinta';
  END IF;
  IF protected OR (TG_OP <> 'INSERT' AND OLD.pending_unit IS NOT NULL) THEN
    RAISE EXCEPTION 'Pinta gallery requires causal protocol' USING ERRCODE='23514';
  END IF;
  IF old_alive <> new_alive THEN indexed_change := true;
  ELSIF TG_OP='UPDATE' AND new_alive THEN
    indexed_change := (OLD.revision,OLD.storage_ref,OLD.name,OLD.kind,OLD.bytes,OLD.format_version,OLD.item_updated_at)
      IS DISTINCT FROM (NEW.revision,NEW.storage_ref,NEW.name,NEW.kind,NEW.bytes,NEW.format_version,NEW.item_updated_at);
  END IF;
  IF TG_OP <> 'DELETE' THEN
    -- Same producer kinds and pending-revision requirement as the 0167 backfill.
    data_floor := greatest(
      CASE WHEN NEW.kind IN ('tilemap','tileset','vector-tileset','map-set')
           THEN NEW.format_version ELSE 1 END,
      CASE WHEN NEW.pending_revision IS NOT NULL
             AND NEW.pending_kind IN ('tilemap','tileset','vector-tileset','map-set')
           THEN coalesce(NEW.pending_format_version,1) ELSE 1 END
    );
    IF data_floor < 7 THEN data_floor := 1; END IF;
  END IF;
  IF indexed_change OR data_floor > 1 THEN
    IF native_store THEN
      INSERT INTO members.learning_creation_inventory_floors(subject_kind,subject_id,creator_account_snapshot_id,audience,tool,required_version,graph_epoch)
        VALUES(owner_kind,owner_id,owner_origin,owner_row.audience,'pinta',data_floor,CASE WHEN indexed_change THEN 1 ELSE 0 END)
        ON CONFLICT(subject_kind,subject_id,tool) DO UPDATE
          SET graph_epoch=members.learning_creation_inventory_floors.graph_epoch+excluded.graph_epoch,
              required_version=greatest(members.learning_creation_inventory_floors.required_version,excluded.required_version);
    ELSE
      INSERT INTO members.creation_inventory_floors(user_id,account_id,audience,tool,required_version,graph_epoch)
      VALUES(owner_id,owner_origin,owner_row.audience,'pinta',data_floor,CASE WHEN indexed_change THEN 1 ELSE 0 END)
      ON CONFLICT(user_id,audience,tool) DO UPDATE
        SET graph_epoch=members.creation_inventory_floors.graph_epoch+excluded.graph_epoch,
            required_version=greatest(members.creation_inventory_floors.required_version,excluded.required_version);
    END IF;
    IF indexed_change AND TG_OP <> 'DELETE' THEN
      NEW.causal_manifest := NULL; NEW.causal_sha256 := NULL; NEW.layout_revision := NULL; NEW.backfill_ticket := NULL;
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION members.pinta_palette_write_fence() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  owner_row RECORD;
  native_store boolean;
  owner_id uuid;
  owner_origin uuid;
  owner_kind text;
  pending_active boolean := false;
  adopted boolean;
  verified_writer boolean := coalesce(current_setting('members.pinta_palette_writer', true) = 'palette-cas-v1', false);
BEGIN
  IF TG_RELID NOT IN ('members.creations'::regclass,'members.learning_creations'::regclass) THEN
    RAISE EXCEPTION 'Creation protocol relation is not registered' USING ERRCODE='23514';
  END IF;
  native_store := TG_RELID='members.learning_creations'::regclass;
  -- Identity changes cannot enter or leave this namespace. Checking before the
  -- scope lookup also prevents moving a legacy row into an adopted profile.
  IF TG_OP = 'UPDATE' THEN
    IF native_store THEN
      IF (OLD.id,OLD.subject_kind,OLD.subject_id,OLD.creator_account_snapshot_id,OLD.audience,OLD.tool,OLD.item_id,OLD.kind)
        IS DISTINCT FROM (NEW.id,NEW.subject_kind,NEW.subject_id,NEW.creator_account_snapshot_id,NEW.audience,NEW.tool,NEW.item_id,NEW.kind) THEN
        RAISE EXCEPTION 'Pinta palette identity is immutable' USING ERRCODE='23514';
      END IF;
    ELSIF (OLD.id, OLD.user_id, OLD.account_id, OLD.audience, OLD.tool, OLD.item_id, OLD.kind)
      IS DISTINCT FROM (NEW.id, NEW.user_id, NEW.account_id, NEW.audience, NEW.tool, NEW.item_id, NEW.kind) THEN
    RAISE EXCEPTION 'Pinta palette identity is immutable' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN owner_row := OLD; ELSE owner_row := NEW; END IF;
  IF native_store THEN
    owner_id := owner_row.subject_id; owner_origin := owner_row.creator_account_snapshot_id;
    owner_kind := owner_row.subject_kind;
  ELSE
    owner_id := owner_row.user_id; owner_origin := owner_row.account_id; owner_kind := NULL;
  END IF;

  IF TG_OP = 'DELETE' AND ((NOT native_store AND EXISTS (
      SELECT 1 FROM members.account_deletion_fences WHERE account_id=owner_origin
    )) OR (native_store AND owner_kind='adult_account' AND (
      EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=owner_id)
      OR EXISTS(SELECT 1 FROM members.adult_removal_peer_receipts WHERE target_account_id=owner_id)
    ))) THEN RETURN OLD; END IF;
  -- 0290 creation_subject_erasures: DELETE do sujeito cujo apagamento esta transação gravou.
  IF TG_OP = 'DELETE' THEN
    IF members.creation_subject_erasure_open(
        coalesce(owner_kind, CASE WHEN owner_row.audience = 'adult' THEN 'adult_account' ELSE 'learner_profile' END),
        owner_id) THEN RETURN OLD; END IF;
  END IF; -- /0290

  IF TG_OP <> 'INSERT' AND OLD.pending_palette_write IS NOT NULL THEN
    pending_active := (OLD.pending_palette_write ->> 'expiresAt')::timestamptz > clock_timestamp();
  END IF;
  -- Compacting an invisible row cannot mutate the authoritative profile generation.
  -- This path already owns the row lock, so do not acquire the profile lock here.
  IF TG_OP = 'DELETE' AND OLD.deleted_at IS NOT NULL AND OLD.storage_ref IS NULL
      AND NOT pending_active THEN RETURN OLD; END IF;

  IF verified_writer THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    IF (NEW.tool, NEW.item_id, NEW.kind)
      IS DISTINCT FROM ('pinta'::members.creation_tool, 'sz-pinta-palettes', 'palette-library') THEN
      RAISE EXCEPTION 'Pinta palette identity is invalid' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;
  -- Services also acquire this lock before taking the creation row lock, as the
  -- legacy quota path does. INSERT gets the lock before the uniqueness check.
  PERFORM pg_advisory_xact_lock(hashtextextended('creation-quota:' || owner_id::text, 0));
  IF native_store THEN
    SELECT palette_generation IS NOT NULL INTO adopted FROM members.learning_creation_inventory_floors
      WHERE subject_kind=owner_kind AND subject_id=owner_id AND audience=owner_row.audience AND tool='pinta';
  ELSE
    SELECT palette_generation IS NOT NULL INTO adopted FROM members.creation_inventory_floors
      WHERE user_id=owner_id AND audience=owner_row.audience AND tool='pinta';
  END IF;
  IF adopted OR pending_active THEN
    RAISE EXCEPTION 'Pinta palette requires a verified writer' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'INSERT' AND (NEW.pending_palette_write IS NOT NULL OR NEW.palette_write_receipt IS NOT NULL) THEN
    RAISE EXCEPTION 'Pinta palette ticket requires a verified writer' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF (NEW.pending_palette_write IS NOT NULL AND
        NEW.pending_palette_write IS DISTINCT FROM OLD.pending_palette_write)
       OR NEW.palette_write_receipt IS DISTINCT FROM OLD.palette_write_receipt THEN
      RAISE EXCEPTION 'Pinta palette ticket requires a verified writer' USING ERRCODE = '23514';
    END IF;
    IF OLD.pending_palette_write IS NOT NULL THEN
      IF NEW.revision IS DISTINCT FROM OLD.revision AND
          NEW.revision = (OLD.pending_palette_write ->> 'revision')::integer THEN
        RAISE EXCEPTION 'Pinta palette reservation expired' USING ERRCODE = '23514';
      END IF;
      -- A legacy allocation advances its counter even when a historical row
      -- reuses the expired pending revision number.
      IF (NEW.pending_revision, NEW.last_reserved_revision)
        IS DISTINCT FROM (OLD.pending_revision, OLD.last_reserved_revision) THEN
        NEW.pending_palette_write := NULL;
      END IF;
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION members.pinta_palette_generation_fence() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  native_store boolean;
BEGIN
  IF TG_RELID NOT IN ('members.creation_inventory_floors'::regclass,'members.learning_creation_inventory_floors'::regclass) THEN
    RAISE EXCEPTION 'Creation protocol relation is not registered' USING ERRCODE='23514';
  END IF;
  native_store := TG_RELID='members.learning_creation_inventory_floors'::regclass;
  IF native_store THEN
    IF TG_OP='DELETE' THEN
      IF OLD.subject_kind='adult_account' AND (
        EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=OLD.subject_id)
        OR EXISTS(SELECT 1 FROM members.adult_removal_peer_receipts WHERE target_account_id=OLD.subject_id)
      ) THEN RETURN OLD; END IF;
    ELSIF TG_OP='UPDATE' THEN
      IF (OLD.subject_kind,OLD.subject_id,OLD.creator_account_snapshot_id,OLD.audience,OLD.tool)
        IS DISTINCT FROM (NEW.subject_kind,NEW.subject_id,NEW.creator_account_snapshot_id,NEW.audience,NEW.tool) THEN
        RAISE EXCEPTION 'Pinta palette identity is immutable' USING ERRCODE='23514';
      END IF;
    END IF;
  ELSE
  IF TG_OP = 'DELETE' AND EXISTS (
    SELECT 1 FROM members.account_deletion_fences WHERE account_id = OLD.account_id
  ) THEN RETURN OLD; END IF;
  END IF;
  -- 0290 creation_subject_erasures: DELETE do sujeito cujo apagamento esta transação gravou.
  IF TG_OP = 'DELETE' THEN
    IF native_store THEN
      IF members.creation_subject_erasure_open(OLD.subject_kind, OLD.subject_id) THEN RETURN OLD; END IF;
    ELSIF members.creation_subject_erasure_open(CASE WHEN OLD.audience = 'adult' THEN 'adult_account' ELSE 'learner_profile' END, OLD.user_id) THEN
      RETURN OLD;
    END IF;
  END IF; -- /0290
  IF TG_OP <> 'DELETE' AND NEW.tool = 'pinta' AND NEW.palette_generation IS NOT NULL
      AND current_setting('members.pinta_palette_writer', true) = 'palette-cas-v1' THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Pinta palette generation is permanent' USING ERRCODE = '23514';
END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION members.studio_sealed_creation_fence() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  owner_row RECORD;
  native_store boolean;
  owner_id uuid;
  owner_origin uuid;
  owner_kind text;
  adopted boolean := false;
  pending_active boolean := false;
  verified boolean := coalesce(current_setting('members.studio_sealed_writer', true) = 'studio-sealed-v1', false);
BEGIN
  IF TG_RELID NOT IN ('members.creations'::regclass,'members.learning_creations'::regclass) THEN
    RAISE EXCEPTION 'Creation protocol relation is not registered' USING ERRCODE='23514';
  END IF;
  native_store := TG_RELID='members.learning_creations'::regclass;
  IF TG_OP = 'DELETE' THEN owner_row := OLD; ELSE owner_row := NEW; END IF;
  IF native_store THEN
    owner_id := owner_row.subject_id; owner_origin := owner_row.creator_account_snapshot_id;
    owner_kind := owner_row.subject_kind;
  ELSE
    owner_id := owner_row.user_id; owner_origin := owner_row.account_id; owner_kind := NULL;
  END IF;
  IF TG_OP <> 'INSERT' AND OLD.pending_studio_seal IS NOT NULL THEN
    pending_active := (OLD.pending_studio_seal->>'expiresAt')::timestamptz > clock_timestamp();
  END IF;
  IF TG_OP = 'DELETE' AND (
    ((NOT native_store AND EXISTS (
      SELECT 1 FROM members.account_deletion_fences WHERE account_id=owner_origin
    )) OR (native_store AND owner_kind='adult_account' AND (
      EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=owner_id)
      OR EXISTS(SELECT 1 FROM members.adult_removal_peer_receipts WHERE target_account_id=owner_id)
    )))
    OR (OLD.deleted_at IS NOT NULL AND OLD.storage_ref IS NULL AND OLD.studio_seal_receipt IS NULL AND NOT pending_active)
  ) THEN RETURN OLD; END IF;
  -- 0290 creation_subject_erasures: DELETE do sujeito cujo apagamento esta transação gravou.
  IF TG_OP = 'DELETE' THEN
    IF members.creation_subject_erasure_open(
        coalesce(owner_kind, CASE WHEN owner_row.audience = 'adult' THEN 'adult_account' ELSE 'learner_profile' END),
        owner_id) THEN RETURN OLD; END IF;
  END IF; -- /0290

  IF native_store THEN
    IF TG_OP='UPDATE' AND (OLD.id,OLD.subject_kind,OLD.subject_id,OLD.creator_account_snapshot_id,OLD.audience,OLD.tool,OLD.item_id)
      IS DISTINCT FROM (NEW.id,NEW.subject_kind,NEW.subject_id,NEW.creator_account_snapshot_id,NEW.audience,NEW.tool,NEW.item_id) THEN
      RAISE EXCEPTION 'Sealed Studio identity is immutable' USING ERRCODE='23514';
    END IF;
  ELSE
  IF TG_OP = 'UPDATE' AND (OLD.id, OLD.user_id, OLD.account_id, OLD.audience, OLD.tool, OLD.item_id)
      IS DISTINCT FROM (NEW.id, NEW.user_id, NEW.account_id, NEW.audience, NEW.tool, NEW.item_id)
      AND (OLD.studio_seal_receipt IS NOT NULL OR OLD.pending_studio_seal IS NOT NULL
        OR NEW.studio_seal_receipt IS NOT NULL OR NEW.pending_studio_seal IS NOT NULL
        OR EXISTS (SELECT 1 FROM members.studio_sealed_heads h
          WHERE (OLD.tool = 'studio' AND (h.user_id,h.audience,h.item_id) = (OLD.user_id,OLD.audience,OLD.item_id))
             OR (NEW.tool = 'studio' AND (h.user_id,h.audience,h.item_id) = (NEW.user_id,NEW.audience,NEW.item_id)))) THEN
    RAISE EXCEPTION 'Sealed Studio identity is immutable' USING ERRCODE = '23514';
  END IF;
  END IF;

  IF verified THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    IF NEW.tool <> 'studio' THEN
      RAISE EXCEPTION 'Sealed Studio writer has an invalid scope' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;

  IF native_store THEN
    SELECT EXISTS(SELECT 1 FROM members.learning_studio_sealed_heads h
      WHERE owner_row.tool='studio' AND (h.subject_kind,h.subject_id,h.audience,h.item_id)=(owner_kind,owner_id,owner_row.audience,owner_row.item_id)) INTO adopted;
  ELSE
    SELECT EXISTS(SELECT 1 FROM members.studio_sealed_heads h
      WHERE owner_row.tool='studio' AND (h.user_id,h.audience,h.item_id)=(owner_id,owner_row.audience,owner_row.item_id)) INTO adopted;
  END IF;
  IF adopted OR pending_active OR (TG_OP <> 'INSERT' AND OLD.studio_seal_receipt IS NOT NULL) THEN
    RAISE EXCEPTION 'Studio write requires a verified writer' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'INSERT' AND (NEW.pending_studio_seal IS NOT NULL OR NEW.studio_seal_receipt IS NOT NULL OR NEW.studio_seal_proof_sha256 IS NOT NULL) THEN
    RAISE EXCEPTION 'Studio write requires a verified ticket' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF (NEW.pending_studio_seal IS NOT NULL AND NEW.pending_studio_seal IS DISTINCT FROM OLD.pending_studio_seal)
      OR NEW.studio_seal_receipt IS DISTINCT FROM OLD.studio_seal_receipt
      OR NEW.studio_seal_proof_sha256 IS DISTINCT FROM OLD.studio_seal_proof_sha256 THEN
      RAISE EXCEPTION 'Studio write requires a verified ticket' USING ERRCODE = '23514';
    END IF;
    IF OLD.pending_studio_seal IS NOT NULL THEN
      IF NEW.revision IS DISTINCT FROM OLD.revision AND NEW.revision = (OLD.pending_studio_seal->>'revision')::integer THEN
        RAISE EXCEPTION 'Studio reservation expired' USING ERRCODE = '23514';
      END IF;
      IF (NEW.pending_revision,NEW.last_reserved_revision) IS DISTINCT FROM (OLD.pending_revision,OLD.last_reserved_revision) THEN
        NEW.pending_studio_seal := NULL;
      END IF;
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION members.studio_sealed_head_fence() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  native_store boolean;
BEGIN
  IF TG_RELID NOT IN ('members.studio_sealed_heads'::regclass,'members.learning_studio_sealed_heads'::regclass) THEN
    RAISE EXCEPTION 'Creation protocol relation is not registered' USING ERRCODE='23514';
  END IF;
  native_store := TG_RELID='members.learning_studio_sealed_heads'::regclass;
  IF native_store THEN
    IF TG_OP='DELETE' AND OLD.subject_kind='adult_account' AND (
      EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=OLD.subject_id)
      OR EXISTS(SELECT 1 FROM members.adult_removal_peer_receipts WHERE target_account_id=OLD.subject_id)
    ) THEN RETURN OLD; END IF;
  ELSE
  IF TG_OP = 'DELETE' AND EXISTS (SELECT 1 FROM members.account_deletion_fences WHERE account_id = OLD.account_id) THEN
    RETURN OLD;
  END IF;
  END IF;
  -- 0290 creation_subject_erasures: DELETE do sujeito cujo apagamento esta transação gravou.
  IF TG_OP = 'DELETE' THEN
    IF native_store THEN
      IF members.creation_subject_erasure_open(OLD.subject_kind, OLD.subject_id) THEN RETURN OLD; END IF;
    ELSIF members.creation_subject_erasure_open(CASE WHEN OLD.audience = 'adult' THEN 'adult_account' ELSE 'learner_profile' END, OLD.user_id) THEN
      RETURN OLD;
    END IF;
  END IF; -- /0290
  IF TG_OP <> 'DELETE' AND current_setting('members.studio_sealed_writer', true) = 'studio-sealed-v1' THEN
    IF TG_OP='UPDATE' THEN
      IF native_store THEN
        IF (OLD.subject_kind,OLD.subject_id,OLD.creator_account_snapshot_id,OLD.audience,OLD.item_id)
          IS DISTINCT FROM (NEW.subject_kind,NEW.subject_id,NEW.creator_account_snapshot_id,NEW.audience,NEW.item_id) THEN
          RAISE EXCEPTION 'Sealed Studio owner is immutable' USING ERRCODE='23514';
        END IF;
      ELSIF (OLD.user_id,OLD.account_id,OLD.audience,OLD.item_id)
        IS DISTINCT FROM (NEW.user_id,NEW.account_id,NEW.audience,NEW.item_id) THEN
      RAISE EXCEPTION 'Sealed Studio owner is immutable' USING ERRCODE = '23514';
      END IF;
    END IF;
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Sealed Studio authority is permanent' USING ERRCODE = '23514';
END $$;
