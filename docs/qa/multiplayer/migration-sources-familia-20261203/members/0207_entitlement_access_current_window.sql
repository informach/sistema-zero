-- Immutable period data only. Hashes alone never identify a purchaser or grant permission.
CREATE FUNCTION members.entitlement_access_definition_component(_hashes text[],_at timestamptz)
RETURNS TABLE(complete boolean,starts_at timestamptz,ends_at timestamptz,reason text)
LANGUAGE plpgsql STABLE ROWS 1 SET search_path=pg_catalog AS $$
DECLARE keys text[]; requested_count integer; valid_count integer; key_count integer; key_index integer;
  candidate record; left_edge timestamptz; right_edge timestamptz; direction integer;
  front_start timestamptz[]; priority timestamptz[];
  heap integer[]; heap_size integer; position integer; child integer; swap integer; steps integer:=0;
BEGIN
  complete:=false;
  IF _at IS NULL OR NOT isfinite(_at) OR _at<'0100-01-01T00:00:00Z'::timestamptz OR _at>='10000-01-01T00:00:00Z'::timestamptz THEN
    reason:='invalid-access-clock'; RETURN NEXT; RETURN;
  END IF;
  IF coalesce(array_ndims(_hashes),1)<>1 OR coalesce(cardinality(_hashes),0)>8192
    OR coalesce(pg_column_size(_hashes),0)>1048576 THEN
    reason:='access-definition-budget'; RETURN NEXT; RETURN;
  END IF;
  SELECT array_agg(DISTINCT value ORDER BY value) INTO keys FROM unnest(_hashes) value WHERE value IS NOT NULL;
  requested_count:=coalesce(cardinality(keys),0);
  IF requested_count=0 THEN complete:=true; RETURN NEXT; RETURN; END IF;
  IF EXISTS(SELECT 1 FROM unnest(keys) value WHERE value !~ '^[a-f0-9]{64}$') THEN
    reason:='access-definition-unavailable'; RETURN NEXT; RETURN;
  END IF;
  SELECT count(*)::integer,array_agg(definition_hash ORDER BY definition_hash) FILTER(WHERE interval_count>0)
    INTO valid_count,keys FROM members.entitlement_access_definitions
    WHERE definition_hash=ANY(keys) AND sealed AND status='resolved' AND interval_count BETWEEN 0 AND 4096;
  IF valid_count<>requested_count THEN reason:='access-definition-unavailable'; RETURN NEXT; RETURN; END IF;
  key_count:=coalesce(cardinality(keys),0);
  IF key_count=0 THEN complete:=true; RETURN NEXT; RETURN; END IF;
  -- Current seeds all contain the queried point. Each definition needs one descending index lookup.
  FOR key_index IN 1..key_count LOOP
    SELECT i.starts_at,i.ends_at INTO candidate FROM members.entitlement_access_intervals i
      WHERE i.definition_hash=keys[key_index] AND i.starts_at<=_at ORDER BY i.starts_at DESC LIMIT 1;
    IF candidate.starts_at IS NOT NULL AND (candidate.ends_at IS NULL OR candidate.ends_at>_at) THEN
      steps:=steps+1;
      IF left_edge IS NULL THEN left_edge:=candidate.starts_at; right_edge:=candidate.ends_at;
      ELSE
        left_edge:=least(left_edge,candidate.starts_at);
        right_edge:=CASE WHEN right_edge IS NULL OR candidate.ends_at IS NULL THEN NULL ELSE greatest(right_edge,candidate.ends_at) END;
      END IF;
    END IF;
  END LOOP;
  IF left_edge IS NULL THEN complete:=true; RETURN NEXT; RETURN; END IF;
  -- Sweep left by latest previous end, then right by earliest next start.
  -- A boundary only moves outward; a consumed cursor never returns to an earlier interval.
  FOR direction IN 0..1 LOOP
    IF direction=1 AND right_edge IS NULL THEN CONTINUE; END IF;
    front_start:=array_fill(NULL::timestamptz,ARRAY[key_count]);
    priority:=array_fill(NULL::timestamptz,ARRAY[key_count]);
    FOR key_index IN 1..key_count LOOP
      IF direction=0 THEN
        SELECT i.starts_at,i.ends_at INTO candidate FROM members.entitlement_access_intervals i
          WHERE i.definition_hash=keys[key_index] AND i.starts_at<left_edge ORDER BY i.starts_at DESC LIMIT 1;
      ELSE
        SELECT i.starts_at,i.ends_at INTO candidate FROM members.entitlement_access_intervals i
          WHERE i.definition_hash=keys[key_index] AND i.starts_at<=right_edge ORDER BY i.starts_at DESC LIMIT 1;
        IF candidate.starts_at IS NULL OR (candidate.ends_at IS NOT NULL AND candidate.ends_at<=right_edge) THEN
          SELECT i.starts_at,i.ends_at INTO candidate FROM members.entitlement_access_intervals i
            WHERE i.definition_hash=keys[key_index] AND i.starts_at>right_edge ORDER BY i.starts_at LIMIT 1;
        END IF;
      END IF;
      IF candidate.starts_at IS NOT NULL THEN
        front_start[key_index]:=candidate.starts_at;
        priority[key_index]:=CASE WHEN direction=0 THEN coalesce(candidate.ends_at,'infinity'::timestamptz) ELSE candidate.starts_at END;
      END IF;
    END LOOP;
    -- A sorted cursor array is a valid initial heap. Only its root changes thereafter.
    SELECT coalesce(array_agg(k ORDER BY CASE WHEN direction=0 THEN priority[k] END DESC NULLS LAST,
      CASE WHEN direction=1 THEN priority[k] END NULLS LAST,k),ARRAY[]::integer[])
      INTO heap FROM generate_subscripts(front_start,1) positions(k) WHERE front_start[k] IS NOT NULL;
    heap_size:=cardinality(heap);
    WHILE heap_size>0 LOOP
      key_index:=heap[1];
      IF (direction=0 AND priority[key_index]<left_edge) OR (direction=1 AND priority[key_index]>right_edge) THEN EXIT; END IF;
      IF steps>=65536 THEN reason:='access-window-budget'; RETURN NEXT; RETURN; END IF;
      steps:=steps+1;
      IF direction=0 THEN
        IF front_start[key_index]<left_edge THEN left_edge:=front_start[key_index]; END IF;
        SELECT i.starts_at,i.ends_at INTO candidate FROM members.entitlement_access_intervals i
          WHERE i.definition_hash=keys[key_index] AND i.starts_at<left_edge ORDER BY i.starts_at DESC LIMIT 1;
      ELSE
        -- Jump over intervals already contained in an expanded component, rather than scan history.
        SELECT i.starts_at,i.ends_at INTO candidate FROM members.entitlement_access_intervals i
          WHERE i.definition_hash=keys[key_index] AND i.starts_at<=right_edge ORDER BY i.starts_at DESC LIMIT 1;
        IF candidate.starts_at IS NULL THEN reason:='access-window-data-unavailable'; RETURN NEXT; RETURN; END IF;
        IF candidate.ends_at IS NULL THEN right_edge:=NULL; EXIT; END IF;
        right_edge:=greatest(right_edge,candidate.ends_at);
        SELECT i.starts_at,i.ends_at INTO candidate FROM members.entitlement_access_intervals i
          WHERE i.definition_hash=keys[key_index] AND i.starts_at>candidate.starts_at ORDER BY i.starts_at LIMIT 1;
      END IF;
      IF candidate.starts_at IS NULL THEN heap[1]:=heap[heap_size]; heap_size:=heap_size-1;
      ELSE
        front_start[key_index]:=candidate.starts_at;
        priority[key_index]:=CASE WHEN direction=0 THEN coalesce(candidate.ends_at,'infinity'::timestamptz) ELSE candidate.starts_at END;
      END IF;
      position:=1;
      WHILE position*2<=heap_size LOOP
        child:=position*2;
        IF child+1<=heap_size AND ((direction=0 AND priority[heap[child+1]]>priority[heap[child]])
            OR (direction=1 AND priority[heap[child+1]]<priority[heap[child]])) THEN child:=child+1; END IF;
        IF (direction=0 AND priority[heap[position]]>=priority[heap[child]])
          OR (direction=1 AND priority[heap[position]]<=priority[heap[child]]) THEN EXIT; END IF;
        swap:=heap[position]; heap[position]:=heap[child]; heap[child]:=swap; position:=child;
      END LOOP;
    END LOOP;
  END LOOP;
  complete:=true; starts_at:=left_edge; ends_at:=right_edge; RETURN NEXT;
