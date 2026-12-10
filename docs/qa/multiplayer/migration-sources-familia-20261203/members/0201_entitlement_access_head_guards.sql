-- Integers and ASCII protocol keys only in this internal projection codec.
-- Never changes the historical JSON or fingerprints of another feature.
CREATE FUNCTION members.entitlement_access_json(_value jsonb) RETURNS text
LANGUAGE plpgsql IMMUTABLE STRICT PARALLEL SAFE SET search_path=pg_catalog AS $$
DECLARE result text;
BEGIN
  CASE jsonb_typeof(_value)
    WHEN 'object' THEN
      SELECT '{'||coalesce(string_agg(to_json(key)::text||':'||members.entitlement_access_json(value),',' ORDER BY key COLLATE "C"),'')||'}'
        INTO result FROM jsonb_each(_value);
    WHEN 'array' THEN
      SELECT '['||coalesce(string_agg(members.entitlement_access_json(value),',' ORDER BY position),'')||']'
        INTO result FROM jsonb_array_elements(_value) WITH ORDINALITY AS items(value,position);
    WHEN 'number' THEN result := trim_scale((_value::text)::numeric)::text;
    ELSE result := _value::text;
  END CASE;
  RETURN result;
END $$;
--> statement-breakpoint
CREATE FUNCTION members.entitlement_access_digest(_value jsonb) RETURNS text
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE SET search_path=pg_catalog AS $$
  SELECT encode(sha256(convert_to(members.entitlement_access_json(_value),'UTF8')),'hex');
$$;
--> statement-breakpoint
ALTER TABLE members.entitlement_access_heads ALTER CONSTRAINT entitlement_access_head_current_financial_fk DEFERRABLE INITIALLY DEFERRED;
--> statement-breakpoint
CREATE FUNCTION members.guard_entitlement_access_snapshot() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE
  head members.entitlement_access_heads%ROWTYPE;
  prior members.entitlement_access_snapshots%ROWTYPE;
  item members.entitlements%ROWTYPE;
  finance members.financial_entitlement_source_heads%ROWTYPE;
  contract members.purchase_fulfillment_contracts%ROWTYPE;
  licensed members.entitlement_access_definitions%ROWTYPE;
  manual members.entitlement_access_definitions%ROWTYPE;
  proposal jsonb; binding jsonb; deps jsonb; dep jsonb; mark jsonb; old_mark jsonb;
  expected_id text; expected_kind text; i integer; actual_admin_version bigint; actual_admin_hash text;
  policy jsonb; policy_valid boolean; policy_hash text; expected_policy_version bigint; normalizer_hash text;
