-- Tombstone mínimo permanente de geração factual; nenhum conteúdo ou credencial é armazenado.
-- Novo UUID/geração não pode ocupar a identidade anterior por UPDATE, DELETE ou TRUNCATE.
CREATE FUNCTION members.guard_creation_subject_generations() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path=pg_catalog AS $$
BEGIN
  IF TG_RELID <> 'members.creation_subject_generations'::regclass THEN
    RAISE EXCEPTION 'Creation generation relation is not registered' USING ERRCODE='23514';
  END IF;
  RAISE EXCEPTION 'Creation subject generation is immutable' USING ERRCODE='23514';
END $$;
--> statement-breakpoint
CREATE TRIGGER creation_subject_generations_immutable
  BEFORE UPDATE OR DELETE OR TRUNCATE ON members.creation_subject_generations
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creation_subject_generations();
