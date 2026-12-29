-- Custom SQL migration file, put your code below! --
-- Native independent authority is an authenticated original command, not a fabricated financial source.
CREATE FUNCTION members.independent_entitlement_original_state(_item members.entitlements) RETURNS jsonb
LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
  SELECT jsonb_build_object('id',(_item).id,'version',(_item).version,'userId',(_item).user_id,
    'productId',(_item).product_id,'productKind',(_item).product_kind,'accessType',(_item).access_type,
    'courseRef',(_item).course_ref,'offerId',(_item).offer_id,'sourceKind',(_item).source_kind,
    'sourceId',(_item).source_id,'subscriptionId',(_item).subscription_id,'status',(_item).status,
    'grantedAt',to_char((_item).granted_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'expiresAt',to_char((_item).expires_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'revokedAt',to_char((_item).revoked_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'idempotencyKey',(_item).idempotency_key,
    'createdAt',to_char((_item).created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'updatedAt',to_char((_item).updated_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'snapshotHash',members.entitlement_access_digest((_item).snapshot));
$$;
--> statement-breakpoint
CREATE FUNCTION members.register_independent_entitlement_insert() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE ids jsonb;
BEGIN
  IF NEW.source_kind::text='manual' AND nullif(current_setting('members.independent_entitlement_origin',true),'') IS NOT NULL THEN
    ids:=coalesce(nullif(current_setting('members.independent_entitlement_inserted_ids',true),'')::jsonb,'[]'::jsonb);
    IF jsonb_typeof(ids) IS DISTINCT FROM 'array' OR jsonb_array_length(ids)>=130 THEN
      RAISE EXCEPTION 'Independent original insertion budget exceeded' USING ERRCODE='23514',CONSTRAINT='independent_original_budget';
    END IF;
    PERFORM set_config('members.independent_entitlement_inserted_ids',(ids||jsonb_build_array(NEW.id::text))::text,true);
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER independent_entitlement_insert AFTER INSERT ON members.entitlements
  FOR EACH ROW EXECUTE FUNCTION members.register_independent_entitlement_insert();
--> statement-breakpoint
CREATE FUNCTION members.guard_independent_entitlement_grant() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE item members.entitlements%ROWTYPE; origin jsonb; valid_origin boolean; inserted jsonb;
BEGIN
  IF TG_OP='DELETE' THEN
    IF NOT EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=OLD.account_id) THEN
      RAISE EXCEPTION 'Independent original retained until terminal deletion' USING ERRCODE='23514',CONSTRAINT='independent_original_retained';
    END IF;
    RETURN OLD;
  END IF;
  IF TG_OP='UPDATE' THEN RAISE EXCEPTION 'Independent original is immutable' USING ERRCODE='23514',CONSTRAINT='independent_original_immutable'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('members-account:'||NEW.account_id::text,0));
  SELECT * INTO item FROM members.entitlements WHERE id=NEW.entitlement_id AND user_id=NEW.account_id FOR UPDATE;
  inserted:=coalesce(nullif(current_setting('members.independent_entitlement_inserted_ids',true),'')::jsonb,'[]'::jsonb);
  IF NOT coalesce(inserted @> jsonb_build_array(NEW.entitlement_id::text),false) THEN
    RAISE EXCEPTION 'An existing row is not a new original command' USING ERRCODE='23514',CONSTRAINT='independent_original_new_insert';
  END IF;
  origin:=NEW.record->'origin';
  valid_origin:=jsonb_typeof(origin)='object' AND CASE origin->>'kind'
    WHEN 'admin' THEN origin-ARRAY['kind','actorId']='{}'::jsonb AND origin->>'actorId' ~ '^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$'
    WHEN 'internal-command' THEN origin-ARRAY['kind','deliveryId']='{}'::jsonb AND origin?'deliveryId' AND
      (jsonb_typeof(origin->'deliveryId')='string' AND length(origin->>'deliveryId') BETWEEN 1 AND 200)
    ELSE false END;
  IF item.id IS NULL OR item.source_kind::text<>'manual' OR item.subscription_id IS NOT NULL OR item.version<>0
    OR item.status::text<>'active' OR item.revoked_at IS NOT NULL OR item.created_at IS DISTINCT FROM item.granted_at
    OR item.updated_at IS DISTINCT FROM item.granted_at OR EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=NEW.account_id)
    OR item.snapshot?'schemaVersion' OR item.snapshot?'purchaseContract' OR octet_length(item.snapshot::text)>262144
    OR item.snapshot->>'productId' IS DISTINCT FROM item.product_id::text
    OR item.snapshot->>'accessType' IS DISTINCT FROM item.access_type::text OR item.snapshot->>'courseRef' IS DISTINCT FROM item.course_ref
    OR NEW.record-ARRAY['version','original','origin','recordedAt']<>'{}'::jsonb
    OR NEW.record->'original' IS DISTINCT FROM members.independent_entitlement_original_state(item)
    OR NEW.record->>'recordedAt' IS DISTINCT FROM to_char(NEW.recorded_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
    OR NEW.recorded_at<item.granted_at OR NOT coalesce(valid_origin,false)
    OR origin IS DISTINCT FROM nullif(current_setting('members.independent_entitlement_origin',true),'')::jsonb
    OR NEW.record_hash IS DISTINCT FROM members.entitlement_access_digest(jsonb_build_array('members.independent-entitlement-grant',1,NEW.record))
    OR EXISTS(SELECT 1 FROM members.entitlement_access_heads WHERE entitlement_id=NEW.entitlement_id) THEN
    RAISE EXCEPTION 'Independent original command does not match its new owned row' USING ERRCODE='23514',CONSTRAINT='independent_original_binding';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER independent_entitlement_grant_guard BEFORE INSERT OR UPDATE OR DELETE ON members.independent_entitlement_grants
  FOR EACH ROW EXECUTE FUNCTION members.guard_independent_entitlement_grant();
--> statement-breakpoint
CREATE FUNCTION members.guard_independent_entitlement_access() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE item members.entitlements%ROWTYPE; original members.independent_entitlement_grants%ROWTYPE;
  action members.entitlement_admin_actions%ROWTYPE; definition members.entitlement_access_definitions%ROWTYPE;
  normalizer text; count_actions integer; mutable text[]:=ARRAY['version','status','expiresAt','revokedAt','updatedAt'];
  expected_version integer; expected_status text; expected_expiry timestamptz; expected_revoked timestamptz;
  physical_current boolean; first_period record; last_period record; permission_limit timestamptz; original_expiry timestamptz;
BEGIN
  IF TG_OP='DELETE' THEN
    IF NOT EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=OLD.account_id) THEN
      RAISE EXCEPTION 'Independent access requires terminal deletion' USING ERRCODE='23514',CONSTRAINT='independent_access_retained';
    END IF;
    RETURN OLD;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('members-account:'||NEW.account_id::text,0));
  SELECT * INTO item FROM members.entitlements WHERE id=NEW.entitlement_id AND user_id=NEW.account_id FOR UPDATE;
  SELECT * INTO original FROM members.independent_entitlement_grants WHERE entitlement_id=NEW.entitlement_id AND account_id=NEW.account_id;
  SELECT * INTO definition FROM members.entitlement_access_definitions WHERE definition_hash=NEW.definition_hash;
  SELECT * INTO action FROM members.entitlement_admin_actions WHERE entitlement_id=NEW.entitlement_id ORDER BY resulting_version DESC LIMIT 1;
  SELECT count(*) INTO count_actions FROM (SELECT 1 FROM members.entitlement_admin_actions WHERE entitlement_id=NEW.entitlement_id LIMIT 4097) bounded;
  normalizer:=members.entitlement_access_digest('["members.independent-entitlement-access",1,"authenticated-original-grant","complete-owned-admin-timeline","natural-expiry-only-cas-gaps","no-hosting"]'::jsonb);
  IF item.id IS NULL OR original.entitlement_id IS NULL OR NEW.grant_hash IS DISTINCT FROM original.record_hash
    OR (original.record->'original')-mutable IS DISTINCT FROM members.independent_entitlement_original_state(item)-mutable
    OR EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=NEW.account_id)
    OR NEW.normalizer_version<>1 OR NEW.normalizer_hash IS DISTINCT FROM normalizer
    OR nullif(current_setting('members.independent_entitlement_normalizer',true),'') IS DISTINCT FROM normalizer
    OR NOT coalesce(definition.sealed,false) OR NEW.normalized_at<original.recorded_at OR NEW.normalized_at<item.updated_at
    OR ROW(NEW.entitlement_version,NEW.status,NEW.expires_at,NEW.revoked_at) IS DISTINCT FROM ROW(item.version,item.status::text,item.expires_at,item.revoked_at)
    OR NEW.admin_version IS DISTINCT FROM coalesce(action.resulting_version,0) OR count_actions>4096
    OR (action.id IS NOT NULL AND (action.record_version<>2 OR action.resulting_version>item.version OR action.effective_at>NEW.normalized_at
      OR ROW(action.owner_id,action.product_id,action.source_kind,action.source_id,action.snapshot_hash)
        IS DISTINCT FROM ROW(item.user_id,item.product_id,item.source_kind::text,item.source_id,original.record->'original'->>'snapshotHash')))
    THEN RAISE EXCEPTION 'Independent access does not match current original and audit' USING ERRCODE='23514',CONSTRAINT='independent_access_binding'; END IF;
  original_expiry:=(original.record->'original'->>'expiresAt')::timestamptz;
  IF action.id IS NULL THEN expected_version:=0; expected_status:='active'; expected_expiry:=original_expiry; expected_revoked:=NULL;
  ELSE expected_version:=action.resulting_version; expected_status:=action.resulting_status;
    expected_expiry:=action.resulting_expires_at; expected_revoked:=action.resulting_revoked_at; END IF;
  physical_current:=ROW(item.version,item.status::text,item.expires_at,item.revoked_at)
    IS NOT DISTINCT FROM ROW(expected_version,expected_status,expected_expiry,expected_revoked);
  IF NOT physical_current THEN physical_current:=expected_status='active' AND item.status::text='expired'
    AND item.version::bigint=expected_version::bigint+1 AND expected_expiry IS NOT NULL AND expected_expiry<=NEW.normalized_at
    AND item.expires_at IS NOT DISTINCT FROM expected_expiry AND item.revoked_at IS NOT DISTINCT FROM expected_revoked; END IF;
  IF NOT coalesce(physical_current,false) THEN
    RAISE EXCEPTION 'Independent physical CAS lacks its original or Admin authority' USING ERRCODE='23514',CONSTRAINT='independent_access_physical_authority';
  END IF;
  SELECT starts_at,ends_at INTO first_period FROM members.entitlement_access_intervals WHERE definition_hash=NEW.definition_hash ORDER BY starts_at LIMIT 1;
  SELECT starts_at,ends_at INTO last_period FROM members.entitlement_access_intervals WHERE definition_hash=NEW.definition_hash ORDER BY starts_at DESC LIMIT 1;
  IF action.id IS NULL AND (definition.status<>'resolved' OR
    ((original_expiry IS NULL OR original_expiry>item.granted_at) AND (definition.interval_count<>1 OR
      ROW(first_period.starts_at,first_period.ends_at) IS DISTINCT FROM ROW(item.granted_at,original_expiry))) OR
    (original_expiry<=item.granted_at AND definition.interval_count<>0)) THEN
    RAISE EXCEPTION 'Independent initial periods must match the actual original term' USING ERRCODE='23514',CONSTRAINT='independent_access_original_period';
  END IF;
  permission_limit:=CASE WHEN item.status::text='revoked' THEN item.revoked_at ELSE item.expires_at END;
  IF item.status::text='expired' AND action.id IS NOT NULL AND action.action='expire' THEN
    permission_limit:=least(coalesce(permission_limit,action.effective_at),action.effective_at);
  END IF;
  IF (item.status::text='revoked' AND item.revoked_at IS NULL) OR (first_period.starts_at IS NOT NULL AND (
    first_period.starts_at<item.granted_at OR (permission_limit IS NOT NULL AND
      (last_period.ends_at IS NULL OR last_period.ends_at>permission_limit)))) THEN
    RAISE EXCEPTION 'Independent periods exceed their original or current authority' USING ERRCODE='23514',CONSTRAINT='independent_access_period_bound';
  END IF;
  IF TG_OP='UPDATE' AND (ROW(NEW.entitlement_id,NEW.account_id,NEW.grant_hash) IS DISTINCT FROM ROW(OLD.entitlement_id,OLD.account_id,OLD.grant_hash)
    OR NEW.admin_version<OLD.admin_version OR NEW.entitlement_version<OLD.entitlement_version OR NEW.normalized_at<OLD.normalized_at
    OR (ROW(NEW.admin_version,NEW.normalizer_version,NEW.normalizer_hash) IS NOT DISTINCT FROM ROW(OLD.admin_version,OLD.normalizer_version,OLD.normalizer_hash)
      AND NEW.definition_hash IS DISTINCT FROM OLD.definition_hash)) THEN
    RAISE EXCEPTION 'Independent access cannot change authority without its actual dependency' USING ERRCODE='23514',CONSTRAINT='independent_access_regression';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER independent_entitlement_access_guard BEFORE INSERT OR UPDATE OR DELETE ON members.independent_entitlement_access_heads
  FOR EACH ROW EXECUTE FUNCTION members.guard_independent_entitlement_access();
