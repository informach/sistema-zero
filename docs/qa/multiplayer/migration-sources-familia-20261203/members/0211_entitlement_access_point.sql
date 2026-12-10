-- Current authenticated authority and the point examined in its windows are distinct clocks.
-- Notifications may examine an ended period using the currently reconciled original/audit.
-- No historical receipt is qualified here; there is no data update or positive legacy fallback.
CREATE FUNCTION members.projected_entitlement_access_at(_account_id uuid,_entitlement_id uuid,_as_of timestamptz,_point_at timestamptz)
RETURNS TABLE(classification text,status text,authority text,starts_at timestamptz,ends_at timestamptz,reason text)
LANGUAGE plpgsql STABLE ROWS 1 SET search_path=pg_catalog AS $$
DECLARE proof record; component record; licensed_key text; manual_key text; licensed_used boolean:=false; manual_used boolean:=false; key text; candidate record;
BEGIN
  SELECT * INTO proof FROM members.inspect_entitlement_access_authority(_account_id,_entitlement_id,_as_of);
  classification:=proof.classification; status:='review'; reason:=proof.reason;
  IF classification='invalid' THEN RETURN NEXT; RETURN; END IF;
  IF _point_at IS NULL OR NOT isfinite(_point_at) OR _point_at<'0100-01-01T00:00:00Z'::timestamptz
    OR _point_at>='10000-01-01T00:00:00Z'::timestamptz THEN
    classification:='invalid'; reason:='invalid-access-point'; RETURN NEXT; RETURN;
  END IF;
  IF classification IN ('missing','terminal') THEN status:='inactive'; RETURN NEXT; RETURN; END IF;
  IF classification NOT IN ('financial','independent') THEN RETURN NEXT; RETURN; END IF;
  licensed_key:=CASE WHEN proof.licensed_current AND proof.licensed_status='resolved' THEN proof.licensed_hash END;
  manual_key:=CASE WHEN proof.manual_current AND proof.manual_status='resolved' THEN proof.manual_hash END;
  SELECT * INTO component FROM members.entitlement_access_definition_component(ARRAY[licensed_key,manual_key],_point_at);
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
-- Keep the public current-window contract and one shared resolution implementation.
CREATE OR REPLACE FUNCTION members.projected_entitlement_access_window(_account_id uuid,_entitlement_id uuid,_at timestamptz)
RETURNS TABLE(classification text,status text,authority text,starts_at timestamptz,ends_at timestamptz,reason text)
LANGUAGE sql STABLE ROWS 1 SET search_path=pg_catalog AS $$
  SELECT * FROM members.projected_entitlement_access_at(_account_id,_entitlement_id,_at,_at);
$$;

--> statement-breakpoint
-- Continuous windows belong to an exact resource. A different combo item or the permanent
-- Mural visitor never extends a course. Unknown matching receipts are exposed to notification
-- callers via complete_proof, while an independently proved current grant remains usable.
CREATE FUNCTION members.resolve_projected_resource_access_at(_account_id uuid,_resource_type text,_resource_ref text,_product_id uuid,_master_type text,_as_of timestamptz,_point_at timestamptz)
RETURNS TABLE(status text,primary_entitlement_id uuid,starts_at timestamptz,ends_at timestamptz,reason text,complete_proof boolean)
LANGUAGE plpgsql STABLE ROWS 1 SET search_path=pg_catalog AS $$
DECLARE ids uuid[]; item_id uuid; proof record; point record; component record;
  keys text[]:=ARRAY[]::text[]; item_keys text[]; uncertain boolean:=false;
  chosen_id uuid; chosen_end timestamptz;
