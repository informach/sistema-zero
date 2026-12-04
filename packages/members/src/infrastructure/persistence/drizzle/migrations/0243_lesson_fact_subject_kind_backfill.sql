-- Jornada única (J2): dono de cada fato de aula. Preenche `subject_kind` nas tabelas de fatos
-- antes de a coluna virar obrigatória e entrar nas chaves (contrato J2b, numa entrega
-- posterior: a migration do preDeploy tem de valer para a versão ainda em execução).
-- Ordem da classificação, por linha:
--   1. o vínculo já classificado da aula (`learning_lesson_subjects`), quando existe;
--   2. o público do curso em que o fato foi gravado: Kids com aluno criança = perfil;
--      qualquer outro (adulto, curso para pais) = conta adulta. É determinístico porque a
--      leitura cruzada sempre foi recusada;
--   3. fato órfão (aula e curso apagados): perfil quando a conta registrada difere do dono,
--      senão conta adulta. Ninguém lê esses fatos pela aula; o recibo conta quantos são.
-- Datas, autoria e valores não mudam. Recibo por tabela em `subject_kind_backfill_receipts`.
WITH classified AS (
  SELECT f.ctid AS rid,
    s."subject_kind" AS by_binding,
    CASE WHEN c."id" IS NULL THEN NULL
      WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END AS by_course,
    CASE WHEN f."account_id" IS NOT NULL AND f."account_id" <> f."user_id" THEN 'learner_profile' ELSE 'adult_account' END AS by_orphan
  FROM "members"."lesson_navigation" f
  LEFT JOIN "members"."lessons" l ON l."id" = f."lesson_id"
  LEFT JOIN "members"."learning_lesson_subjects" s ON s."subject_id" = f."user_id" AND s."lesson_id" = f."lesson_id"
  LEFT JOIN "members"."courses" c ON c."id" = l."course_id"
  WHERE f."subject_kind" IS NULL
), updated AS (
  UPDATE "members"."lesson_navigation" f
  SET "subject_kind" = coalesce(k.by_binding, k.by_course, k.by_orphan)
  FROM classified k
  WHERE f.ctid = k.rid
  RETURNING CASE WHEN k.by_binding IS NOT NULL THEN 'binding'
    WHEN k.by_course IS NOT NULL THEN 'course' ELSE 'orphan' END AS method
)
INSERT INTO "members"."subject_kind_backfill_receipts" AS r
  ("table_name", "by_binding", "by_course", "by_orphan_default")
SELECT 'lesson_navigation',
  count(*) FILTER (WHERE method = 'binding'),
  count(*) FILTER (WHERE method = 'course'),
  count(*) FILTER (WHERE method = 'orphan')
FROM updated
ON CONFLICT ("table_name") DO UPDATE SET
  "by_binding" = r."by_binding" + excluded."by_binding",
  "by_course" = r."by_course" + excluded."by_course",
  "by_orphan_default" = r."by_orphan_default" + excluded."by_orphan_default",
  "recorded_at" = now();
--> statement-breakpoint
WITH classified AS (
  SELECT f.ctid AS rid,
    s."subject_kind" AS by_binding,
    CASE WHEN c."id" IS NULL THEN NULL
      WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END AS by_course,
    CASE WHEN f."account_id" IS NOT NULL AND f."account_id" <> f."user_id" THEN 'learner_profile' ELSE 'adult_account' END AS by_orphan
  FROM "members"."lesson_section_progress" f
  LEFT JOIN "members"."lessons" l ON l."id" = f."lesson_id"
  LEFT JOIN "members"."learning_lesson_subjects" s ON s."subject_id" = f."user_id" AND s."lesson_id" = f."lesson_id"
  LEFT JOIN "members"."courses" c ON c."id" = l."course_id"
  WHERE f."subject_kind" IS NULL
), updated AS (
  UPDATE "members"."lesson_section_progress" f
  SET "subject_kind" = coalesce(k.by_binding, k.by_course, k.by_orphan)
  FROM classified k
  WHERE f.ctid = k.rid
  RETURNING CASE WHEN k.by_binding IS NOT NULL THEN 'binding'
    WHEN k.by_course IS NOT NULL THEN 'course' ELSE 'orphan' END AS method
)
INSERT INTO "members"."subject_kind_backfill_receipts" AS r
  ("table_name", "by_binding", "by_course", "by_orphan_default")