--> statement-breakpoint
CREATE FUNCTION members.require_independent_entitlement_access() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE identity uuid; item members.entitlements%ROWTYPE; original members.independent_entitlement_grants%ROWTYPE;
  head members.independent_entitlement_access_heads%ROWTYPE; inserted jsonb; physical_natural boolean;
BEGIN
  IF TG_TABLE_NAME='entitlements' THEN identity:=NEW.id; ELSE identity:=NEW.entitlement_id; END IF;
  SELECT * INTO item FROM members.entitlements WHERE id=identity;
  SELECT * INTO original FROM members.independent_entitlement_grants WHERE entitlement_id=identity;
  inserted:=coalesce(nullif(current_setting('members.independent_entitlement_inserted_ids',true),'')::jsonb,'[]'::jsonb);
  IF original.entitlement_id IS NULL AND NOT coalesce(inserted @> jsonb_build_array(identity::text),false) THEN RETURN NULL; END IF;
  IF item.id IS NULL AND EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=original.account_id) THEN RETURN NULL; END IF;
  SELECT * INTO head FROM members.independent_entitlement_access_heads WHERE entitlement_id=identity;
  physical_natural:=head.status='active' AND item.status::text='expired' AND item.version::bigint=head.entitlement_version::bigint+1
    AND head.expires_at IS NOT NULL AND head.expires_at<=clock_timestamp()
    AND item.expires_at IS NOT DISTINCT FROM head.expires_at AND item.revoked_at IS NOT DISTINCT FROM head.revoked_at;
  IF item.id IS NULL OR original.entitlement_id IS NULL OR head.entitlement_id IS NULL
    OR original.account_id IS DISTINCT FROM item.user_id OR head.account_id IS DISTINCT FROM item.user_id
    OR head.grant_hash IS DISTINCT FROM original.record_hash OR (NOT coalesce(physical_natural,false) AND
      ROW(head.entitlement_version,head.status,head.expires_at,head.revoked_at) IS DISTINCT FROM ROW(item.version,item.status::text,item.expires_at,item.revoked_at))
    OR head.admin_version IS DISTINCT FROM coalesce((SELECT max(resulting_version) FROM members.entitlement_admin_actions WHERE entitlement_id=identity),0)
    OR (original.record->'original')-ARRAY['version','status','expiresAt','revokedAt','updatedAt'] IS DISTINCT FROM
      members.independent_entitlement_original_state(item)-ARRAY['version','status','expiresAt','revokedAt','updatedAt'] THEN
    RAISE EXCEPTION 'Independent grant and current access must commit together' USING ERRCODE='23514',CONSTRAINT='independent_access_required';
  END IF;
  IF original.record->'origin'->>'kind'='internal-command' AND NOT EXISTS(
    SELECT 1 FROM members.processed_webhooks WHERE delivery_id=original.record->'origin'->>'deliveryId'
      AND event_name='grant-manual.independent') THEN
    RAISE EXCEPTION 'Independent command and dedupe must commit together' USING ERRCODE='23514',CONSTRAINT='independent_delivery_required';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER independent_entitlement_completion AFTER INSERT OR UPDATE ON members.entitlements
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION members.require_independent_entitlement_access();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER independent_original_completion AFTER INSERT ON members.independent_entitlement_grants
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION members.require_independent_entitlement_access();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER independent_access_completion AFTER INSERT OR UPDATE ON members.independent_entitlement_access_heads
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION members.require_independent_entitlement_access();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER independent_admin_completion AFTER INSERT OR UPDATE ON members.entitlement_admin_actions
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION members.require_independent_entitlement_access();
--> statement-breakpoint
-- Read only immutable identity metadata. The original snapshot is protected by the write fence;
-- do not decompress and rehash its JSON on every permission check.
CREATE FUNCTION members.independent_entitlement_identity(_item members.entitlements) RETURNS jsonb
LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
  SELECT jsonb_build_object('id',(_item).id,'userId',(_item).user_id,'productId',(_item).product_id,
    'productKind',(_item).product_kind,'accessType',(_item).access_type,'courseRef',(_item).course_ref,
    'offerId',(_item).offer_id,'sourceKind',(_item).source_kind,'sourceId',(_item).source_id,
    'subscriptionId',(_item).subscription_id,'idempotencyKey',(_item).idempotency_key,
    'grantedAt',to_char((_item).granted_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'createdAt',to_char((_item).created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
$$;
--> statement-breakpoint
CREATE FUNCTION members.inspect_entitlement_access_authority(_account_id uuid,_entitlement_id uuid,_as_of timestamptz)
RETURNS TABLE(classification text,licensed_hash text,licensed_status text,licensed_current boolean,
  manual_hash text,manual_status text,manual_current boolean,reason text)
LANGUAGE plpgsql STABLE ROWS 1 SET search_path=pg_catalog AS $$
DECLARE item members.entitlements%ROWTYPE; original members.independent_entitlement_grants%ROWTYPE;
  head members.independent_entitlement_access_heads%ROWTYPE; definition members.entitlement_access_definitions%ROWTYPE;
  action members.entitlement_admin_actions%ROWTYPE; normalizer text; physical_current boolean;
BEGIN
  SELECT * INTO original FROM members.independent_entitlement_grants WHERE entitlement_id=_entitlement_id AND account_id=_account_id;
  IF original.entitlement_id IS NULL THEN
    RETURN QUERY SELECT * FROM members.inspect_entitlement_access_projection(_account_id,_entitlement_id,_as_of); RETURN;
  END IF;
  classification:='independent'; licensed_status:='none'; licensed_current:=true;
  manual_status:='review'; manual_current:=false; reason:='independent-access-unavailable';
  IF _as_of IS NULL OR NOT isfinite(_as_of) OR _as_of<'0100-01-01T00:00:00Z'::timestamptz OR _as_of>='10000-01-01T00:00:00Z'::timestamptz THEN
    classification:='invalid'; licensed_current:=false; licensed_status:='none'; manual_status:='none'; reason:='invalid-access-clock'; RETURN NEXT; RETURN;
  END IF;
  SELECT * INTO item FROM members.entitlements WHERE id=_entitlement_id AND user_id=_account_id;
  IF item.id IS NULL THEN classification:='missing'; licensed_current:=false; manual_status:='none'; reason:='entitlement-not-found'; RETURN NEXT; RETURN; END IF;
  IF EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=_account_id) THEN
    classification:='terminal'; licensed_current:=false; manual_status:='none'; reason:='account-deleted'; RETURN NEXT; RETURN;
  END IF;
  SELECT * INTO head FROM members.independent_entitlement_access_heads WHERE entitlement_id=_entitlement_id;
  normalizer:=members.entitlement_access_digest('["members.independent-entitlement-access",1,"authenticated-original-grant","complete-owned-admin-timeline","natural-expiry-only-cas-gaps","no-hosting"]'::jsonb);
  IF head.entitlement_id IS NULL OR head.account_id<>_account_id OR head.grant_hash<>original.record_hash
    OR head.normalizer_version<>1 OR head.normalizer_hash<>normalizer OR original.record->'version'<>'1'::jsonb
    OR (original.record->'original')-ARRAY['version','status','expiresAt','revokedAt','updatedAt','snapshotHash']
      IS DISTINCT FROM members.independent_entitlement_identity(item)
    OR head.normalized_at<original.recorded_at OR head.normalized_at>_as_of OR original.recorded_at>_as_of THEN RETURN NEXT; RETURN; END IF;
  physical_current:=ROW(head.entitlement_version,head.status,head.expires_at,head.revoked_at)
    IS NOT DISTINCT FROM ROW(item.version,item.status::text,item.expires_at,item.revoked_at);
  IF NOT physical_current THEN physical_current:=head.status='active' AND item.status::text='expired'
    AND item.version::bigint=head.entitlement_version::bigint+1 AND head.expires_at IS NOT NULL AND head.expires_at<=_as_of
    AND item.expires_at IS NOT DISTINCT FROM head.expires_at AND item.revoked_at IS NOT DISTINCT FROM head.revoked_at; END IF;
  IF NOT coalesce(physical_current,false) THEN reason:='independent-reconciliation-unavailable'; RETURN NEXT; RETURN; END IF;
  SELECT * INTO action FROM members.entitlement_admin_actions WHERE entitlement_id=item.id ORDER BY resulting_version DESC LIMIT 1;
  IF head.admin_version IS DISTINCT FROM coalesce(action.resulting_version,0) OR (action.id IS NOT NULL AND (
    action.record_version<>2 OR action.resulting_version>item.version OR action.effective_at>_as_of OR
    ROW(action.owner_id,action.product_id,action.source_kind,action.source_id,action.snapshot_hash)
      IS DISTINCT FROM ROW(item.user_id,item.product_id,item.source_kind::text,item.source_id,original.record->'original'->>'snapshotHash'))) THEN
    reason:='independent-admin-proof-unavailable'; RETURN NEXT; RETURN;
  END IF;
  SELECT * INTO definition FROM members.entitlement_access_definitions WHERE definition_hash=head.definition_hash;
  IF NOT coalesce(definition.sealed,false) THEN RETURN NEXT; RETURN; END IF;
  manual_hash:=definition.definition_hash; manual_status:=definition.status; manual_current:=true;
  reason:=CASE WHEN definition.status='review' THEN coalesce(definition.reason,'independent-proof-unavailable') ELSE NULL END;
  RETURN NEXT;
END $$;

--> statement-breakpoint
CREATE OR REPLACE FUNCTION members.projected_entitlement_access_active(_account_id uuid,_entitlement_id uuid,_at timestamptz)
RETURNS boolean LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
  SELECT EXISTS(SELECT 1 FROM members.inspect_entitlement_access_authority(_account_id,_entitlement_id,_at) p
    WHERE p.classification IN ('financial','independent') AND (
      (p.licensed_current AND p.licensed_status='resolved' AND EXISTS(
        SELECT 1 FROM (SELECT i.ends_at FROM members.entitlement_access_intervals i
          WHERE i.definition_hash=p.licensed_hash AND i.starts_at<=_at ORDER BY i.starts_at DESC LIMIT 1) point
        WHERE point.ends_at IS NULL OR point.ends_at>_at)) OR
      (p.manual_current AND p.manual_status='resolved' AND EXISTS(
        SELECT 1 FROM (SELECT i.ends_at FROM members.entitlement_access_intervals i
          WHERE i.definition_hash=p.manual_hash AND i.starts_at<=_at ORDER BY i.starts_at DESC LIMIT 1) point
        WHERE point.ends_at IS NULL OR point.ends_at>_at))));
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION members.projected_entitlement_access_window(_account_id uuid,_entitlement_id uuid,_at timestamptz)
RETURNS TABLE(classification text,status text,authority text,starts_at timestamptz,ends_at timestamptz,reason text)
LANGUAGE plpgsql STABLE ROWS 1 SET search_path=pg_catalog AS $$
DECLARE proof record; component record; licensed_key text; manual_key text; licensed_used boolean:=false; manual_used boolean:=false; key text; candidate record;
BEGIN
  SELECT * INTO proof FROM members.inspect_entitlement_access_authority(_account_id,_entitlement_id,_at);
  classification:=proof.classification; status:='review'; reason:=proof.reason;
  IF classification IN ('missing','terminal') THEN status:='inactive'; RETURN NEXT; RETURN; END IF;
  IF classification NOT IN ('financial','independent') THEN RETURN NEXT; RETURN; END IF;
  licensed_key:=CASE WHEN proof.licensed_current AND proof.licensed_status='resolved' THEN proof.licensed_hash END;
  manual_key:=CASE WHEN proof.manual_current AND proof.manual_status='resolved' THEN proof.manual_hash END;
  SELECT * INTO component FROM members.entitlement_access_definition_component(ARRAY[licensed_key,manual_key],_at);
  IF NOT component.complete THEN reason:=component.reason; RETURN NEXT; RETURN; END IF;
  IF component.starts_at IS NULL THEN
    IF NOT proof.licensed_current OR proof.licensed_status='review' OR NOT proof.manual_current OR proof.manual_status='review' THEN
      reason:=coalesce(proof.reason,'access-proof-unavailable');
    ELSE status:='inactive'; reason:='outside-current-window'; END IF;
    RETURN NEXT; RETURN;
  END IF;
  -- Determine which proved data participates in the component, including a bridge outside the point.
  FOREACH key IN ARRAY ARRAY[licensed_key,manual_key] LOOP
    IF key IS NULL THEN CONTINUE; END IF;
    IF component.ends_at IS NULL THEN
      SELECT i.starts_at,i.ends_at INTO candidate FROM members.entitlement_access_intervals i
        WHERE i.definition_hash=key ORDER BY i.starts_at DESC LIMIT 1;
    ELSE
      SELECT i.starts_at,i.ends_at INTO candidate FROM members.entitlement_access_intervals i
        WHERE i.definition_hash=key AND i.starts_at<=component.ends_at ORDER BY i.starts_at DESC LIMIT 1;
    END IF;
    IF candidate.starts_at IS NOT NULL AND (candidate.ends_at IS NULL OR candidate.ends_at>=component.starts_at) THEN
      IF key=licensed_key THEN licensed_used:=true; END IF;
      IF key=manual_key THEN manual_used:=true; END IF;
    END IF;
  END LOOP;
  IF NOT licensed_used AND NOT manual_used THEN reason:='access-window-provenance-unavailable'; RETURN NEXT; RETURN; END IF;
  status:='active'; starts_at:=component.starts_at; ends_at:=component.ends_at; reason:=NULL;
  authority:=CASE WHEN classification='independent' THEN 'independent' WHEN licensed_used AND manual_used THEN 'licensed-and-manual' WHEN licensed_used THEN 'licensed' ELSE 'manual' END;
  RETURN NEXT;
END $$;

--> statement-breakpoint
-- Custom SQL migration file, put your code below! --
-- Resource-level union is distinct from any one original purchase receipt.
-- Only the currently proved branches enter this union, including future reservations.
CREATE OR REPLACE FUNCTION members.resolve_projected_course_access(_account_id uuid,_course_ref text,_master_type text,_at timestamptz)
RETURNS TABLE(status text,primary_entitlement_id uuid,starts_at timestamptz,ends_at timestamptz,reason text)
LANGUAGE plpgsql STABLE ROWS 1 SET search_path=pg_catalog AS $$
DECLARE ids uuid[]; item_id uuid; proof record; point record; component record;
  keys text[]:=ARRAY[]::text[]; item_keys text[]; uncertain boolean:=false;
  chosen_id uuid; chosen_end timestamptz;
BEGIN
  status:='review';
  IF _at IS NULL OR NOT isfinite(_at) OR _at<'0100-01-01T00:00:00Z'::timestamptz OR _at>='10000-01-01T00:00:00Z'::timestamptz THEN
    reason:='invalid-access-clock'; RETURN NEXT; RETURN;
  END IF;
  IF _account_id IS NULL OR _course_ref IS NULL OR length(_course_ref) NOT BETWEEN 1 AND 4096
    OR (_master_type IS NOT NULL AND _master_type NOT IN ('all_courses','all_kids_courses')) THEN
    reason:='invalid-course-access-scope'; RETURN NEXT; RETURN;
  END IF;
  IF EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=_account_id) THEN
    status:='inactive'; reason:='account-deleted'; RETURN NEXT; RETURN;
  END IF;
  SELECT array_agg(candidate.id ORDER BY candidate.id) INTO ids FROM (
    SELECT e.id FROM members.entitlements e WHERE e.user_id=_account_id AND (
      (e.access_type='course' AND e.course_ref=_course_ref) OR e.access_type=_master_type::members.access_type) LIMIT 4097
  ) candidate;
  IF coalesce(cardinality(ids),0)=0 THEN status:='inactive'; reason:='no-course-entitlement'; RETURN NEXT; RETURN; END IF;
  IF cardinality(ids)>4096 THEN reason:='course-access-budget'; RETURN NEXT; RETURN; END IF;
  FOREACH item_id IN ARRAY ids LOOP
    SELECT * INTO proof FROM members.inspect_entitlement_access_authority(_account_id,item_id,_at);
    IF proof.classification='terminal' THEN
      status:='inactive'; reason:=proof.reason; RETURN NEXT; RETURN;
    END IF;
    IF proof.classification NOT IN ('financial','independent') THEN uncertain:=true; CONTINUE; END IF;
    IF NOT proof.licensed_current OR proof.licensed_status='review' OR NOT proof.manual_current OR proof.manual_status='review' THEN uncertain:=true; END IF;
    item_keys:=array_remove(ARRAY[
      CASE WHEN proof.licensed_current AND proof.licensed_status='resolved' THEN proof.licensed_hash END,
      CASE WHEN proof.manual_current AND proof.manual_status='resolved' THEN proof.manual_hash END
    ],NULL);
    keys:=keys||item_keys;
    SELECT current_period.starts_at,current_period.ends_at INTO point FROM unnest(item_keys) key
      CROSS JOIN LATERAL (SELECT i.starts_at,i.ends_at FROM members.entitlement_access_intervals i
        WHERE i.definition_hash=key AND i.starts_at<=_at ORDER BY i.starts_at DESC LIMIT 1) current_period
      WHERE current_period.ends_at IS NULL OR current_period.ends_at>_at
      ORDER BY current_period.ends_at DESC NULLS FIRST,current_period.starts_at LIMIT 1;
    IF point.starts_at IS NOT NULL AND (chosen_id IS NULL OR
      (chosen_end IS NOT NULL AND (point.ends_at IS NULL OR point.ends_at>chosen_end))) THEN
      chosen_id:=item_id; chosen_end:=point.ends_at;
    END IF;
  END LOOP;
  IF chosen_id IS NULL THEN
    status:=CASE WHEN uncertain THEN 'review' ELSE 'inactive' END;
    reason:=CASE WHEN uncertain THEN 'course-access-proof-unavailable' ELSE 'outside-current-window' END;
    RETURN NEXT; RETURN;
  END IF;
  SELECT * INTO component FROM members.entitlement_access_definition_component(keys,_at);
  IF NOT component.complete OR component.starts_at IS NULL THEN
    reason:=coalesce(component.reason,'course-access-window-unavailable'); RETURN NEXT; RETURN;
  END IF;
  status:='active'; primary_entitlement_id:=chosen_id;
  starts_at:=component.starts_at; ends_at:=component.ends_at;
  RETURN NEXT;
END $$;