BEGIN
  status:='review'; complete_proof:=false;
  IF _as_of IS NULL OR NOT isfinite(_as_of) OR _as_of<'0100-01-01T00:00:00Z'::timestamptz OR _as_of>='10000-01-01T00:00:00Z'::timestamptz THEN
    reason:='invalid-access-clock'; RETURN NEXT; RETURN;
  END IF;
  IF _point_at IS NULL OR NOT isfinite(_point_at) OR _point_at<'0100-01-01T00:00:00Z'::timestamptz OR _point_at>='10000-01-01T00:00:00Z'::timestamptz THEN
    reason:='invalid-access-point'; RETURN NEXT; RETURN;
  END IF;
  IF _account_id IS NULL OR _resource_type IS NULL
    OR _resource_type NOT IN ('course','community','download','all_courses','all_kids_courses')
    OR (_resource_type IN ('course','community') AND (_resource_ref IS NULL OR length(_resource_ref) NOT BETWEEN 1 AND 4096 OR _product_id IS NOT NULL))
    OR (_resource_type='download' AND (_product_id IS NULL OR _resource_ref IS NOT NULL))
    OR (_resource_type IN ('all_courses','all_kids_courses') AND (_resource_ref IS NOT NULL OR _product_id IS NOT NULL))
    OR (_master_type IS NOT NULL AND (_resource_type<>'course' OR _master_type NOT IN ('all_courses','all_kids_courses'))) THEN
    reason:='invalid-resource-access-scope'; RETURN NEXT; RETURN;
  END IF;
  IF EXISTS(SELECT 1 FROM members.account_deletion_fences WHERE account_id=_account_id) THEN
    status:='inactive'; complete_proof:=true; reason:='account-deleted'; RETURN NEXT; RETURN;
  END IF;
  SELECT array_agg(candidate.id ORDER BY candidate.id) INTO ids FROM (
    SELECT e.id FROM members.entitlements e WHERE e.user_id=_account_id AND (
      (e.access_type=_resource_type::members.access_type AND (
        (_resource_type IN ('course','community') AND e.course_ref=_resource_ref)
        OR (_resource_type='download' AND e.product_id=_product_id)
        OR _resource_type IN ('all_courses','all_kids_courses')))
      OR (_resource_type='course' AND e.access_type=_master_type::members.access_type)) LIMIT 4097
  ) candidate;
  IF coalesce(cardinality(ids),0)=0 THEN status:='inactive'; complete_proof:=true; reason:='no-resource-entitlement'; RETURN NEXT; RETURN; END IF;
  IF cardinality(ids)>4096 THEN reason:='resource-access-budget'; RETURN NEXT; RETURN; END IF;
  FOREACH item_id IN ARRAY ids LOOP
    SELECT * INTO proof FROM members.inspect_entitlement_access_authority(_account_id,item_id,_as_of);
    IF proof.classification='terminal' THEN
      status:='inactive'; complete_proof:=true; reason:=proof.reason; RETURN NEXT; RETURN;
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
        WHERE i.definition_hash=key AND i.starts_at<=_point_at ORDER BY i.starts_at DESC LIMIT 1) current_period
      WHERE current_period.ends_at IS NULL OR current_period.ends_at>_point_at
      ORDER BY current_period.ends_at DESC NULLS FIRST,current_period.starts_at LIMIT 1;
    IF point.starts_at IS NOT NULL AND (chosen_id IS NULL OR
      (chosen_end IS NOT NULL AND (point.ends_at IS NULL OR point.ends_at>chosen_end))) THEN
      chosen_id:=item_id; chosen_end:=point.ends_at;
    END IF;
  END LOOP;
  IF chosen_id IS NULL THEN
    complete_proof:=NOT uncertain;
    status:=CASE WHEN uncertain THEN 'review' ELSE 'inactive' END;
    reason:=CASE WHEN uncertain THEN 'resource-access-proof-unavailable' ELSE 'outside-current-window' END;
    RETURN NEXT; RETURN;
  END IF;
  SELECT * INTO component FROM members.entitlement_access_definition_component(keys,_point_at);
  IF NOT component.complete OR component.starts_at IS NULL THEN
    reason:=coalesce(component.reason,'resource-access-window-unavailable'); RETURN NEXT; RETURN;
  END IF;
  status:='active'; complete_proof:=NOT uncertain; primary_entitlement_id:=chosen_id;
  starts_at:=component.starts_at; ends_at:=component.ends_at;
  RETURN NEXT;
END $$;
--> statement-breakpoint
-- Preserve the existing course API and its reason codes.
CREATE OR REPLACE FUNCTION members.resolve_projected_course_access(_account_id uuid,_course_ref text,_master_type text,_at timestamptz)
RETURNS TABLE(status text,primary_entitlement_id uuid,starts_at timestamptz,ends_at timestamptz,reason text)
LANGUAGE sql STABLE ROWS 1 SET search_path=pg_catalog AS $$
  SELECT w.status,w.primary_entitlement_id,w.starts_at,w.ends_at,
    CASE w.reason
      WHEN 'invalid-resource-access-scope' THEN 'invalid-course-access-scope'
      WHEN 'no-resource-entitlement' THEN 'no-course-entitlement'
      WHEN 'resource-access-budget' THEN 'course-access-budget'
      WHEN 'resource-access-proof-unavailable' THEN 'course-access-proof-unavailable'
      WHEN 'resource-access-window-unavailable' THEN 'course-access-window-unavailable'
      ELSE w.reason END
    FROM members.resolve_projected_resource_access_at(_account_id,'course',_course_ref,NULL,_master_type,_at,_at) w;
$$;
