-- Jornada única (J3): a revisão 1 da fonte única é o currículo publicado hoje na Jornada Kids
-- (o curso Kids é o canônico: as cópias `-adulto` saíram dele). Sem política Kids publicada ou sem
-- currículo nela, nada é gravado; a primeira publicação com currículo cria a revisão 1.
-- O hash é o sha256 do `jsonb::text` normalizado pelo PostgreSQL, como na publicação.
INSERT INTO "members"."creator_journey_curriculum_revisions"
  ("version", "previous_version", "curriculum", "curriculum_hash", "kids_policy_version", "source")
SELECT 1, NULL, p."policy" -> 'curriculum',
  encode(sha256(convert_to((p."policy" -> 'curriculum')::text, 'UTF8')), 'hex'),
  p."version", 'backfill'
FROM "members"."kids_journey_policy" p
WHERE p."id" = 'kids'
  AND p."phase" = 'published'
  AND jsonb_typeof(p."policy" -> 'curriculum') = 'object'
  AND EXISTS (SELECT 1 FROM "members"."kids_journey_revisions" r WHERE r."version" = p."version")
  AND NOT EXISTS (SELECT 1 FROM "members"."creator_journey_curriculum_revisions");
--> statement-breakpoint
-- Revisão e recibo gravados não mudam, no padrão da 0231/0245. Corrigir exige migration explícita.
CREATE FUNCTION members.guard_creator_journey_curriculum() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Creator journey curriculum revisions and receipts are immutable (Jornada única)'
    USING ERRCODE = '23514';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER creator_journey_curriculum_revisions_immutable
  BEFORE UPDATE OR DELETE OR TRUNCATE ON members.creator_journey_curriculum_revisions
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creator_journey_curriculum();
--> statement-breakpoint
CREATE TRIGGER creator_journey_adult_syncs_immutable
  BEFORE UPDATE OR DELETE OR TRUNCATE ON members.creator_journey_adult_syncs
  FOR EACH STATEMENT EXECUTE FUNCTION members.guard_creator_journey_curriculum();
--> statement-breakpoint
ALTER TABLE members.creator_journey_curriculum_revisions
  ENABLE ALWAYS TRIGGER creator_journey_curriculum_revisions_immutable;
--> statement-breakpoint
ALTER TABLE members.creator_journey_adult_syncs
  ENABLE ALWAYS TRIGGER creator_journey_adult_syncs_immutable;
