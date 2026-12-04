-- Jornada única (J4): distribuição explícita de cada curso (ver domain/course/course-distribution.ts).
-- 1. Curso específico de um aplicativo, pelo público e pelo tipo de aluno: Kids com criança vai
--    para o Kids; o resto (adulto, curso para pais) vai para o Família.
UPDATE "members"."courses"
SET "destination" = CASE WHEN "audience" = 'kids' AND "learner" = 'child' THEN 'kids' ELSE 'familia' END
WHERE "origin" = 'app_specific' AND "destination" IS NULL;
--> statement-breakpoint
-- 2. A regra única da Jornada compartilhada. Roda aqui (preenchimento), depois de cada publicação
--    da Jornada e a cada equivalência gravada. Só promove (`app_specific` → Jornada): curso que sai
--    do currículo continua da Jornada até a decisão editorial (J6).
--    - Jornada compartilhada: curso Kids com criança citado na revisão atual do currículo (fonte
--      única, J3), canônico de equivalência provada (J1) ou gerado pelo seed da Jornada (o clone de
--      um curso do seed leva `clonedFrom` e fica de fora).
--    - Cópia da Jornada: curso adulto com equivalência provada; vale no Família até a conversão (J5).
CREATE FUNCTION "members"."sync_course_distribution"() RETURNS void
LANGUAGE sql AS $$
  WITH "latest" AS (
    SELECT "curriculum" FROM "members"."creator_journey_curriculum_revisions"
    ORDER BY "version" DESC LIMIT 1
  ), "cited" AS (
    SELECT DISTINCT (v #>> '{}') AS "id"
    FROM "latest", jsonb_path_query("latest"."curriculum", '$.** ? (@.type() == "string")') AS v
    WHERE (v #>> '{}') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  ), "shared" AS (
    SELECT "id"::uuid AS "id" FROM "cited"
    UNION SELECT "canonical_course_id" FROM "members"."course_equivalences"
    UNION SELECT "id" FROM "members"."courses"
    WHERE "metadata" ? 'creatorSeed' AND NOT "metadata" ? 'clonedFrom'
  )
  UPDATE "members"."courses" c
  SET "origin" = 'shared_journey', "destination" = NULL
  FROM "shared" s
  WHERE c."id" = s."id" AND c."origin" = 'app_specific'
    AND c."audience" = 'kids' AND c."learner" = 'child';

  UPDATE "members"."courses" c
  SET "origin" = 'journey_copy', "destination" = 'familia'
  FROM "members"."course_equivalences" e
  WHERE c."id" = e."legacy_course_id" AND c."origin" = 'app_specific' AND c."audience" = 'adult';
$$;
--> statement-breakpoint
SELECT "members"."sync_course_distribution"();
--> statement-breakpoint
-- 3. Compatibilidade com a versão em execução e destino que acompanha o curso:
--    - curso criado sem destino recebe o da regra do item 1;
--    - curso específico do Kids ou do Família que muda de público ou de tipo de aluno troca de
--      destino junto (um curso do Escola só muda pela edição explícita).
CREATE FUNCTION "members"."course_destination_default"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."origin" <> 'app_specific' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW."destination" IS NOT NULL THEN
      RETURN NEW;
    END IF;
  ELSIF NEW."destination" NOT IN ('kids', 'familia')
     OR (NEW."audience" IS NOT DISTINCT FROM OLD."audience"
         AND NEW."learner" IS NOT DISTINCT FROM OLD."learner") THEN
    RETURN NEW;
  END IF;
  NEW."destination" := CASE WHEN NEW."audience" = 'kids' AND NEW."learner" = 'child'
    THEN 'kids' ELSE 'familia' END;
  RETURN NEW;
END
$$;
--> statement-breakpoint
CREATE TRIGGER "course_destination_default"
BEFORE INSERT OR UPDATE OF "audience", "learner" ON "members"."courses"
FOR EACH ROW EXECUTE FUNCTION "members"."course_destination_default"();
--> statement-breakpoint
-- Como os gatilhos da 0245 e da 0247: vale também com session_replication_role = replica.
ALTER TABLE "members"."courses" ENABLE ALWAYS TRIGGER "course_destination_default";