END $$;
--> statement-breakpoint
-- A current boolean needs only the last start in each proved definition, never the component walk.
CREATE FUNCTION members.projected_entitlement_access_active(_account_id uuid,_entitlement_id uuid,_at timestamptz)
RETURNS boolean LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
  SELECT EXISTS(SELECT 1 FROM members.inspect_entitlement_access_projection(_account_id,_entitlement_id,_at) p
    WHERE p.classification='financial' AND (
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
CREATE FUNCTION members.projected_entitlement_access_window(_account_id uuid,_entitlement_id uuid,_at timestamptz)
RETURNS TABLE(classification text,status text,authority text,starts_at timestamptz,ends_at timestamptz,reason text)
LANGUAGE plpgsql STABLE ROWS 1 SET search_path=pg_catalog AS $$
DECLARE proof record; component record; licensed_key text; manual_key text; licensed_used boolean:=false; manual_used boolean:=false; key text; candidate record;
BEGIN
  SELECT * INTO proof FROM members.inspect_entitlement_access_projection(_account_id,_entitlement_id,_at);
  classification:=proof.classification; status:='review'; reason:=proof.reason;
  IF classification IN ('missing','terminal') THEN status:='inactive'; RETURN NEXT; RETURN; END IF;
  IF classification<>'financial' THEN RETURN NEXT; RETURN; END IF;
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
  authority:=CASE WHEN licensed_used AND manual_used THEN 'licensed-and-manual' WHEN licensed_used THEN 'licensed' ELSE 'manual' END;
  RETURN NEXT;
END $$;
--> statement-breakpoint
ALTER FUNCTION members.inspect_entitlement_access_projection(uuid,uuid,timestamptz) ROWS 1;
