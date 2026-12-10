-- Custom migration: fence legacy file writers from the immutable institutional namespace.
-- No content adoption: observe old V1 use, or anchor the original institutional origin.
-- No wait behind live writers: a busy pre-deploy must fail and be retried when writes drain.
LOCK TABLE members.canonical_learner_profiles, members.creations,
  members.creation_inventory_floors, members.studio_sealed_heads,
  members.studio_sealed_objects, members.pinta_causal_units,
  members.pinta_causal_objects IN SHARE ROW EXCLUSIVE MODE NOWAIT;
--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM members.canonical_learner_profiles p
    JOIN (
      SELECT user_id FROM members.creations WHERE audience='kids'
      UNION SELECT user_id FROM members.creation_inventory_floors WHERE audience='kids'
      UNION SELECT user_id FROM members.studio_sealed_heads WHERE audience='kids'
      UNION SELECT user_id FROM members.studio_sealed_objects WHERE audience='kids'
      UNION SELECT user_id FROM members.pinta_causal_units WHERE audience='kids'
      UNION SELECT user_id FROM members.pinta_causal_objects WHERE audience='kids'
    ) legacy ON legacy.user_id=p.profile_id
    WHERE p.creator_account_snapshot_id IS NULL
  ) THEN
    RAISE EXCEPTION 'Institutional profile has unclassified legacy creation history';
  END IF;
END $$;
--> statement-breakpoint
INSERT INTO members.creation_profile_origins(profile_id,origin,institution_origin_sha256)
SELECT profile_id,'institutional',institution_origin_sha256
FROM members.canonical_learner_profiles WHERE creator_account_snapshot_id IS NULL
ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO members.creation_profile_origins(profile_id,origin)
SELECT user_id,'legacy_file_write' FROM (
  SELECT user_id FROM members.creations WHERE audience='kids'
  UNION SELECT user_id FROM members.creation_inventory_floors WHERE audience='kids'
  UNION SELECT user_id FROM members.studio_sealed_heads WHERE audience='kids'
  UNION SELECT user_id FROM members.studio_sealed_objects WHERE audience='kids'
  UNION SELECT user_id FROM members.pinta_causal_units WHERE audience='kids'
  UNION SELECT user_id FROM members.pinta_causal_objects WHERE audience='kids'
) legacy ON CONFLICT DO NOTHING;
--> statement-breakpoint
CREATE FUNCTION members.institutional_creation_origin_fence() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE observed members.creation_profile_origins%ROWTYPE;
BEGIN
  IF TG_TABLE_SCHEMA <> 'members' OR TG_TABLE_NAME <> 'canonical_learner_profiles' THEN
    RAISE EXCEPTION 'Creation origin relation is not registered';
  END IF;
  IF NEW.creator_account_snapshot_id IS NOT NULL THEN
    IF EXISTS (SELECT 1 FROM members.creation_profile_origins WHERE profile_id=NEW.profile_id AND origin='institutional') THEN
      RAISE EXCEPTION 'Institutional creation origin is immutable';
    END IF;
    RETURN NEW;
  END IF;
  INSERT INTO members.creation_profile_origins(profile_id,origin,institution_origin_sha256)
  VALUES (NEW.profile_id,'institutional',NEW.institution_origin_sha256) ON CONFLICT DO NOTHING;
  SELECT * INTO observed FROM members.creation_profile_origins WHERE profile_id=NEW.profile_id FOR SHARE;
  IF NOT FOUND OR observed.origin <> 'institutional' OR observed.institution_origin_sha256 IS DISTINCT FROM NEW.institution_origin_sha256 THEN
    RAISE EXCEPTION 'Institutional profile conflicts with legacy creation history';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER institutional_creation_origin_fence AFTER INSERT OR UPDATE OF
  creator_account_snapshot_id,origin_institution_id,origin_registration_id,origin_auth_created_at,institution_origin_sha256
ON members.canonical_learner_profiles FOR EACH ROW EXECUTE FUNCTION members.institutional_creation_origin_fence();
--> statement-breakpoint
CREATE FUNCTION members.legacy_creation_profile_fence() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE observed members.creation_profile_origins%ROWTYPE;
BEGIN
  IF TG_TABLE_SCHEMA <> 'members' OR TG_TABLE_NAME NOT IN (
    'creations','creation_inventory_floors','studio_sealed_heads','studio_sealed_objects','pinta_causal_units','pinta_causal_objects'
  ) THEN RAISE EXCEPTION 'Legacy creation relation is not registered'; END IF;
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
--> statement-breakpoint
CREATE TRIGGER legacy_creation_profile_fence BEFORE INSERT OR UPDATE ON members.creations
FOR EACH ROW EXECUTE FUNCTION members.legacy_creation_profile_fence();
--> statement-breakpoint
CREATE TRIGGER legacy_creation_profile_fence BEFORE INSERT OR UPDATE ON members.creation_inventory_floors
FOR EACH ROW EXECUTE FUNCTION members.legacy_creation_profile_fence();
--> statement-breakpoint
CREATE TRIGGER legacy_creation_profile_fence BEFORE INSERT OR UPDATE ON members.studio_sealed_heads
FOR EACH ROW EXECUTE FUNCTION members.legacy_creation_profile_fence();
--> statement-breakpoint
CREATE TRIGGER legacy_creation_profile_fence BEFORE INSERT OR UPDATE ON members.studio_sealed_objects
FOR EACH ROW EXECUTE FUNCTION members.legacy_creation_profile_fence();
--> statement-breakpoint
CREATE TRIGGER legacy_creation_profile_fence BEFORE INSERT OR UPDATE ON members.pinta_causal_units
FOR EACH ROW EXECUTE FUNCTION members.legacy_creation_profile_fence();
--> statement-breakpoint
CREATE TRIGGER legacy_creation_profile_fence BEFORE INSERT OR UPDATE ON members.pinta_causal_objects
FOR EACH ROW EXECUTE FUNCTION members.legacy_creation_profile_fence();
--> statement-breakpoint
CREATE FUNCTION members.creation_profile_origin_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Creation profile origin marker is permanent'; END $$;
--> statement-breakpoint
CREATE TRIGGER creation_profile_origin_immutable BEFORE UPDATE OR DELETE ON members.creation_profile_origins
FOR EACH ROW EXECUTE FUNCTION members.creation_profile_origin_immutable();