BEGIN
  IF TG_OP<>'INSERT' THEN
    RAISE EXCEPTION 'Access history is immutable' USING ERRCODE='23514', CONSTRAINT='entitlement_access_history_immutable';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('members-account:'||NEW.account_id::text,0));
  PERFORM pg_advisory_xact_lock(hashtextextended('members-financial-source:'||NEW.source_kind||':'||NEW.source_id::text,0));
  IF EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=NEW.account_id) THEN
    RAISE EXCEPTION 'Deleted account cannot obtain access' USING ERRCODE='23514', CONSTRAINT='entitlement_access_deleted';
  END IF;
  SELECT * INTO item FROM members.entitlements WHERE id=NEW.entitlement_id FOR UPDATE;
  SELECT * INTO finance FROM members.financial_entitlement_source_heads WHERE source_kind=NEW.source_kind AND source_id=NEW.source_id;
  SELECT * INTO contract FROM members.purchase_fulfillment_contracts WHERE source_kind=NEW.source_kind AND source_id=NEW.source_id;
  IF item.id IS NULL OR item.user_id<>NEW.account_id OR item.product_id<>NEW.product_id
    OR item.source_kind::text<>NEW.source_kind OR item.source_id<>NEW.source_id::text
    OR finance.source_id IS NULL OR finance.account_id<>NEW.account_id OR finance.deletion_fenced_at IS NOT NULL
    OR finance.source_version<>NEW.financial_version OR finance.input_hash<>NEW.financial_input_hash
    OR contract.source_id IS NULL OR contract.account_id<>NEW.account_id OR contract.fulfilled_at IS NULL
    OR contract.contract_hash<>NEW.contract_hash OR finance.contract_hash<>NEW.contract_hash
    OR members.entitlement_access_digest(item.snapshot)<>NEW.original_snapshot_hash THEN
    RAISE EXCEPTION 'Access proof does not match the owned receipt and current financial source' USING ERRCODE='23514', CONSTRAINT='entitlement_access_authority';
  END IF;
  proposal := NEW.snapshot->'proposal'; binding := proposal->'binding'; deps := proposal->'dependencies';
  IF binding IS DISTINCT FROM jsonb_build_object('entitlementId',NEW.entitlement_id,'accountId',NEW.account_id,
      'productId',NEW.product_id,'source',jsonb_build_object('kind',NEW.source_kind,'id',NEW.source_id),
      'snapshotHash',NEW.original_snapshot_hash,'contractHash',NEW.contract_hash)
    OR proposal->'financial' IS DISTINCT FROM jsonb_build_object('inputHash',NEW.financial_input_hash,'reference',
      jsonb_build_object('version',1,'eventId',finance.event_id,'consumerId',finance.consumer_id,
        'source',jsonb_build_object('kind',NEW.source_kind,'id',NEW.source_id),'sourceVersion',NEW.financial_version,'snapshotHash',finance.snapshot_hash))
    OR members.entitlement_access_digest(binding) IS DISTINCT FROM NEW.binding_hash
    OR members.entitlement_access_digest(deps) IS DISTINCT FROM NEW.dependency_hash
    OR members.entitlement_access_digest(proposal) IS DISTINCT FROM NEW.content_hash
    OR members.entitlement_access_digest(jsonb_build_array('members.entitlement-access-snapshot',1,NEW.snapshot-'snapshotHash')) IS DISTINCT FROM NEW.snapshot_hash
    OR NEW.snapshot->>'bindingHash' IS DISTINCT FROM NEW.binding_hash
    OR NEW.snapshot->>'dependencyHash' IS DISTINCT FROM NEW.dependency_hash
    OR NEW.snapshot->>'contentHash' IS DISTINCT FROM NEW.content_hash
    OR (NEW.snapshot->>'recordedAt')::timestamptz IS DISTINCT FROM NEW.recorded_at THEN
    RAISE EXCEPTION 'Access history does not match its full proof' USING ERRCODE='23514', CONSTRAINT='entitlement_access_snapshot_content';
  END IF;
  SELECT * INTO licensed FROM members.entitlement_access_definitions WHERE definition_hash=NEW.licensed_definition_hash;
  IF NOT coalesce(licensed.sealed,false) OR proposal->'licensed' IS DISTINCT FROM jsonb_build_object('hash',licensed.definition_hash,'status',licensed.status,'intervalCount',licensed.interval_count) THEN
    RAISE EXCEPTION 'Licensed pointer requires the exact sealed definition' USING ERRCODE='23514', CONSTRAINT='entitlement_access_definition_pointer';
  END IF;
  IF NEW.manual_definition_hash IS NULL THEN
    IF proposal->'manual' IS DISTINCT FROM 'null'::jsonb THEN
      RAISE EXCEPTION 'Manual pointer is inconsistent' USING ERRCODE='23514', CONSTRAINT='entitlement_access_definition_pointer';
    END IF;
  ELSE
    SELECT * INTO manual FROM members.entitlement_access_definitions WHERE definition_hash=NEW.manual_definition_hash;
    IF NOT coalesce(manual.sealed,false) OR proposal->'manual' IS DISTINCT FROM jsonb_build_object('hash',manual.definition_hash,'status',manual.status,'intervalCount',manual.interval_count) THEN
      RAISE EXCEPTION 'Manual pointer requires the exact sealed definition' USING ERRCODE='23514', CONSTRAINT='entitlement_access_definition_pointer';
    END IF;
  END IF;
  SELECT * INTO head FROM members.entitlement_access_heads WHERE entitlement_id=NEW.entitlement_id FOR UPDATE;
  IF head.entitlement_id IS NULL THEN
    IF NEW.revision<>1 OR EXISTS(SELECT 1 FROM members.entitlement_access_snapshots WHERE entitlement_id=NEW.entitlement_id) THEN
      RAISE EXCEPTION 'Initial access revision must be one and cannot revive deleted history' USING ERRCODE='23514', CONSTRAINT='entitlement_access_sequence';
    END IF;
  ELSE
    SELECT * INTO prior FROM members.entitlement_access_snapshots WHERE entitlement_id=head.entitlement_id AND revision=head.revision;
    IF NEW.revision<>head.revision+1 OR NEW.recorded_at<head.updated_at OR NEW.binding_hash<>head.binding_hash
      OR binding IS DISTINCT FROM prior.snapshot#>'{proposal,binding}' OR NEW.dependency_hash=head.dependency_hash THEN
      RAISE EXCEPTION 'Access revision, identity or dependency sequence is inconsistent' USING ERRCODE='23514', CONSTRAINT='entitlement_access_sequence';
    END IF;
    IF NEW.financial_version=head.financial_version AND proposal->'financial' IS DISTINCT FROM prior.snapshot#>'{proposal,financial}' THEN
      RAISE EXCEPTION 'Financial evidence cannot change in place' USING ERRCODE='23514', CONSTRAINT='entitlement_access_financial_version';
    END IF;
  END IF;
  IF jsonb_typeof(deps) IS DISTINCT FROM 'array' OR jsonb_array_length(deps)<>4
    OR jsonb_typeof(NEW.snapshot->'watermarks') IS DISTINCT FROM 'array' OR jsonb_array_length(NEW.snapshot->'watermarks')<>4 THEN
    RAISE EXCEPTION 'Access dependencies are incomplete' USING ERRCODE='23514', CONSTRAINT='entitlement_access_dependencies';
  END IF;
  SELECT coalesce(max(resulting_version),0),members.entitlement_access_digest(coalesce(jsonb_agg(jsonb_build_object('id',id,'payloadHash',payload_hash) ORDER BY resulting_version),'[]'::jsonb))
    INTO actual_admin_version,actual_admin_hash FROM members.entitlement_admin_actions WHERE entitlement_id=NEW.entitlement_id;
  policy := item.snapshot->'courseAccessPolicy';
  IF jsonb_typeof(policy)='object' THEN
    policy_valid := coalesce(policy->'version'='1'::jsonb AND (policy-array['version','subscriptionGraceDays'])='{}'::jsonb
      AND CASE WHEN jsonb_typeof(policy->'subscriptionGraceDays')='number' THEN
        (policy->>'subscriptionGraceDays')::numeric BETWEEN 0 AND 9007199254740991
        AND mod((policy->>'subscriptionGraceDays')::numeric,1)=0 ELSE false END,false);
  ELSE policy_valid := false;
  END IF;
  IF contract.access_policy->>'mode'<>'billing_cycle' THEN policy := 'null'::jsonb; expected_policy_version := 0;
  ELSIF policy_valid THEN expected_policy_version := 0;
  ELSE policy := 'null'::jsonb; expected_policy_version := NULL;
  END IF;
  policy_hash := members.entitlement_access_digest(jsonb_build_array('members.entitlement-course-policy',1,
    jsonb_build_object('version',1,'accessPolicy',contract.access_policy,'policy',policy)));
  normalizer_hash := encode(sha256(convert_to('["members.entitlement-access-normalizer",1,"separate-cash-license-manual","original-grace-before-cuts","disjoint-indexed-periods","current-financial-and-admin-heads","known-zero-without-course-policy"]','UTF8')),'hex');
  IF NEW.course_policy_version IS DISTINCT FROM expected_policy_version OR NEW.normalizer_version<>1 OR NEW.normalizer_hash<>normalizer_hash THEN
    RAISE EXCEPTION 'Access policy must be proven by the original receipt' USING ERRCODE='23514', CONSTRAINT='entitlement_access_course_policy';
  END IF;
  FOR i IN 0..3 LOOP
    dep := deps->i; mark := NEW.snapshot->'watermarks'->i; old_mark := prior.snapshot->'watermarks'->i;
    expected_kind := (ARRAY['admin','course-policy','normalizer','payments'])[i+1];
    expected_id := CASE expected_kind WHEN 'normalizer' THEN 'members.entitlement-access' WHEN 'payments' THEN NEW.source_kind||':'||NEW.source_id::text ELSE NEW.entitlement_id::text END;
    IF dep->>'kind' IS DISTINCT FROM expected_kind OR dep->>'id' IS DISTINCT FROM expected_id
      OR mark->>'kind' IS DISTINCT FROM expected_kind OR mark->>'id' IS DISTINCT FROM expected_id
      OR (dep->>'hash' ~ '^[a-f0-9]{64}$') IS NOT TRUE THEN
      RAISE EXCEPTION 'Access dependency identity mismatch' USING ERRCODE='23514', CONSTRAINT='entitlement_access_dependencies';
    END IF;
    IF expected_kind='payments' AND (dep->'version' IS DISTINCT FROM to_jsonb(NEW.financial_version) OR dep->>'hash' IS DISTINCT FROM NEW.financial_input_hash)
      OR expected_kind='course-policy' AND (dep->'version' IS DISTINCT FROM coalesce(to_jsonb(NEW.course_policy_version),'null'::jsonb) OR dep->>'hash' IS DISTINCT FROM policy_hash)
      OR expected_kind='normalizer' AND (dep->'version' IS DISTINCT FROM to_jsonb(NEW.normalizer_version) OR dep->>'hash' IS DISTINCT FROM normalizer_hash)
      OR expected_kind='admin' AND dep->'version' IS DISTINCT FROM coalesce(to_jsonb(NEW.admin_version),'null'::jsonb) THEN
      RAISE EXCEPTION 'Access dependency does not match its real proof' USING ERRCODE='23514', CONSTRAINT='entitlement_access_dependency_proof';
    END IF;
    IF expected_kind='admin' THEN
      IF NEW.admin_version IS NULL THEN
        IF licensed.status<>'review' OR manual.status IS DISTINCT FROM 'review' THEN
          RAISE EXCEPTION 'Unknown Admin cannot grant access' USING ERRCODE='23514', CONSTRAINT='entitlement_access_admin_unknown';
        END IF;
      ELSIF NEW.admin_version<>actual_admin_version OR dep->>'hash' IS DISTINCT FROM actual_admin_hash OR (NEW.admin_version=0 AND NEW.manual_definition_hash IS NOT NULL) THEN
        RAISE EXCEPTION 'Access depends on stale administrative history' USING ERRCODE='23514', CONSTRAINT='entitlement_access_admin_current';
      END IF;
    END IF;
    IF dep->'version'='null'::jsonb THEN
      IF (prior.entitlement_id IS NOT NULL AND mark IS DISTINCT FROM old_mark)
        OR (prior.entitlement_id IS NULL AND (mark->'version' IS DISTINCT FROM 'null'::jsonb OR mark->'hash' IS DISTINCT FROM 'null'::jsonb)) THEN
        RAISE EXCEPTION 'Unknown proof cannot erase its watermark' USING ERRCODE='23514', CONSTRAINT='entitlement_access_watermark';
      END IF;
    ELSE
      IF jsonb_typeof(dep->'version') IS DISTINCT FROM 'number' OR (dep->>'version' ~ '^(0|[1-9][0-9]{0,15})$') IS NOT TRUE
        OR (dep->>'version')::numeric>9007199254740991 OR mark->'version' IS DISTINCT FROM dep->'version' OR mark->'hash' IS DISTINCT FROM dep->'hash'
        OR (old_mark->'version' IS NOT NULL AND old_mark->'version'<>'null'::jsonb AND
          ((dep->>'version')::numeric<(old_mark->>'version')::numeric OR
            ((dep->>'version')::numeric=(old_mark->>'version')::numeric AND dep->'hash' IS DISTINCT FROM old_mark->'hash'))) THEN
        RAISE EXCEPTION 'Access proof regressed or changed at the same version' USING ERRCODE='23514', CONSTRAINT='entitlement_access_watermark';
      END IF;
    END IF;
  END LOOP;
  IF NEW.course_policy_version IS NULL AND licensed.interval_count>0 THEN
    RAISE EXCEPTION 'Positive licensed periods require the original course policy' USING ERRCODE='23514', CONSTRAINT='entitlement_access_course_policy';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER entitlement_access_snapshot_guard BEFORE INSERT OR UPDATE OR DELETE
  ON members.entitlement_access_snapshots FOR EACH ROW EXECUTE FUNCTION members.guard_entitlement_access_snapshot();
