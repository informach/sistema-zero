-- Scaffold custom oficial. Inicializa somente modo legado; não pausa nem classifica obras.
INSERT INTO members.creation_source_controls (id, mode, version, operation_id)
VALUES ('creations', 'legacy', 0, NULL);
--> statement-breakpoint
CREATE FUNCTION members.guard_legacy_creation_source() RETURNS trigger
LANGUAGE plpgsql VOLATILE SET search_path = pg_catalog AS $$
DECLARE
  current_mode text;
BEGIN
  PERFORM pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations', 0));
  -- FOR SHARE faz uma transação RR anterior recusar estado de controle ultrapassado.
  SELECT mode INTO current_mode FROM members.creation_source_controls
  WHERE id = 'creations' FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE = 'PZ004', MESSAGE = 'Creation source control unavailable';
  END IF;
  IF current_mode IS DISTINCT FROM 'legacy' THEN
    RAISE EXCEPTION USING ERRCODE = 'PZ003', MESSAGE = 'Legacy creation source paused';
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER creations_source_guard BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE
ON members.creations FOR EACH STATEMENT EXECUTE FUNCTION members.guard_legacy_creation_source();
--> statement-breakpoint
CREATE TRIGGER creation_inventory_floors_source_guard BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE
ON members.creation_inventory_floors FOR EACH STATEMENT EXECUTE FUNCTION members.guard_legacy_creation_source();
--> statement-breakpoint
CREATE TRIGGER studio_sealed_heads_source_guard BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE
ON members.studio_sealed_heads FOR EACH STATEMENT EXECUTE FUNCTION members.guard_legacy_creation_source();
--> statement-breakpoint
CREATE TRIGGER studio_sealed_objects_source_guard BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE
ON members.studio_sealed_objects FOR EACH STATEMENT EXECUTE FUNCTION members.guard_legacy_creation_source();
--> statement-breakpoint
CREATE TRIGGER pinta_causal_units_source_guard BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE
ON members.pinta_causal_units FOR EACH STATEMENT EXECUTE FUNCTION members.guard_legacy_creation_source();
--> statement-breakpoint
CREATE TRIGGER pinta_causal_objects_source_guard BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE
ON members.pinta_causal_objects FOR EACH STATEMENT EXECUTE FUNCTION members.guard_legacy_creation_source();
