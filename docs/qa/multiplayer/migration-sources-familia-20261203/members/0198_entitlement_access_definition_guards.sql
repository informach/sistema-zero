-- Shared period data is published only after exact canonical verification.
CREATE FUNCTION members.guard_entitlement_access_definition() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE actual_count integer; valid boolean; interval_body text; expected_body text;
BEGIN
  IF TG_OP='DELETE' THEN
    RAISE EXCEPTION 'Shared access definitions are immutable' USING ERRCODE='23514', CONSTRAINT='entitlement_access_definition_immutable';
  END IF;
  IF TG_OP='INSERT' THEN
    IF NEW.sealed THEN
      RAISE EXCEPTION 'A definition must be populated before sealing' USING ERRCODE='23514', CONSTRAINT='entitlement_access_definition_open';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.sealed OR NOT NEW.sealed OR (to_jsonb(NEW)-'sealed') IS DISTINCT FROM (to_jsonb(OLD)-'sealed') THEN
    RAISE EXCEPTION 'Only sealing an unchanged open definition is allowed' USING ERRCODE='23514', CONSTRAINT='entitlement_access_definition_immutable';
  END IF;
  -- One ordered scan at sealing, not one history scan per inserted interval.
  SELECT count(*)::integer,
    coalesce(bool_and(position=1 OR (previous_end IS NOT NULL AND previous_end<=starts_at)),true),
    coalesce(string_agg('{"endsAt":'||coalesce(to_json(to_char(ends_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))::text,'null')
      ||',"startsAt":'||to_json(to_char(starts_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))::text||'}',',' ORDER BY starts_at),'')
    INTO actual_count,valid,interval_body
    FROM (SELECT starts_at,ends_at,row_number() OVER (ORDER BY starts_at) AS position,
      lag(ends_at) OVER (ORDER BY starts_at) AS previous_end
      FROM members.entitlement_access_intervals WHERE definition_hash=NEW.definition_hash) periods;
  IF actual_count<>NEW.interval_count OR NOT valid OR (NEW.status='review' AND actual_count<>0) THEN
    RAISE EXCEPTION 'Access periods must be complete, ordered and disjoint' USING ERRCODE='23514', CONSTRAINT='entitlement_access_definition_periods';
  END IF;
  expected_body := '{"intervals":['||interval_body||']';
  IF NEW.status='review' THEN expected_body := expected_body||',"reason":'||to_json(NEW.reason)::text; END IF;
  expected_body := expected_body||',"status":'||to_json(NEW.status)::text||',"version":1}';
  IF NEW.body IS DISTINCT FROM expected_body OR NEW.definition_hash IS DISTINCT FROM
    encode(sha256(convert_to('["members.entitlement-access-definition",1,'||expected_body||']','UTF8')),'hex') THEN
    RAISE EXCEPTION 'Access definition does not match its canonical proof' USING ERRCODE='23514', CONSTRAINT='entitlement_access_definition_content';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER entitlement_access_definition_guard BEFORE INSERT OR UPDATE OR DELETE
  ON members.entitlement_access_definitions FOR EACH ROW EXECUTE FUNCTION members.guard_entitlement_access_definition();
--> statement-breakpoint
CREATE FUNCTION members.require_sealed_entitlement_access_definition() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS(SELECT 1 FROM members.entitlement_access_definitions WHERE definition_hash=NEW.definition_hash AND sealed) THEN
    RAISE EXCEPTION 'An incomplete definition cannot commit' USING ERRCODE='23514', CONSTRAINT='entitlement_access_definition_sealed';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER entitlement_access_definition_seal_required AFTER INSERT OR UPDATE
  ON members.entitlement_access_definitions DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION members.require_sealed_entitlement_access_definition();
--> statement-breakpoint
CREATE FUNCTION members.guard_entitlement_access_interval() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE is_sealed boolean;
BEGIN
  IF TG_OP<>'INSERT' THEN
    RAISE EXCEPTION 'Shared access periods are immutable' USING ERRCODE='23514', CONSTRAINT='entitlement_access_interval_immutable';
  END IF;
  SELECT sealed INTO is_sealed FROM members.entitlement_access_definitions WHERE definition_hash=NEW.definition_hash FOR UPDATE;
  IF is_sealed IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Periods require an open definition' USING ERRCODE='23514', CONSTRAINT='entitlement_access_interval_open';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER entitlement_access_interval_guard BEFORE INSERT OR UPDATE OR DELETE
  ON members.entitlement_access_intervals FOR EACH ROW EXECUTE FUNCTION members.guard_entitlement_access_interval();
