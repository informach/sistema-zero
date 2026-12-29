-- Jornada única (J1): a equivalência gravada é imutável também no banco, no padrão da 0231.
-- Corrigir uma prova exige uma migration explícita que retire esta trava.
CREATE FUNCTION members.guard_course_equivalences() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Course equivalences are immutable (Jornada única)' USING ERRCODE = '23514';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER course_equivalences_immutable
  BEFORE UPDATE OR DELETE OR TRUNCATE ON members.course_equivalences
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_course_equivalences();
--> statement-breakpoint
ALTER TABLE members.course_equivalences ENABLE ALWAYS TRIGGER course_equivalences_immutable;
