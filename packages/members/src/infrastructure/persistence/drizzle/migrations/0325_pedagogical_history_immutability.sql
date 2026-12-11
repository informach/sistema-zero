-- Corrections append a revision. Erasure still follows the qualified conversation cascade.
CREATE FUNCTION members.pedagogical_observation_no_update() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Pedagogical observations require an appended correction' USING ERRCODE = '23514';
END $$;
--> statement-breakpoint
CREATE TRIGGER pedagogical_observation_no_update BEFORE UPDATE ON members.pedagogical_observations
FOR EACH ROW EXECUTE FUNCTION members.pedagogical_observation_no_update();
--> statement-breakpoint
-- A saved fact keeps its original band and versions. Identity erasure may delete it.
CREATE FUNCTION members.pedagogical_creation_event_no_update() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Pedagogical event metadata is immutable' USING ERRCODE = '23514';
END $$;
--> statement-breakpoint
CREATE TRIGGER pedagogical_creation_event_no_update BEFORE UPDATE ON members.pedagogical_creation_events
FOR EACH ROW EXECUTE FUNCTION members.pedagogical_creation_event_no_update();