--> statement-breakpoint
CREATE FUNCTION members.guard_entitlement_access_head() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE snap members.entitlement_access_snapshots%ROWTYPE;
BEGIN
  IF TG_OP='DELETE' THEN
    IF NOT EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=OLD.account_id) THEN
      RAISE EXCEPTION 'Access projection deletion requires terminal account authority' USING ERRCODE='23514', CONSTRAINT='entitlement_access_head_retained';
    END IF;
    RETURN OLD;
  END IF;
  IF TG_OP='UPDATE' THEN
    IF to_jsonb(NEW)=to_jsonb(OLD) THEN RETURN OLD; END IF;
    IF NEW.entitlement_id<>OLD.entitlement_id OR NEW.account_id<>OLD.account_id OR NEW.product_id<>OLD.product_id
      OR NEW.source_kind<>OLD.source_kind OR NEW.source_id<>OLD.source_id OR NEW.original_snapshot_hash<>OLD.original_snapshot_hash
      OR NEW.contract_hash<>OLD.contract_hash OR NEW.binding_hash<>OLD.binding_hash OR NEW.created_at<>OLD.created_at
      OR NEW.revision<>OLD.revision+1 OR NEW.updated_at<OLD.updated_at THEN
      RAISE EXCEPTION 'Access identity or revision cannot move' USING ERRCODE='23514', CONSTRAINT='entitlement_access_head_sequence';
    END IF;
  ELSIF NEW.revision<>1 THEN
    RAISE EXCEPTION 'Initial access head must be one' USING ERRCODE='23514', CONSTRAINT='entitlement_access_head_sequence';
  END IF;
  SELECT * INTO snap FROM members.entitlement_access_snapshots WHERE entitlement_id=NEW.entitlement_id AND revision=NEW.revision;
  IF snap.entitlement_id IS NULL OR
    (to_jsonb(NEW)-array['created_at','updated_at']) IS DISTINCT FROM (to_jsonb(snap)-array['snapshot','recorded_at'])
    OR NEW.updated_at<>snap.recorded_at OR (TG_OP='INSERT' AND NEW.created_at<>snap.recorded_at) THEN
    RAISE EXCEPTION 'Access head must match its complete immutable snapshot' USING ERRCODE='23514', CONSTRAINT='entitlement_access_head_snapshot';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER entitlement_access_head_guard BEFORE INSERT OR UPDATE OR DELETE
  ON members.entitlement_access_heads FOR EACH ROW EXECUTE FUNCTION members.guard_entitlement_access_head();