SELECT 'lesson_section_progress',
  count(*) FILTER (WHERE method = 'binding'),
  count(*) FILTER (WHERE method = 'course'),
  count(*) FILTER (WHERE method = 'orphan')
FROM updated
ON CONFLICT ("table_name") DO UPDATE SET
  "by_binding" = r."by_binding" + excluded."by_binding",
  "by_course" = r."by_course" + excluded."by_course",
  "by_orphan_default" = r."by_orphan_default" + excluded."by_orphan_default",
  "recorded_at" = now();
--> statement-breakpoint
WITH classified AS (
  SELECT f.ctid AS rid,
    s."subject_kind" AS by_binding,
    CASE WHEN c."id" IS NULL THEN NULL
      WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END AS by_course,
    CASE WHEN f."account_id" IS NOT NULL AND f."account_id" <> f."user_id" THEN 'learner_profile' ELSE 'adult_account' END AS by_orphan
  FROM "members"."lesson_block_progress" f
  LEFT JOIN "members"."lessons" l ON l."id" = f."lesson_id"
  LEFT JOIN "members"."learning_lesson_subjects" s ON s."subject_id" = f."user_id" AND s."lesson_id" = f."lesson_id"
  LEFT JOIN "members"."courses" c ON c."id" = l."course_id"
  WHERE f."subject_kind" IS NULL
), updated AS (
  UPDATE "members"."lesson_block_progress" f
  SET "subject_kind" = coalesce(k.by_binding, k.by_course, k.by_orphan)
  FROM classified k
  WHERE f.ctid = k.rid
  RETURNING CASE WHEN k.by_binding IS NOT NULL THEN 'binding'
    WHEN k.by_course IS NOT NULL THEN 'course' ELSE 'orphan' END AS method
)
INSERT INTO "members"."subject_kind_backfill_receipts" AS r
  ("table_name", "by_binding", "by_course", "by_orphan_default")
SELECT 'lesson_block_progress',
  count(*) FILTER (WHERE method = 'binding'),
  count(*) FILTER (WHERE method = 'course'),
  count(*) FILTER (WHERE method = 'orphan')
FROM updated
ON CONFLICT ("table_name") DO UPDATE SET
  "by_binding" = r."by_binding" + excluded."by_binding",
  "by_course" = r."by_course" + excluded."by_course",
  "by_orphan_default" = r."by_orphan_default" + excluded."by_orphan_default",
  "recorded_at" = now();
--> statement-breakpoint
WITH classified AS (
  SELECT f.ctid AS rid,
    s."subject_kind" AS by_binding,
    CASE WHEN c."id" IS NULL THEN NULL
      WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END AS by_course,
    CASE WHEN f."account_id" IS NOT NULL AND f."account_id" <> f."user_id" THEN 'learner_profile' ELSE 'adult_account' END AS by_orphan
  FROM "members"."learning_attempts" f
  LEFT JOIN "members"."lessons" l ON l."id" = f."lesson_id"
  LEFT JOIN "members"."learning_lesson_subjects" s ON s."subject_id" = f."user_id" AND s."lesson_id" = f."lesson_id"
  LEFT JOIN "members"."courses" c ON c."id" = l."course_id"
  WHERE f."subject_kind" IS NULL
), updated AS (
  UPDATE "members"."learning_attempts" f
  SET "subject_kind" = coalesce(k.by_binding, k.by_course, k.by_orphan)
  FROM classified k
  WHERE f.ctid = k.rid
  RETURNING CASE WHEN k.by_binding IS NOT NULL THEN 'binding'
    WHEN k.by_course IS NOT NULL THEN 'course' ELSE 'orphan' END AS method
)
INSERT INTO "members"."subject_kind_backfill_receipts" AS r
  ("table_name", "by_binding", "by_course", "by_orphan_default")
