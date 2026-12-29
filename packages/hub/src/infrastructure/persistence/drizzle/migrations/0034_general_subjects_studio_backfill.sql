-- Achados 1 e 2 do Hub (06/12/2026): o vínculo de quem publicou os jogos do Estúdio livre e da
-- oficina, para os posts de ANTES da correção. Só onde a prova existe: a reserva finalizada da
-- publicação adulta (autor = conta), o tópico com o mesmo autor e nenhum vínculo gravado. O hash é o
-- do serviço (`subjectHash`: SHA-256 do JSON canônico, chaves em ordem). Os posts das crianças NÃO
-- entram: o vínculo do perfil exige a data de criação do perfil, que o Hub não tem; eles ficam sem
-- vínculo (identidade genérica), sem nada inventado, e estão listados no CLAUDE.md do pacote.
INSERT INTO "hub"."general_content_subjects" (
  "target_kind",
  "target_id",
  "subject_kind",
  "subject_id",
  "creator_account_snapshot_id",
  "subject_created_at",
  "subject_hash",
  "accepted_at"
)
SELECT
  'thread',
  r."thread_id",
  'adult_account',
  r."account_id",
  r."account_id",
  NULL,
  encode(
    sha256(
      convert_to(
        '{"creatorAccountSnapshotId":"' || r."account_id"::text ||
          '","subjectCreatedAt":null,"subjectId":"' || r."account_id"::text ||
          '","subjectKind":"adult_account"}',
        'UTF8'
      )
    ),
    'hex'
  ),
  r."updated_at"
FROM "hub"."studio_publication_reservations" r
JOIN "hub"."threads" t ON t."id" = r."thread_id" AND t."author_id" = r."author_id"
WHERE r."phase" = 'finalized'
  AND r."account_id" IS NOT NULL
  AND r."author_id" = r."account_id"
  AND r."audience" = 'adult'
  AND NOT EXISTS (
    SELECT 1 FROM "hub"."general_content_subjects" g
    WHERE g."target_kind" = 'thread' AND g."target_id" = r."thread_id"
  )
  AND NOT EXISTS (
    SELECT 1 FROM "hub"."learning_publication_subjects" p
    WHERE p."target_kind" = 'thread' AND p."target_id" = r."thread_id"
  )
ON CONFLICT DO NOTHING;
