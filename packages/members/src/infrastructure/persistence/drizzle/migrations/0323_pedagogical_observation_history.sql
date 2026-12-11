-- Corrections append a revision. Erasure still follows the qualified conversation cascade.
CREATE FUNCTION members.pedagogical_observation_no_update() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Pedagogical observations require an appended correction' USING ERRCODE = '23514';
END $$;
--> statement-breakpoint
CREATE TRIGGER pedagogical_observation_no_update BEFORE UPDATE ON members.pedagogical_observations
FOR EACH ROW EXECUTE FUNCTION members.pedagogical_observation_no_update();