SELECT 'learning_attempts',
  count(*) FILTER (WHERE method = 'binding'),
  count(*) FILTER (WHERE method = 'course'),
  count(*) FILTER (WHERE method = 'orphan')
FROM updated
ON CONFLICT ("table_name") DO UPDATE SET
  "by_binding" = r."by_binding" + excluded."by_binding",
  "by_course" = r."by_course" + excluded."by_course",
  "by_orphan_default" = r."by_orphan_default" + excluded."by_orphan_default",
  "recorded_at" = now();
--> statement-breakpoint
WITH classified AS (
  SELECT f.ctid AS rid,
    s."subject_kind" AS by_binding,
    CASE WHEN c."id" IS NULL THEN NULL
      WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END AS by_course,
    'adult_account' AS by_orphan
  FROM "members"."lesson_completions" f
  LEFT JOIN "members"."lessons" l ON l."id" = f."lesson_id"
  LEFT JOIN "members"."learning_lesson_subjects" s ON s."subject_id" = f."user_id" AND s."lesson_id" = f."lesson_id"
  LEFT JOIN "members"."courses" c ON c."id" = coalesce(l."course_id", f."course_id")
  WHERE f."subject_kind" IS NULL
), updated AS (
  UPDATE "members"."lesson_completions" f
  SET "subject_kind" = coalesce(k.by_binding, k.by_course, k.by_orphan)
  FROM classified k
  WHERE f.ctid = k.rid
  RETURNING CASE WHEN k.by_binding IS NOT NULL THEN 'binding'
    WHEN k.by_course IS NOT NULL THEN 'course' ELSE 'orphan' END AS method
)
INSERT INTO "members"."subject_kind_backfill_receipts" AS r
  ("table_name", "by_binding", "by_course", "by_orphan_default")
SELECT 'lesson_completions',
  count(*) FILTER (WHERE method = 'binding'),
  count(*) FILTER (WHERE method = 'course'),
  count(*) FILTER (WHERE method = 'orphan')
FROM updated
ON CONFLICT ("table_name") DO UPDATE SET
  "by_binding" = r."by_binding" + excluded."by_binding",
  "by_course" = r."by_course" + excluded."by_course",
  "by_orphan_default" = r."by_orphan_default" + excluded."by_orphan_default",
  "recorded_at" = now();
--> statement-breakpoint
WITH classified AS (
  SELECT f.ctid AS rid,
    s."subject_kind" AS by_binding,
    CASE WHEN c."id" IS NULL THEN NULL
      WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END AS by_course,
    'adult_account' AS by_orphan
  FROM "members"."quiz_attempts" f
  LEFT JOIN "members"."lessons" l ON l."id" = f."lesson_id"
  LEFT JOIN "members"."learning_lesson_subjects" s ON s."subject_id" = f."user_id" AND s."lesson_id" = f."lesson_id"
  LEFT JOIN "members"."courses" c ON c."id" = coalesce(l."course_id", f."course_id")
  WHERE f."subject_kind" IS NULL
), updated AS (
  UPDATE "members"."quiz_attempts" f
  SET "subject_kind" = coalesce(k.by_binding, k.by_course, k.by_orphan)
  FROM classified k
  WHERE f.ctid = k.rid
  RETURNING CASE WHEN k.by_binding IS NOT NULL THEN 'binding'
    WHEN k.by_course IS NOT NULL THEN 'course' ELSE 'orphan' END AS method
)
INSERT INTO "members"."subject_kind_backfill_receipts" AS r
  ("table_name", "by_binding", "by_course", "by_orphan_default")
