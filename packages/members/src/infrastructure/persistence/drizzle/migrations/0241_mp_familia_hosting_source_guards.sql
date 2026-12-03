-- Normalized Members source history. This proves storage consistency, not external authority.
CREATE FUNCTION members.guard_hosting_source_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  head members.studio_hosting_source_heads%ROWTYPE;
  prior members.studio_hosting_source_snapshots%ROWTYPE;
  dep jsonb; mark jsonb; old_mark jsonb; declared jsonb;
  n integer; i integer; keys text[] := '{}'; k text;
BEGIN
  IF TG_OP <> 'INSERT' THEN
    RAISE EXCEPTION 'Normalized source history is immutable' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_history_immutable';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('members-account:'||NEW.account_id::text,0));
  PERFORM pg_advisory_xact_lock(hashtextextended('members-hosting-source:'||NEW.source_kind||':'||NEW.source_id,0));
  IF EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=NEW.account_id) THEN
    RAISE EXCEPTION 'Deleted account cannot acquire hosting authority' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_deleted';
  END IF;
  SELECT * INTO head FROM members.studio_hosting_source_heads
    WHERE source_kind=NEW.source_kind AND source_id=NEW.source_id FOR UPDATE;
  IF head.source_version IS NULL THEN
    IF NEW.source_version <> 1 THEN
      RAISE EXCEPTION 'Initial normalized revision must be one' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_sequence';
    END IF;
  ELSE
    SELECT * INTO prior FROM members.studio_hosting_source_snapshots
      WHERE source_kind=head.source_kind AND source_id=head.source_id AND source_version=head.source_version;
    IF NEW.source_version <> head.source_version+1 THEN
      RAISE EXCEPTION 'Normalized revision cannot skip or regress' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_sequence';
    END IF;
    IF NEW.account_id <> head.account_id OR NEW.definition_hash <> head.definition_hash
      OR NEW.snapshot->'definition' IS DISTINCT FROM prior.snapshot->'definition' THEN
      RAISE EXCEPTION 'Normalized source definition cannot move' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_definition';
    END IF;
    IF NEW.recorded_at < head.updated_at THEN
      RAISE EXCEPTION 'Normalized source clock regressed' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_clock';
    END IF;
    IF NEW.dependency_hash=head.dependency_hash OR NEW.snapshot->'dependencies'=prior.snapshot->'dependencies' THEN
      RAISE EXCEPTION 'Unchanged dependencies cannot allocate another revision' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_no_change';
    END IF;
  END IF;
  IF jsonb_typeof(NEW.snapshot->'dependencies') IS DISTINCT FROM 'array'
    OR jsonb_typeof(NEW.snapshot->'watermarks') IS DISTINCT FROM 'array'
    OR jsonb_typeof(NEW.snapshot#>'{definition,dependencyKeys}') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Dependency vectors are required' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_dependencies';
  END IF;
  n := jsonb_array_length(NEW.snapshot->'dependencies');
  IF n NOT BETWEEN 1 AND 512 OR jsonb_array_length(NEW.snapshot->'watermarks') <> n
    OR jsonb_array_length(NEW.snapshot#>'{definition,dependencyKeys}') <> n THEN
    RAISE EXCEPTION 'Dependency vectors are incomplete' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_dependencies';
  END IF;
  FOR i IN 0..n-1 LOOP
    dep := NEW.snapshot->'dependencies'->i;
    mark := NEW.snapshot->'watermarks'->i;
    old_mark := prior.snapshot->'watermarks'->i;
    declared := NEW.snapshot#>'{definition,dependencyKeys}'->i;
    k := (dep->>'kind')||':'||(dep->>'id');
    IF k IS NULL OR array_position(keys,k) IS NOT NULL
      OR dep->>'kind' IS DISTINCT FROM declared->>'kind' OR dep->>'id' IS DISTINCT FROM declared->>'id'
      OR mark->>'kind' IS DISTINCT FROM declared->>'kind' OR mark->>'id' IS DISTINCT FROM declared->>'id'
      OR (dep->>'hash' ~ '^[a-f0-9]{64}$') IS NOT TRUE THEN
      RAISE EXCEPTION 'Dependency identity mismatch' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_dependencies';
    END IF;
    keys := array_append(keys,k);
    IF NEW.source_kind='manual' AND NEW.source_id='entitlement-admin:'||(NEW.snapshot#>>'{definition,authority,entitlementId}')
      AND NEW.status='resolved' AND jsonb_typeof(NEW.snapshot#>'{resolution,intervals}')='array'
      AND jsonb_array_length(NEW.snapshot#>'{resolution,intervals}')>0 AND dep->>'kind'='admin'
      AND dep->>'id'=NEW.snapshot#>>'{definition,authority,entitlementId}' AND dep->'version'='0'::jsonb THEN
      RAISE EXCEPTION 'No administrative actions cannot produce positive manual authority' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_empty_admin';
    END IF;
    IF dep->'version'='null'::jsonb THEN
      IF NEW.status <> 'review' OR (head.source_version IS NOT NULL AND mark IS DISTINCT FROM old_mark)
        OR (head.source_version IS NULL AND (mark->'version' IS DISTINCT FROM 'null'::jsonb OR mark->'hash' IS DISTINCT FROM 'null'::jsonb)) THEN
        RAISE EXCEPTION 'Unknown authority cannot erase its watermark or authorize access' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_watermark';
      END IF;
    ELSE
      IF jsonb_typeof(dep->'version') IS DISTINCT FROM 'number' OR (dep->>'version' ~ '^(0|[1-9][0-9]{0,15})$') IS NOT TRUE
        OR mark->'version' IS DISTINCT FROM dep->'version' OR mark->'hash' IS DISTINCT FROM dep->'hash' THEN
        RAISE EXCEPTION 'Known authority must retain its exact watermark' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_watermark';
      END IF;
      IF (dep->>'version')::numeric > 9007199254740991 OR
        (old_mark->'version' IS NOT NULL AND old_mark->'version'<>'null'::jsonb AND
          ((dep->>'version')::numeric < (old_mark->>'version')::numeric OR
            ((dep->>'version')::numeric = (old_mark->>'version')::numeric AND dep->'hash' IS DISTINCT FROM old_mark->'hash'))) THEN
        RAISE EXCEPTION 'Authority version regressed or changed in place' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_authority_version';
      END IF;
    END IF;
  END LOOP;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER studio_hosting_source_snapshot_guard BEFORE INSERT OR UPDATE OR DELETE
  ON members.studio_hosting_source_snapshots FOR EACH ROW EXECUTE FUNCTION members.guard_hosting_source_snapshot();
--> statement-breakpoint
CREATE FUNCTION members.guard_hosting_source_head() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE snap members.studio_hosting_source_snapshots%ROWTYPE; profile_text text;
BEGIN
  IF TG_OP='DELETE' THEN
    RAISE EXCEPTION 'Normalized source ownership is retained' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_head_immutable';
  END IF;
  IF TG_OP='UPDATE' THEN
    IF to_jsonb(NEW)=to_jsonb(OLD) THEN RETURN OLD; END IF;
    IF NEW.source_kind<>OLD.source_kind OR NEW.source_id<>OLD.source_id OR NEW.account_id<>OLD.account_id
      OR NEW.definition_hash<>OLD.definition_hash OR NEW.created_at<>OLD.created_at
      OR NEW.beneficiary_profile_id IS DISTINCT FROM OLD.beneficiary_profile_id THEN
      RAISE EXCEPTION 'Normalized source ownership cannot change' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_definition';
    END IF;
    IF NEW.source_version<>OLD.source_version+1 OR NEW.updated_at<OLD.updated_at THEN
      RAISE EXCEPTION 'Normalized head must advance exactly once' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_sequence';
    END IF;
  ELSIF NEW.source_version<>1 THEN
    RAISE EXCEPTION 'Initial normalized head must be one' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_sequence';
  END IF;
  SELECT * INTO snap FROM members.studio_hosting_source_snapshots
    WHERE source_kind=NEW.source_kind AND source_id=NEW.source_id AND source_version=NEW.source_version;
  profile_text := snap.snapshot#>>'{definition,beneficiary,profileId}';
  IF snap.source_version IS NULL OR snap.account_id<>NEW.account_id OR snap.event_id<>NEW.event_id
    OR snap.definition_hash<>NEW.definition_hash OR snap.dependency_hash<>NEW.dependency_hash
    OR snap.content_hash<>NEW.content_hash OR snap.snapshot_hash<>NEW.snapshot_hash OR snap.status<>NEW.status
    OR snap.recorded_at<>NEW.updated_at OR NEW.beneficiary_profile_id::text IS DISTINCT FROM profile_text THEN
    RAISE EXCEPTION 'Normalized head must match its complete snapshot' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_head_snapshot';
  END IF;
  IF TG_OP='INSERT' AND NEW.created_at<>snap.recorded_at THEN
    RAISE EXCEPTION 'Normalized head creation must match its first snapshot' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_head_snapshot';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER studio_hosting_source_head_guard BEFORE INSERT OR UPDATE OR DELETE
  ON members.studio_hosting_source_heads FOR EACH ROW EXECUTE FUNCTION members.guard_hosting_source_head();
--> statement-breakpoint
CREATE FUNCTION members.require_hosting_source_head() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS(SELECT 1 FROM members.studio_hosting_source_heads h
    WHERE h.source_kind=NEW.source_kind AND h.source_id=NEW.source_id AND h.source_version>=NEW.source_version
      AND h.account_id=NEW.account_id AND h.definition_hash=NEW.definition_hash) THEN
    RAISE EXCEPTION 'Normalized snapshot cannot commit without its current head' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_head_required';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM members.hosting_outbox o WHERE o.event_id=NEW.event_id
    AND o.kind='studio.hosting-source-changed' AND o.aggregate_id=NEW.account_id AND o.aggregate_version=NEW.source_version
    AND o.payload->>'accountId'=NEW.account_id::text AND o.payload->'sourceVersion'=to_jsonb(NEW.source_version)
    AND o.payload#>>'{source,kind}'=NEW.source_kind AND o.payload#>>'{source,id}'=NEW.source_id
    AND o.payload->>'snapshotHash'=NEW.snapshot_hash AND o.payload->>'status'=NEW.status) THEN
    RAISE EXCEPTION 'Normalized snapshot cannot commit without its outbox reference' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_outbox_required';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER studio_hosting_source_head_required AFTER INSERT
  ON members.studio_hosting_source_snapshots DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION members.require_hosting_source_head();
--> statement-breakpoint
CREATE FUNCTION members.guard_hosting_source_outbox() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='DELETE' THEN
    IF OLD.kind='studio.hosting-source-changed' AND OLD.delivered_at IS NULL THEN
      RAISE EXCEPTION 'Pending normalized source delivery must be retained' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_delivery_immutable';
    END IF;
    RETURN OLD;
  END IF;
  IF OLD.kind='studio.hosting-source-changed' OR NEW.kind='studio.hosting-source-changed' THEN
    IF NEW.event_id<>OLD.event_id OR NEW.aggregate_id<>OLD.aggregate_id OR NEW.aggregate_version<>OLD.aggregate_version
      OR NEW.kind<>OLD.kind OR NEW.payload IS DISTINCT FROM OLD.payload OR NEW.payload_hash<>OLD.payload_hash
      OR NEW.created_at<>OLD.created_at THEN
      RAISE EXCEPTION 'Normalized source reference cannot change' USING ERRCODE='23514', CONSTRAINT='studio_hosting_source_delivery_immutable';
    END IF;
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER studio_hosting_source_outbox_guard BEFORE UPDATE OR DELETE ON members.hosting_outbox
  FOR EACH ROW EXECUTE FUNCTION members.guard_hosting_source_outbox();