--> statement-breakpoint
CREATE FUNCTION members.require_entitlement_access_head() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE head members.entitlement_access_heads%ROWTYPE;
BEGIN
  SELECT * INTO head FROM members.entitlement_access_heads WHERE entitlement_id=NEW.entitlement_id;
  IF EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=NEW.account_id) AND head.entitlement_id IS NULL THEN RETURN NULL; END IF;
  IF head.entitlement_id IS NULL OR head.account_id<>NEW.account_id OR head.revision<NEW.revision OR
    head.revision<>(SELECT max(revision) FROM members.entitlement_access_snapshots WHERE entitlement_id=NEW.entitlement_id) THEN
    RAISE EXCEPTION 'Access history cannot commit without its current head' USING ERRCODE='23514', CONSTRAINT='entitlement_access_head_required';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER entitlement_access_head_required AFTER INSERT
  ON members.entitlement_access_snapshots DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION members.require_entitlement_access_head();
--> statement-breakpoint
CREATE FUNCTION members.require_current_access_admin() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE projected bigint; current_version bigint; found_head boolean;
BEGIN
  SELECT admin_version,true INTO projected,found_head FROM members.entitlement_access_heads WHERE entitlement_id=NEW.entitlement_id;
  IF NOT coalesce(found_head,false) OR projected IS NULL THEN RETURN NULL; END IF;
  SELECT coalesce(max(resulting_version),0) INTO current_version FROM members.entitlement_admin_actions WHERE entitlement_id=NEW.entitlement_id;
  IF projected<>current_version THEN
    RAISE EXCEPTION 'Administrative mutation must reconcile its access projection' USING ERRCODE='23514', CONSTRAINT='entitlement_access_admin_reconciled';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER entitlement_access_admin_reconciled AFTER INSERT
  ON members.entitlement_admin_actions DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION members.require_current_access_admin();
