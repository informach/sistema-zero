-- Capacidade corrente, factual e imutável. Horas antigas não ganham disponibilidade presumida.
CREATE FUNCTION helpdesk.guard_team_week_capacity() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  observed_at timestamptz;
  factual_members jsonb;
BEGIN
  IF TG_OP <> 'INSERT' THEN
    RAISE EXCEPTION 'TEAM_WEEK_CAPACITY_IMMUTABLE' USING ERRCODE = '23514';
  END IF;
  LOCK TABLE helpdesk.team_members IN SHARE MODE;
  observed_at := clock_timestamp();
  IF NEW.week_start <> date_trunc('week', observed_at AT TIME ZONE 'America/Sao_Paulo')::date THEN
    RAISE EXCEPTION 'TEAM_WEEK_CAPACITY_CURRENT_WEEK_ONLY' USING ERRCODE = '23514';
  END IF;
  SELECT jsonb_agg(jsonb_build_object(
    'userId', user_id, 'name', name, 'plannedHours', planned_hours, 'reserveHours', reserve_hours
  ) ORDER BY user_id) INTO factual_members
  FROM helpdesk.team_members WHERE active;
  IF factual_members IS NULL OR NEW.members IS DISTINCT FROM factual_members THEN
    RAISE EXCEPTION 'TEAM_WEEK_CAPACITY_ROSTER_MISMATCH' USING ERRCODE = '23514';
  END IF;
  NEW.captured_at := observed_at;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER team_week_capacity_guard
BEFORE INSERT OR UPDATE OR DELETE ON helpdesk.team_week_capacity
FOR EACH ROW EXECUTE FUNCTION helpdesk.guard_team_week_capacity();
