import { createHash, randomUUID } from 'node:crypto'
import { isPdfAttachment } from '@sistemazero/core/learning'
import { and, asc, desc, eq, gt, inArray, like, ne, or, sql } from 'drizzle-orm'
import type {
  PublishedZappyBlock,
  PublishedZappyNotebook,
  ZappyKnowledgeReport,
  ZappyKnowledgeRepository,
  ZappyKnowledgeSourceInput,
  ZappyKnowledgeSourceType,
  ZappyLessonKnowledgeHit,
} from '../../../domain/ports/zappy-knowledge-repository.port'
import {
  coursesMissingStudentNotebook,
  lessonsMissingVideoTranscript,
} from '../../../domain/zappy/zappy-knowledge-report'
import type { Database } from './db'
import {
  courses,
  lessonAttachments,
  activeLessonBlocks as lessonBlocks,
  lessons,
  zappyKnowledgeChunks,
  zappyKnowledgeSources,
} from './schema'

interface ComparableZappySource {
  id: string
  courseId: string
  lessonId: string
  blockId: string | null
  blockRevision: string | null
  contentHash: string
  status: string
  error: string | null
}

export function zappyKnowledgeSourceUnchanged(
  existing: ComparableZappySource,
  input: ZappyKnowledgeSourceInput,
): boolean {
  return (
    existing.courseId === input.courseId &&
    existing.lessonId === input.lessonId &&
    existing.blockId === input.blockId &&
    existing.blockRevision === input.blockRevision &&
    existing.contentHash === input.contentHash &&
    existing.status === input.status &&
    existing.error === (input.error ?? null)
  )
}

export function effectiveZappyKnowledgeStatus(input: {
  status: string
  blockRevision: string | null
  authoritativeBlockRevision: string | null
}): string {
  return input.blockRevision === input.authoritativeBlockRevision ? input.status : 'pending'
}

export class DrizzleZappyKnowledgeRepository implements ZappyKnowledgeRepository {
  constructor(private readonly db: Database) {}

