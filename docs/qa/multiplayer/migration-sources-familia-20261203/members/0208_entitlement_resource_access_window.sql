-- Custom SQL migration file, put your code below! --
-- Resource-level union is distinct from any one original purchase receipt.
-- Only the currently proved branches enter this union, including future reservations.
CREATE FUNCTION members.resolve_projected_course_access(_account_id uuid,_course_ref text,_master_type text,_at timestamptz)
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
    SELECT * INTO proof FROM members.inspect_entitlement_access_projection(_account_id,item_id,_at);
    IF proof.classification='terminal' THEN
      status:='inactive'; reason:=proof.reason; RETURN NEXT; RETURN;
    END IF;
    IF proof.classification<>'financial' THEN uncertain:=true; CONTINUE; END IF;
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