SELECT 'quiz_attempts',
  count(*) FILTER (WHERE method = 'binding'),
  count(*) FILTER (WHERE method = 'course'),
  count(*) FILTER (WHERE method = 'orphan')
FROM updated
ON CONFLICT ("table_name") DO UPDATE SET
  "by_binding" = r."by_binding" + excluded."by_binding",
  "by_course" = r."by_course" + excluded."by_course",
  "by_orphan_default" = r."by_orphan_default" + excluded."by_orphan_default",
  "recorded_at" = now();
--> statement-breakpoint
WITH classified AS (
  SELECT f.ctid AS rid,
    s."subject_kind" AS by_binding,
    CASE WHEN c."id" IS NULL THEN NULL
      WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END AS by_course,
    'adult_account' AS by_orphan
  FROM "members"."lesson_progress" f
  LEFT JOIN "members"."lessons" l ON l."id" = f."lesson_id"
  LEFT JOIN "members"."learning_lesson_subjects" s ON s."subject_id" = f."user_id" AND s."lesson_id" = f."lesson_id"
  LEFT JOIN "members"."courses" c ON c."id" = coalesce(l."course_id", f."course_id")
  WHERE f."subject_kind" IS NULL
), updated AS (
  UPDATE "members"."lesson_progress" f
  SET "subject_kind" = coalesce(k.by_binding, k.by_course, k.by_orphan)
  FROM classified k
  WHERE f.ctid = k.rid
  RETURNING CASE WHEN k.by_binding IS NOT NULL THEN 'binding'
    WHEN k.by_course IS NOT NULL THEN 'course' ELSE 'orphan' END AS method
)
INSERT INTO "members"."subject_kind_backfill_receipts" AS r
  ("table_name", "by_binding", "by_course", "by_orphan_default")
SELECT 'lesson_progress',
  count(*) FILTER (WHERE method = 'binding'),
  count(*) FILTER (WHERE method = 'course'),
  count(*) FILTER (WHERE method = 'orphan')
FROM updated
ON CONFLICT ("table_name") DO UPDATE SET
  "by_binding" = r."by_binding" + excluded."by_binding",
  "by_course" = r."by_course" + excluded."by_course",
  "by_orphan_default" = r."by_orphan_default" + excluded."by_orphan_default",
  "recorded_at" = now();
--> statement-breakpoint
WITH classified AS (
  SELECT f.ctid AS rid,
    s."subject_kind" AS by_binding,
    CASE WHEN c."id" IS NULL THEN NULL
      WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END AS by_course,
    CASE WHEN f."account_id" IS NOT NULL AND f."account_id" <> f."user_id" THEN 'learner_profile' ELSE 'adult_account' END AS by_orphan
  FROM "members"."studio_submissions" f
  LEFT JOIN "members"."lessons" l ON l."id" = f."lesson_id"
  LEFT JOIN "members"."learning_lesson_subjects" s ON s."subject_id" = f."user_id" AND s."lesson_id" = f."lesson_id"
  LEFT JOIN "members"."courses" c ON c."id" = coalesce(l."course_id", f."course_id")
  WHERE f."subject_kind" IS NULL
), updated AS (
  UPDATE "members"."studio_submissions" f
  SET "subject_kind" = coalesce(k.by_binding, k.by_course, k.by_orphan)
  FROM classified k
  WHERE f.ctid = k.rid
  RETURNING CASE WHEN k.by_binding IS NOT NULL THEN 'binding'
    WHEN k.by_course IS NOT NULL THEN 'course' ELSE 'orphan' END AS method
)
INSERT INTO "members"."subject_kind_backfill_receipts" AS r
  ("table_name", "by_binding", "by_course", "by_orphan_default")
