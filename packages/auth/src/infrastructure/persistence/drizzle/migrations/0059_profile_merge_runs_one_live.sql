-- Lote M do Sistema Zero Escola (08/12/2026): uma junção que prende o perfil por vez, nos DOIS papéis.
-- Os índices únicos parciais da 0058 cobrem um papel de cada vez (S num, F no outro); este gatilho
-- recusa um perfil que seja S de uma junção que prende e F de outra. Prendem: previewing, preview,
-- consented, running, reverting e failed (a volta que não terminou, até a equipe resolver). Só confere
-- quando a linha passa a prender (a inserção, ou de um estado terminal para um que prende, como a
-- volta pedida pela equipe): andar entre estados que prendem não muda os perfis presos. As travas são
-- as mesmas do código (`profile-merge:<perfil>`, em ordem de id), e quem começa ou pede a volta já as
-- tem antes de tocar a linha. Escrita à mão: o drizzle-kit não escreve gatilhos.
CREATE FUNCTION "auth"."profile_merge_runs_one_live"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  holding text[] := array['previewing','preview','consented','running','reverting','failed'];
BEGIN
  IF NOT (NEW.state = ANY (holding)) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE'
    AND OLD.state = ANY (holding)
    AND OLD.source_profile_id = NEW.source_profile_id
    AND OLD.target_profile_id = NEW.target_profile_id THEN
    RETURN NEW;
  END IF;
  PERFORM pg_advisory_xact_lock(
    hashtextextended('profile-merge:' || least(NEW.source_profile_id, NEW.target_profile_id)::text, 0)
  );
  PERFORM pg_advisory_xact_lock(
    hashtextextended('profile-merge:' || greatest(NEW.source_profile_id, NEW.target_profile_id)::text, 0)
  );
  IF EXISTS (
    SELECT 1
    FROM "auth"."profile_merge_runs" r
    WHERE r.id <> NEW.id
      AND r.state = ANY (holding)
      AND (
        r.source_profile_id IN (NEW.source_profile_id, NEW.target_profile_id)
        OR r.target_profile_id IN (NEW.source_profile_id, NEW.target_profile_id)
      )
  ) THEN
    RAISE EXCEPTION 'profile_merge_runs: o perfil já está noutra junção que o prende'
      USING ERRCODE = 'unique_violation', CONSTRAINT = 'profile_merge_runs_one_live';
  END IF;
  RETURN NEW;
END
$$;
--> statement-breakpoint
CREATE TRIGGER "profile_merge_runs_one_live"
  BEFORE INSERT OR UPDATE OF "state", "source_profile_id", "target_profile_id"
  ON "auth"."profile_merge_runs"
  FOR EACH ROW EXECUTE FUNCTION "auth"."profile_merge_runs_one_live"();