  async sourceAuthorityForRef(sourceRef: string) {
    const match = /^(block|attachment):([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(
      sourceRef,
    )
    if (!match) return null
    const [, kind, id] = match
    if (!id) return null
    if (kind === 'attachment') {
      const [attachment] = await this.db
        .select({
          courseId: courses.id,
          modality: courses.modality,
          lessonId: lessons.id,
          url: lessonAttachments.url,
          label: lessonAttachments.label,
          fileType: lessonAttachments.fileType,
          marked: lessonAttachments.zappyStudentNotebook,
        })
        .from(lessonAttachments)
        .innerJoin(lessons, eq(lessons.id, lessonAttachments.lessonId))
        .innerJoin(courses, eq(courses.id, lessons.courseId))
        .where(eq(lessonAttachments.id, id))
        .limit(1)
      if (!attachment?.marked || !isPdfAttachment(attachment)) return null
      return {
        blockId: null,
        courseId: attachment.courseId,
        lessonId: attachment.lessonId,
        blockRevision: createHash('md5').update(attachment.url).digest('hex'),
        modality: attachment.modality,
      }
    }
    if (kind !== 'block') return null
    const [row] = await this.db
      .select({
        blockId: lessonBlocks.id,
        courseId: courses.id,
        lessonId: lessons.id,
        blockRevision: lessonBlocks.contentRevision,
        modality: courses.modality,
      })
      .from(lessonBlocks)
      .innerJoin(lessons, eq(lessons.id, lessonBlocks.lessonId))
      .innerJoin(courses, eq(courses.id, lessons.courseId))
      .where(eq(lessonBlocks.id, id))
      .limit(1)
    return row ?? null
  }

  async upsert(input: ZappyKnowledgeSourceInput): Promise<{ id: string; changed: boolean } | null> {
    const attachmentId = input.sourceRef.match(
      /^attachment:([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i,
    )?.[1]
    if (!input.blockId && !attachmentId) return null
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`zappy-kb:${input.sourceRef}`}, 0))`,
      )
      // Serializa contra a edição do bloco e revalida a autoridade na MESMA
      // transação da escrita. Isso fecha a janela em que uma extração antiga
      // podia sobrescrever uma revisão mais nova depois do primeiro SELECT.
      const authority = input.blockId
        ? await tx
            .select({
              blockId: lessonBlocks.id,
              courseId: courses.id,
              lessonId: lessons.id,
              blockRevision: lessonBlocks.contentRevision,
              kind: lessonBlocks.kind,
            })
            .from(lessonBlocks)
            .innerJoin(lessons, eq(lessons.id, lessonBlocks.lessonId))
            .innerJoin(courses, eq(courses.id, lessons.courseId))
            .where(eq(lessonBlocks.id, input.blockId))
            .limit(1)
            .for('update')
            .then((rows) => rows[0] ?? null)
        : await tx
            .select({
              attachmentId: lessonAttachments.id,
              courseId: courses.id,
              lessonId: lessons.id,
              url: lessonAttachments.url,
              label: lessonAttachments.label,
              fileType: lessonAttachments.fileType,
              marked: lessonAttachments.zappyStudentNotebook,
            })
            .from(lessonAttachments)
            .innerJoin(lessons, eq(lessons.id, lessonAttachments.lessonId))
            .innerJoin(courses, eq(courses.id, lessons.courseId))
            .where(eq(lessonAttachments.id, attachmentId!))
            .limit(1)
            .for('update')
            .then((rows) => {
              const attachment = rows[0]
              return attachment?.marked && isPdfAttachment(attachment)
                ? {
                    blockId: null,
                    courseId: attachment.courseId,
                    lessonId: attachment.lessonId,
                    blockRevision: createHash('md5').update(attachment.url).digest('hex'),
                    kind: 'attachment' as const,
                    attachmentId: attachment.attachmentId,
                  }
                : null
            })
      if (
        !authority ||
        input.sourceRef !==
          (authority.blockId
            ? `block:${authority.blockId}`
            : `attachment:${'attachmentId' in authority ? authority.attachmentId : ''}`) ||
        (input.sourceType === 'student-notebook') !== (authority.blockId === null) ||
        (authority.blockId !== null &&
          (('kind' in authority &&
            authority.kind === 'video' &&
            input.sourceType !== 'video-vtt') ||
            ('kind' in authority &&
              ['rich_text', 'dialogue'].includes(authority.kind) &&
              input.sourceType !== 'rich-text') ||
            ('kind' in authority &&
              !['video', 'rich_text', 'dialogue'].includes(authority.kind)))) ||
        input.courseId !== authority.courseId ||
        input.lessonId !== authority.lessonId ||
        input.blockRevision !== authority.blockRevision
      ) {
        return null
      }
      // Um bloco pode mudar de tipo (texto → vídeo → PDF). A referência é a
      // identidade estável; remova a versão antiga para ela nunca seguir pesquisável.
      await tx
        .delete(zappyKnowledgeSources)
        .where(
          and(
            eq(zappyKnowledgeSources.sourceRef, input.sourceRef),
            ne(zappyKnowledgeSources.sourceType, input.sourceType),
          ),
        )
      const [existing] = await tx
        .select({
          id: zappyKnowledgeSources.id,
          courseId: zappyKnowledgeSources.courseId,
          lessonId: zappyKnowledgeSources.lessonId,
          blockId: zappyKnowledgeSources.blockId,
          blockRevision: zappyKnowledgeSources.blockRevision,
          contentHash: zappyKnowledgeSources.contentHash,
          status: zappyKnowledgeSources.status,
          error: zappyKnowledgeSources.error,
        })
        .from(zappyKnowledgeSources)
        .where(
          and(
            eq(zappyKnowledgeSources.lessonId, input.lessonId),
            eq(zappyKnowledgeSources.sourceType, input.sourceType),
            eq(zappyKnowledgeSources.sourceRef, input.sourceRef),
          ),
        )
        .limit(1)
      if (existing && zappyKnowledgeSourceUnchanged(existing, input)) {
        return { id: existing.id, changed: false }
      }

      const id = existing?.id ?? randomUUID()
      if (existing) {
        await tx
          .update(zappyKnowledgeSources)
          .set({
            courseId: input.courseId,
            lessonId: input.lessonId,
            blockId: input.blockId,
            blockRevision: input.blockRevision,
            contentHash: input.contentHash,
            status: input.status,
            error: input.error ?? null,
            updatedAt: input.now,
          })
          .where(eq(zappyKnowledgeSources.id, id))
        await tx.delete(zappyKnowledgeChunks).where(eq(zappyKnowledgeChunks.sourceId, id))
      } else {
        await tx.insert(zappyKnowledgeSources).values({
          id,
          courseId: input.courseId,
          lessonId: input.lessonId,
          blockId: input.blockId,
          blockRevision: input.blockRevision,
          sourceType: input.sourceType,
          sourceRef: input.sourceRef,
          contentHash: input.contentHash,
          status: input.status,
          error: input.error ?? null,
          createdAt: input.now,
          updatedAt: input.now,
        })
      }
      if (input.chunks.length > 0) {
        await tx.insert(zappyKnowledgeChunks).values(
          input.chunks.map((chunk, position) => ({
            id: randomUUID(),
            sourceId: id,
            position,
            content: chunk.content,
            normalizedText: chunk.normalizedText,
          })),
        )
      }
      return { id, changed: true }
    })
  }

  async deleteByRef(sourceRef: string): Promise<void> {
    await this.db
      .delete(zappyKnowledgeSources)
      .where(eq(zappyKnowledgeSources.sourceRef, sourceRef))
  }

  async reconcilePublishedSources(): Promise<number> {
    // O anti-join consulta o estado ATUAL dentro do próprio DELETE. Um bloco
    // publicado durante o backfill deixa de correr o risco de ser apagado por
    // uma lista de refs capturada antes da edição concorrente.
    //
    // ⚠️ Este DELETE **NÃO** filtra "em breve", de propósito. A tentação é filtrar
    // (defesa em profundidade), mas aqui ele DESTRÓI: `video-vtt` e `student-notebook`
    // não se reindexam sozinhos — o backfill é MANUAL (staff+) e devolve `pending[]`
    // para o painel re-extrair (baixar o VTT do Vimeo, reprocessar o PDF privado). A
    // autora que liga "em breve" por 5 minutos para arrumar um typo perderia a aula
    // inteira da base do Zappy se um backfill passasse na janela, sem nada restaurar
    // sozinho. E não protege ninguém: quem barra a leitura é o filtro do `search`, que
    // vale no INSTANTE em que o bloco entra.
    const authoritativeBlockExists = sql`exists (
      select 1
      from ${lessonBlocks}
      inner join ${lessons} on ${lessons.id} = ${lessonBlocks.lessonId}
      inner join ${courses} on ${courses.id} = ${lessons.courseId}
      where ${zappyKnowledgeSources.sourceRef} = 'block:' || ${lessonBlocks.id}::text
        and ${courses.audience} = 'kids'
        and ${courses.status} = 'published'
        and ${courses.modality} = 'recorded'
        and ${courses.learner} = 'child'
        and ${lessons.isPublished} = true
        and (
          (${zappyKnowledgeSources.sourceType} = 'rich-text' and ${lessonBlocks.content}->>'kind' in ('rich_text', 'dialogue'))
          or (${zappyKnowledgeSources.sourceType} = 'video-vtt' and ${lessonBlocks.content}->>'kind' = 'video')
        )
    )`
    const authoritativeAttachmentExists = sql`exists (
      select 1
      from ${lessonAttachments}
      inner join ${lessons} on ${lessons.id} = ${lessonAttachments.lessonId}
      inner join ${courses} on ${courses.id} = ${lessons.courseId}
      where ${zappyKnowledgeSources.sourceRef} = 'attachment:' || ${lessonAttachments.id}::text
        and ${zappyKnowledgeSources.sourceType} = 'student-notebook'
        and ${courses.audience} = 'kids'
        and ${courses.status} = 'published'
        and ${courses.modality} = 'recorded'
        and ${courses.learner} = 'child'
        and ${lessons.isPublished} = true
        and ${lessonAttachments.zappyStudentNotebook} = true
        and (
          lower(trim(split_part(${lessonAttachments.fileType}, ';', 1))) = 'application/pdf'
          or (nullif(trim(coalesce(${lessonAttachments.fileType}, '')), '') is null
              and (${lessonAttachments.url} ~* '[.]pdf($|[?#])' or ${lessonAttachments.label} ~* '[.]pdf($|[?#])'))
        )
    )`
    const deleted = await this.db
      .delete(zappyKnowledgeSources)
      .where(
        and(
          or(
            like(zappyKnowledgeSources.sourceRef, 'block:%'),
            like(zappyKnowledgeSources.sourceRef, 'attachment:%'),
          ),
          sql`not (${authoritativeBlockExists} or ${authoritativeAttachmentExists})`,
        ),
      )
      .returning({ id: zappyKnowledgeSources.id })
    return deleted.length
  }

  async search(
    lessonIds: string[],
    query: string,
    limit: number,
  ): Promise<ZappyLessonKnowledgeHit[]> {
    if (lessonIds.length === 0 || !query) return []
    // OR entre os termos: o websearch padrão junta com AND e "colisao personagem"
    // exigia as duas palavras no MESMO chunk de 1500 chars — quase nunca acontecia
    // e a base didática saía vazia (QA 08/2026). O ts_rank segue premiando quem
    // casa MAIS termos, então vira um rank-merge natural.
    const orQuery = query.trim().split(/\s+/).filter(Boolean).join(' or ')
    const tsQuery = sql`websearch_to_tsquery('portuguese', ${orQuery})`
    const vector = sql`to_tsvector('portuguese', ${zappyKnowledgeChunks.normalizedText})`
    const rank = sql<number>`ts_rank(${vector}, ${tsQuery})`
    const rows = await this.db
      .select({
        courseId: courses.id,
        courseSlug: courses.slug,
        courseTitle: courses.title,
        lessonId: lessons.id,
        lessonTitle: lessons.title,
        sourceType: zappyKnowledgeSources.sourceType,
        content: zappyKnowledgeChunks.content,
        rank,
      })
      .from(zappyKnowledgeChunks)
      .innerJoin(zappyKnowledgeSources, eq(zappyKnowledgeSources.id, zappyKnowledgeChunks.sourceId))
      .leftJoin(lessonBlocks, eq(lessonBlocks.id, zappyKnowledgeSources.blockId))
      .leftJoin(
        lessonAttachments,
        sql`${zappyKnowledgeSources.sourceRef} = 'attachment:' || ${lessonAttachments.id}::text`,
      )
      .innerJoin(lessons, eq(lessons.id, zappyKnowledgeSources.lessonId))
      .innerJoin(courses, eq(courses.id, zappyKnowledgeSources.courseId))
      .where(
        and(
          inArray(zappyKnowledgeSources.lessonId, lessonIds),
          eq(zappyKnowledgeSources.status, 'ready'),
          // Aula EM PRODUÇÃO ("em breve") não alimenta a resposta do tutor — o aluno
          // não recebe o conteúdo dela na aula, então o Zappy também não pode contá-lo.
          // O filtro do `listPublishedKidsBlocks` já a tira da INDEXAÇÃO, mas ali o
          // efeito só chega na próxima varredura; aqui vale no instante em que a
          // autora adiciona o bloco.
          sql`not exists (
            select 1 from ${lessonBlocks} as cs
            where cs.lesson_id = ${zappyKnowledgeSources.lessonId} and cs.kind = 'coming_soon'
          )`,
          or(
            and(
              eq(zappyKnowledgeSources.sourceType, 'rich-text'),
              eq(lessonBlocks.lessonId, zappyKnowledgeSources.lessonId),
              eq(zappyKnowledgeSources.blockRevision, lessonBlocks.contentRevision),
              sql`${lessonBlocks.content}->>'kind' in ('rich_text', 'dialogue')`,
            ),
            and(
              eq(zappyKnowledgeSources.sourceType, 'video-vtt'),
              eq(lessonBlocks.lessonId, zappyKnowledgeSources.lessonId),
              eq(zappyKnowledgeSources.blockRevision, lessonBlocks.contentRevision),
              sql`${lessonBlocks.content}->>'kind' = 'video'`,
            ),
            and(
              eq(zappyKnowledgeSources.sourceType, 'student-notebook'),
              eq(lessonAttachments.lessonId, zappyKnowledgeSources.lessonId),
              eq(lessonAttachments.zappyStudentNotebook, true),
              sql`${zappyKnowledgeSources.blockId} is null`,
              sql`${zappyKnowledgeSources.blockRevision} = md5(${lessonAttachments.url})`,
              sql`(lower(trim(split_part(${lessonAttachments.fileType}, ';', 1))) = 'application/pdf'
                or (nullif(trim(coalesce(${lessonAttachments.fileType}, '')), '') is null
                    and (${lessonAttachments.url} ~* '[.]pdf($|[?#])' or ${lessonAttachments.label} ~* '[.]pdf($|[?#])')))`,
            ),
          ),
          eq(lessons.isPublished, true),
          eq(courses.status, 'published'),
          eq(courses.modality, 'recorded'),
          eq(courses.learner, 'child'),
          or(
            sql`${vector} @@ ${tsQuery}`,
            sql`${zappyKnowledgeChunks.normalizedText} ilike ${`%${query}%`}`,
          ),
        ),
      )
      .orderBy(desc(rank), asc(zappyKnowledgeChunks.position))
      .limit(Math.max(1, Math.min(10, limit)))
    return rows.map((row) => ({
      courseId: row.courseId,
      courseSlug: row.courseSlug,
      courseTitle: row.courseTitle,
      lessonId: row.lessonId,
      lessonTitle: row.lessonTitle,
      sourceType: row.sourceType as ZappyKnowledgeSourceType,
      content: row.content,
    }))
  }

  // Curso AO VIVO (14/10/2026) fica fora da base didática inteira: busca, reindexação,
  // relatório e a faxina do `reconcilePublishedSources` filtram `modality = 'recorded'`. O que
  // a autora sincronizar de uma aula ao vivo nunca é servido e sai no próximo reconcile.
  async listPublishedKidsBlocks(
    input: { after?: string; limit?: number } = {},
  ): Promise<PublishedZappyBlock[]> {
    const clauses = [
      eq(courses.audience, 'kids'),
      eq(courses.status, 'published'),
      eq(courses.modality, 'recorded'),
      eq(courses.learner, 'child'),
      eq(lessons.isPublished, true),
      // Aula EM PRODUÇÃO ("em breve") fica FORA da base didática: o conteúdo dela não
      // é servido ao aluno, então o tutor também não pode falar dele. Aqui a aula só
      // para de ser REINDEXADA — o que já estava indexado FICA (o `reconcile` não
      // apaga de propósito; ver o comentário lá) e quem barra de verdade, no instante
      // em que o bloco entra, é o filtro do `search`. Tirar o bloco reindexa na próxima.
      sql`not exists (
        select 1 from ${lessonBlocks} as cs
        where cs.lesson_id = ${lessons.id} and cs.kind = 'coming_soon'
      )`,
    ]
    if (input.after) clauses.push(gt(lessonBlocks.id, input.after))
    const query = this.db
      .select({
        blockId: lessonBlocks.id,
        courseId: courses.id,
        lessonId: lessons.id,
        blockRevision: lessonBlocks.contentRevision,
        kind: lessonBlocks.kind,
        content: lessonBlocks.content,
      })
      .from(lessonBlocks)
      .innerJoin(lessons, eq(lessons.id, lessonBlocks.lessonId))
      .innerJoin(courses, eq(courses.id, lessons.courseId))
      .where(and(...clauses))
      .orderBy(asc(lessonBlocks.id))
    return input.limit ? query.limit(input.limit) : query
  }

  async listPublishedKidsNotebooks(
    input: { after?: string; limit?: number } = {},
  ): Promise<PublishedZappyNotebook[]> {
    const clauses = [
      eq(courses.audience, 'kids'),
      eq(courses.status, 'published'),
      eq(courses.modality, 'recorded'),
      eq(courses.learner, 'child'),
      eq(lessons.isPublished, true),
      eq(lessonAttachments.zappyStudentNotebook, true),
      sql`(lower(trim(split_part(${lessonAttachments.fileType}, ';', 1))) = 'application/pdf'
        or (nullif(trim(coalesce(${lessonAttachments.fileType}, '')), '') is null
            and (${lessonAttachments.url} ~* '[.]pdf($|[?#])' or ${lessonAttachments.label} ~* '[.]pdf($|[?#])')))`,
      sql`not exists (
        select 1 from ${lessonBlocks} as cs
        where cs.lesson_id = ${lessons.id} and cs.kind = 'coming_soon'
      )`,
    ]
    if (input.after) clauses.push(gt(lessonAttachments.id, input.after))
    const query = this.db
      .select({
        attachmentId: lessonAttachments.id,
        courseId: courses.id,
        lessonId: lessons.id,
        url: lessonAttachments.url,
      })
      .from(lessonAttachments)
      .innerJoin(lessons, eq(lessons.id, lessonAttachments.lessonId))
      .innerJoin(courses, eq(courses.id, lessons.courseId))
      .where(and(...clauses))
      .orderBy(asc(lessonAttachments.id))
    const rows = input.limit ? await query.limit(input.limit) : await query
    return rows.map((row) => ({
      ...row,
      attachmentRevision: createHash('md5').update(row.url).digest('hex'),
    }))
  }

  async report(): Promise<ZappyKnowledgeReport> {
    const [lessonRows, blockRows, notebookRows, sourceRows] = await Promise.all([
      this.db
        .select({
          courseId: courses.id,
          ageBand: courses.ageBand,
          courseTitle: courses.title,
          lessonId: lessons.id,
          lessonTitle: lessons.title,
        })
        .from(lessons)
        .innerJoin(courses, eq(courses.id, lessons.courseId))
        .where(
          and(
            eq(courses.audience, 'kids'),
            eq(courses.status, 'published'),
            eq(courses.modality, 'recorded'),
            eq(courses.learner, 'child'),
            eq(lessons.isPublished, true),
          ),
        ),
      this.listPublishedKidsBlocks(),
      this.listPublishedKidsNotebooks(),
      this.db
        .select({
          courseId: zappyKnowledgeSources.courseId,
          lessonId: zappyKnowledgeSources.lessonId,
          courseTitle: courses.title,
          lessonTitle: lessons.title,
          sourceRef: zappyKnowledgeSources.sourceRef,
          sourceType: zappyKnowledgeSources.sourceType,
          status: zappyKnowledgeSources.status,
          error: zappyKnowledgeSources.error,
          blockRevision: zappyKnowledgeSources.blockRevision,
          authoritativeBlockRevision: sql<
            string | null
          >`coalesce(${lessonBlocks.contentRevision}, md5(${lessonAttachments.url}))`,
        })
        .from(zappyKnowledgeSources)
        .leftJoin(lessonBlocks, eq(lessonBlocks.id, zappyKnowledgeSources.blockId))
        .leftJoin(
          lessonAttachments,
          sql`${zappyKnowledgeSources.sourceRef} = 'attachment:' || ${lessonAttachments.id}::text`,
        )
        .innerJoin(courses, eq(courses.id, zappyKnowledgeSources.courseId))
        .innerJoin(lessons, eq(lessons.id, zappyKnowledgeSources.lessonId))
        .where(
          and(
            eq(courses.audience, 'kids'),
            eq(courses.status, 'published'),
            eq(courses.modality, 'recorded'),
            eq(courses.learner, 'child'),
            eq(lessons.isPublished, true),
            or(
              and(
                eq(lessonBlocks.lessonId, zappyKnowledgeSources.lessonId),
                or(
                  and(
                    eq(zappyKnowledgeSources.sourceType, 'rich-text'),
                    sql`${lessonBlocks.content}->>'kind' in ('rich_text', 'dialogue')`,
                  ),
                  and(
                    eq(zappyKnowledgeSources.sourceType, 'video-vtt'),
                    sql`${lessonBlocks.content}->>'kind' = 'video'`,
                  ),
                ),
              ),
              and(
                eq(zappyKnowledgeSources.sourceType, 'student-notebook'),
                eq(lessonAttachments.lessonId, zappyKnowledgeSources.lessonId),
                eq(lessonAttachments.zappyStudentNotebook, true),
                sql`(lower(trim(split_part(${lessonAttachments.fileType}, ';', 1))) = 'application/pdf'
                  or (nullif(trim(coalesce(${lessonAttachments.fileType}, '')), '') is null
                      and (${lessonAttachments.url} ~* '[.]pdf($|[?#])' or ${lessonAttachments.label} ~* '[.]pdf($|[?#])')))`,
              ),
            ),
          ),
        ),
    ])
    const effectiveSources = sourceRows.map((source) => ({
      ...source,
      status: effectiveZappyKnowledgeStatus(source),
    }))
    const readyVideoSourceRefs = new Set(
      effectiveSources
        .filter((source) => source.status === 'ready' && source.sourceType === 'video-vtt')
        .map((source) => source.sourceRef),
    )
    const lessonsWithVideoWithoutTranscript = lessonsMissingVideoTranscript(
      lessonRows.map(({ ageBand: _ageBand, ...lesson }) => lesson),
      blockRows,
      readyVideoSourceRefs,
    )
    const courseMap = new Map(
      lessonRows.map((lesson) => [
        lesson.courseId,
        { courseId: lesson.courseId, courseTitle: lesson.courseTitle, ageBand: lesson.ageBand },
      ]),
    )
    const publishedCourses = [...courseMap.values()]
    return {
      publishedKidsLessons: lessonRows.length,
      readySources: effectiveSources.filter((source) => source.status === 'ready').length,
      errorSources: effectiveSources.filter(
        (source) => source.status === 'error' || source.status === 'empty',
      ).length,
      pendingSources: effectiveSources.filter((source) => source.status === 'pending').length,
      lessonsWithVideoWithoutTranscript,
      coursesWithoutStudentNotebook: coursesMissingStudentNotebook(
        publishedCourses,
        notebookRows.map((notebook) => ({
          courseId: notebook.courseId,
          zappyStudentNotebook: true,
        })),
      ).map(({ courseId, courseTitle }) => ({ courseId, courseTitle })),
      failedSources: effectiveSources.flatMap((source) =>
        (source.status === 'error' || source.status === 'empty') && source.error
          ? [
              {
                sourceRef: source.sourceRef,
                sourceType: source.sourceType as ZappyKnowledgeSourceType,
                courseTitle: source.courseTitle,
                lessonTitle: source.lessonTitle,
                error: source.error,
              },
            ]
          : [],
      ),
    }
  }
}