SELECT 'studio_submissions',
  count(*) FILTER (WHERE method = 'binding'),
  count(*) FILTER (WHERE method = 'course'),
  count(*) FILTER (WHERE method = 'orphan')
FROM updated
ON CONFLICT ("table_name") DO UPDATE SET
  "by_binding" = r."by_binding" + excluded."by_binding",
  "by_course" = r."by_course" + excluded."by_course",
  "by_orphan_default" = r."by_orphan_default" + excluded."by_orphan_default",
  "recorded_at" = now();
--> statement-breakpoint
WITH classified AS (
  SELECT f.ctid AS rid,
    s."subject_kind" AS by_binding,
    CASE WHEN c."id" IS NULL THEN NULL
      WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END AS by_course,
    CASE WHEN f."account_id" IS NOT NULL AND f."account_id" <> f."user_id" THEN 'learner_profile' ELSE 'adult_account' END AS by_orphan
  FROM "members"."studio_lesson_bindings" f
  LEFT JOIN "members"."studio_lesson_baselines" b ON b."id" = f."baseline_id"
  LEFT JOIN "members"."lessons" l ON l."id" = b."lesson_id"
  LEFT JOIN "members"."learning_lesson_subjects" s ON s."subject_id" = f."user_id" AND s."lesson_id" = b."lesson_id"
  LEFT JOIN "members"."courses" c ON c."id" = l."course_id"
  WHERE f."subject_kind" IS NULL
), updated AS (
  UPDATE "members"."studio_lesson_bindings" f
  SET "subject_kind" = coalesce(k.by_binding, k.by_course, k.by_orphan)
  FROM classified k
  WHERE f.ctid = k.rid
  RETURNING CASE WHEN k.by_binding IS NOT NULL THEN 'binding'
    WHEN k.by_course IS NOT NULL THEN 'course' ELSE 'orphan' END AS method
)
INSERT INTO "members"."subject_kind_backfill_receipts" AS r
  ("table_name", "by_binding", "by_course", "by_orphan_default")
SELECT 'studio_lesson_bindings',
  count(*) FILTER (WHERE method = 'binding'),
  count(*) FILTER (WHERE method = 'course'),
  count(*) FILTER (WHERE method = 'orphan')
FROM updated
ON CONFLICT ("table_name") DO UPDATE SET
  "by_binding" = r."by_binding" + excluded."by_binding",
  "by_course" = r."by_course" + excluded."by_course",
  "by_orphan_default" = r."by_orphan_default" + excluded."by_orphan_default",
  "recorded_at" = now();
--> statement-breakpoint
WITH classified AS (
  SELECT f.ctid AS rid,
    s."subject_kind" AS by_binding,
    CASE WHEN c."id" IS NULL THEN NULL
      WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END AS by_course,
    CASE WHEN f."account_id" IS NOT NULL AND f."account_id" <> f."user_id" THEN 'learner_profile' ELSE 'adult_account' END AS by_orphan
  FROM "members"."lesson_evidence" f
  LEFT JOIN "members"."lessons" l ON l."id" = f."lesson_id"
  LEFT JOIN "members"."learning_lesson_subjects" s ON s."subject_id" = f."user_id" AND s."lesson_id" = f."lesson_id"
  LEFT JOIN "members"."courses" c ON c."id" = l."course_id"
  WHERE f."subject_kind" IS NULL
), updated AS (
  UPDATE "members"."lesson_evidence" f
  SET "subject_kind" = coalesce(k.by_binding, k.by_course, k.by_orphan)
  FROM classified k
  WHERE f.ctid = k.rid
  RETURNING CASE WHEN k.by_binding IS NOT NULL THEN 'binding'
    WHEN k.by_course IS NOT NULL THEN 'course' ELSE 'orphan' END AS method
)
INSERT INTO "members"."subject_kind_backfill_receipts" AS r
  ("table_name", "by_binding", "by_course", "by_orphan_default")
