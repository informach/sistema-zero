ALTER TABLE "hub"."comments" ADD COLUMN "origin_channel_id" uuid;--> statement-breakpoint
ALTER TABLE "hub"."comments" ADD COLUMN "moved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "hub"."comments" ADD CONSTRAINT "comments_origin_channel_id_channels_id_fk" FOREIGN KEY ("origin_channel_id") REFERENCES "hub"."channels"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
-- Não reconstruir origin_channel_id pelo canal atual: no legado essa prova não existe.
-- A cerca marca só contexto comprovadamente deslocado ou com indicação objetiva de incerteza:
-- troca registrada, recurso de outro espaço, ou comentário anterior ao nascimento atual da
-- vitrine (a troca reinicia created_at; uma criação normal precede os comentários).
UPDATE "hub"."comments" AS c
   SET "moved_at" = t."created_at",
       "status" = CASE WHEN c."status" IN ('visible', 'pending') THEN 'hidden' ELSE c."status" END
  FROM "hub"."threads" AS t
  JOIN "hub"."channels" AS ch ON ch."id" = t."channel_id"
 WHERE c."thread_id" = t."id" AND c."moved_at" IS NULL
   AND (c."moderation_source" = 'troca'
     OR (t."is_showcase" AND c."created_at" < t."created_at")
     OR EXISTS (SELECT 1 FROM "hub"."appeals" AS a
                 WHERE a."target_type" = 'comment' AND a."target_id" = c."id"
                   AND a."space_id" <> ch."space_id"));
--> statement-breakpoint
UPDATE "hub"."threads" AS t
   SET "comment_count" = (SELECT count(*)::int FROM "hub"."comments" AS c
                           WHERE c."thread_id" = t."id" AND c."status" = 'visible'
                             AND c."moved_at" IS NULL)
 WHERE EXISTS (SELECT 1 FROM "hub"."comments" AS moved
                WHERE moved."thread_id" = t."id" AND moved."moved_at" IS NOT NULL);