SELECT 'lesson_evidence',
  count(*) FILTER (WHERE method = 'binding'),
  count(*) FILTER (WHERE method = 'course'),
  count(*) FILTER (WHERE method = 'orphan')
FROM updated
ON CONFLICT ("table_name") DO UPDATE SET
  "by_binding" = r."by_binding" + excluded."by_binding",
  "by_course" = r."by_course" + excluded."by_course",
  "by_orphan_default" = r."by_orphan_default" + excluded."by_orphan_default",
  "recorded_at" = now();
--> statement-breakpoint
WITH classified AS (
  SELECT f.ctid AS rid,
    s."subject_kind" AS by_binding,
    CASE WHEN c."id" IS NULL THEN NULL
      WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END AS by_course,
    'adult_account' AS by_orphan
  FROM "members"."lesson_material_downloads" f
  LEFT JOIN "members"."lessons" l ON l."id" = f."lesson_id"
  LEFT JOIN "members"."learning_lesson_subjects" s ON s."subject_id" = f."user_id" AND s."lesson_id" = f."lesson_id"
  LEFT JOIN "members"."courses" c ON c."id" = coalesce(l."course_id", f."course_id")
  WHERE f."subject_kind" IS NULL
), updated AS (
  UPDATE "members"."lesson_material_downloads" f
  SET "subject_kind" = coalesce(k.by_binding, k.by_course, k.by_orphan)
  FROM classified k
  WHERE f.ctid = k.rid
  RETURNING CASE WHEN k.by_binding IS NOT NULL THEN 'binding'
    WHEN k.by_course IS NOT NULL THEN 'course' ELSE 'orphan' END AS method
)
INSERT INTO "members"."subject_kind_backfill_receipts" AS r
  ("table_name", "by_binding", "by_course", "by_orphan_default")
SELECT 'lesson_material_downloads',
  count(*) FILTER (WHERE method = 'binding'),
  count(*) FILTER (WHERE method = 'course'),
  count(*) FILTER (WHERE method = 'orphan')
FROM updated
ON CONFLICT ("table_name") DO UPDATE SET
  "by_binding" = r."by_binding" + excluded."by_binding",
  "by_course" = r."by_course" + excluded."by_course",
  "by_orphan_default" = r."by_orphan_default" + excluded."by_orphan_default",
  "recorded_at" = now();
--> statement-breakpoint
WITH classified AS (
  SELECT f.ctid AS rid,
    NULL::text AS by_binding,
    CASE WHEN c."id" IS NULL THEN NULL
      WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END AS by_course,
    'adult_account' AS by_orphan
  FROM "members"."course_ratings" f
  LEFT JOIN "members"."courses" c ON c."id" = f."course_id"
  WHERE f."subject_kind" IS NULL
), updated AS (
  UPDATE "members"."course_ratings" f
  SET "subject_kind" = coalesce(k.by_binding, k.by_course, k.by_orphan)
  FROM classified k
  WHERE f.ctid = k.rid
  RETURNING CASE WHEN k.by_binding IS NOT NULL THEN 'binding'
    WHEN k.by_course IS NOT NULL THEN 'course' ELSE 'orphan' END AS method
)
INSERT INTO "members"."subject_kind_backfill_receipts" AS r
  ("table_name", "by_binding", "by_course", "by_orphan_default")
SELECT 'course_ratings',
  count(*) FILTER (WHERE method = 'binding'),
  count(*) FILTER (WHERE method = 'course'),
  count(*) FILTER (WHERE method = 'orphan')
FROM updated
ON CONFLICT ("table_name") DO UPDATE SET
  "by_binding" = r."by_binding" + excluded."by_binding",
  "by_course" = r."by_course" + excluded."by_course",
  "by_orphan_default" = r."by_orphan_default" + excluded."by_orphan_default",
  "recorded_at" = now();
--> statement-breakpoint
WITH classified AS (
  SELECT f.ctid AS rid,
    s."subject_kind" AS by_binding,
    CASE WHEN c."id" IS NULL THEN NULL
      WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END AS by_course,
    CASE WHEN f."account_id" IS NOT NULL AND f."account_id" <> f."user_id" THEN 'learner_profile' ELSE 'adult_account' END AS by_orphan
  FROM "members"."gallery_copy_attempts" f
  LEFT JOIN "members"."lesson_blocks" b ON b."id" = f."block_id"
  LEFT JOIN "members"."lessons" l ON l."id" = b."lesson_id"
  LEFT JOIN "members"."learning_lesson_subjects" s ON s."subject_id" = f."user_id" AND s."lesson_id" = b."lesson_id"
  LEFT JOIN "members"."courses" c ON c."id" = l."course_id"
  WHERE f."subject_kind" IS NULL
), updated AS (
  UPDATE "members"."gallery_copy_attempts" f
  SET "subject_kind" = coalesce(k.by_binding, k.by_course, k.by_orphan)
  FROM classified k
  WHERE f.ctid = k.rid
  RETURNING CASE WHEN k.by_binding IS NOT NULL THEN 'binding'
    WHEN k.by_course IS NOT NULL THEN 'course' ELSE 'orphan' END AS method
)
INSERT INTO "members"."subject_kind_backfill_receipts" AS r
  ("table_name", "by_binding", "by_course", "by_orphan_default")
SELECT 'gallery_copy_attempts',
  count(*) FILTER (WHERE method = 'binding'),
  count(*) FILTER (WHERE method = 'course'),
  count(*) FILTER (WHERE method = 'orphan')
FROM updated
ON CONFLICT ("table_name") DO UPDATE SET
  "by_binding" = r."by_binding" + excluded."by_binding",
  "by_course" = r."by_course" + excluded."by_course",
  "by_orphan_default" = r."by_orphan_default" + excluded."by_orphan_default",
  "recorded_at" = now();
--> statement-breakpoint
-- Jornada única (J2, expansão): a versão anterior continua gravando durante o deploy, sem
-- `subject_kind`. A gravação que chega sem o tipo recebe o da mesma regra do preenchimento acima
-- (vínculo da aula, público do curso, conta do fato órfão). O contrato (J2b) retira o gatilho.
CREATE OR REPLACE FUNCTION "members"."lesson_fact_subject_kind_default"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  r jsonb := to_jsonb(NEW);
  v_user uuid := (r ->> 'user_id')::uuid;
  v_account uuid := (r ->> 'account_id')::uuid;
  v_lesson uuid := (r ->> 'lesson_id')::uuid;
  v_fact_course uuid := (r ->> 'course_id')::uuid;
  v_course uuid;
  v_kind text;
BEGIN
  IF NEW."subject_kind" IS NOT NULL THEN
    RETURN NEW;
  END IF;
  IF TG_TABLE_NAME = 'studio_lesson_bindings' THEN
    SELECT b."lesson_id" INTO v_lesson
      FROM "members"."studio_lesson_baselines" b WHERE b."id" = r ->> 'baseline_id';
  ELSIF TG_TABLE_NAME = 'gallery_copy_attempts' THEN
    SELECT k."lesson_id" INTO v_lesson
      FROM "members"."lesson_blocks" k WHERE k."id" = (r ->> 'block_id')::uuid;
  END IF;
  IF v_lesson IS NOT NULL THEN
    SELECT s."subject_kind" INTO v_kind
      FROM "members"."learning_lesson_subjects" s
     WHERE s."subject_id" = v_user AND s."lesson_id" = v_lesson;
    SELECT l."course_id" INTO v_course FROM "members"."lessons" l WHERE l."id" = v_lesson;
  END IF;
  v_course := coalesce(v_course, v_fact_course);
  IF v_kind IS NULL AND v_course IS NOT NULL THEN
    SELECT CASE WHEN c."audience" = 'kids' AND c."learner" = 'child' THEN 'learner_profile'
      ELSE 'adult_account' END INTO v_kind
      FROM "members"."courses" c WHERE c."id" = v_course;
  END IF;
  IF v_kind IS NULL THEN
    v_kind := CASE WHEN v_account IS NOT NULL AND v_account <> v_user
      THEN 'learner_profile' ELSE 'adult_account' END;
  END IF;
  NEW."subject_kind" := v_kind;
  RETURN NEW;
END
$$;
--> statement-breakpoint
CREATE TRIGGER "lesson_fact_subject_kind_default"
BEFORE INSERT ON "members"."lesson_navigation"
FOR EACH ROW EXECUTE FUNCTION "members"."lesson_fact_subject_kind_default"();
--> statement-breakpoint
CREATE TRIGGER "lesson_fact_subject_kind_default"
BEFORE INSERT ON "members"."lesson_section_progress"
FOR EACH ROW EXECUTE FUNCTION "members"."lesson_fact_subject_kind_default"();
--> statement-breakpoint
CREATE TRIGGER "lesson_fact_subject_kind_default"
BEFORE INSERT ON "members"."lesson_block_progress"
FOR EACH ROW EXECUTE FUNCTION "members"."lesson_fact_subject_kind_default"();
--> statement-breakpoint
CREATE TRIGGER "lesson_fact_subject_kind_default"
BEFORE INSERT ON "members"."learning_attempts"
FOR EACH ROW EXECUTE FUNCTION "members"."lesson_fact_subject_kind_default"();
--> statement-breakpoint
CREATE TRIGGER "lesson_fact_subject_kind_default"
BEFORE INSERT ON "members"."lesson_completions"
FOR EACH ROW EXECUTE FUNCTION "members"."lesson_fact_subject_kind_default"();
--> statement-breakpoint
CREATE TRIGGER "lesson_fact_subject_kind_default"
BEFORE INSERT ON "members"."quiz_attempts"
FOR EACH ROW EXECUTE FUNCTION "members"."lesson_fact_subject_kind_default"();
--> statement-breakpoint
CREATE TRIGGER "lesson_fact_subject_kind_default"
BEFORE INSERT ON "members"."lesson_progress"
FOR EACH ROW EXECUTE FUNCTION "members"."lesson_fact_subject_kind_default"();
--> statement-breakpoint
CREATE TRIGGER "lesson_fact_subject_kind_default"
BEFORE INSERT ON "members"."studio_submissions"
FOR EACH ROW EXECUTE FUNCTION "members"."lesson_fact_subject_kind_default"();
--> statement-breakpoint
CREATE TRIGGER "lesson_fact_subject_kind_default"
BEFORE INSERT ON "members"."studio_lesson_bindings"
FOR EACH ROW EXECUTE FUNCTION "members"."lesson_fact_subject_kind_default"();
--> statement-breakpoint
CREATE TRIGGER "lesson_fact_subject_kind_default"
BEFORE INSERT ON "members"."lesson_evidence"
FOR EACH ROW EXECUTE FUNCTION "members"."lesson_fact_subject_kind_default"();
--> statement-breakpoint
CREATE TRIGGER "lesson_fact_subject_kind_default"
BEFORE INSERT ON "members"."lesson_material_downloads"
FOR EACH ROW EXECUTE FUNCTION "members"."lesson_fact_subject_kind_default"();
--> statement-breakpoint
CREATE TRIGGER "lesson_fact_subject_kind_default"
BEFORE INSERT ON "members"."course_ratings"
FOR EACH ROW EXECUTE FUNCTION "members"."lesson_fact_subject_kind_default"();
--> statement-breakpoint
CREATE TRIGGER "lesson_fact_subject_kind_default"
BEFORE INSERT ON "members"."gallery_copy_attempts"
FOR EACH ROW EXECUTE FUNCTION "members"."lesson_fact_subject_kind_default"();
