import type { AgeBand } from '@sistemazero/core/age-bands'
import { isInstitutionGrade } from '@sistemazero/core/institutions'
import { and, asc, count, desc, eq, gt, inArray, isNull, max, or, type SQL, sql } from 'drizzle-orm'
import {
  CommentNotFoundError,
  ConcurrencyConflictError,
  ThreadNotFoundError,
} from '../../../domain/hub-errors'
import type { HubActorIdentityContext } from '../../../domain/identity/hub-actor-identity'
import {
  assertHubSubjectUser,
  HubLegacyOperationRetiredError,
  HubSubjectClassificationRequiredError,
  sameHubSubject,
} from '../../../domain/identity/hub-general-context'
import type {
  CreateCommentInput,
  CreateThreadInput,
  DeleteOwnCommentInput,
  DeleteOwnCommentOutcome,
  FirstVisibleCommentsOpts,
  JogoCitado,
  ListCommentsOpts,
  ListThreadsOpts,
} from '../../../domain/ports/thread-repository.port'
import type { Comment, Thread } from '../../../domain/thread/thread'
import { COMMENT_HIDDEN_BY_MOVE } from '../../../domain/thread/thread'
import { deleteOwnCommentInTransaction } from './comment-author-delete'
import { assertCommunityAgreementOn } from './community-agreements.repository'
import { lockContentThread } from './content-lock'
import { threadListScope } from './creator-game-scope'
import type { Database } from './db'
import { linkGeneralAttachments } from './general-attachment-binding'
import { assertGeneralParticipation } from './general-participation'
import {
  generalSubjectPredicate,
  projectGeneralSubjects,
  recordGeneralContentSubject,
  withGeneralContentEdit,
  withGeneralHubOperation,
} from './general-subject-context'
import { ownMuralBandFilter } from './mural-band-filter.sql'
import { type CommentRow, channels, comments, spaces, type ThreadRow, threads } from './schema'
import {
  authorDeletedWithReplies,
  commentPage,
  DrizzleThreadRepository,
  firstVisibleCommentFilters,
  readCitedGames,
} from './thread.repository'

const toThread = (r: ThreadRow): Thread => ({
  ...r,
  studioMeta: r.studioMeta ?? null,
  authorGrade: isInstitutionGrade(r.authorGrade) ? r.authorGrade : null,
})
const toComment = (r: CommentRow): Comment => ({
  ...r,
  hiddenByMove: r.movedAt !== null || r.moderationSource === COMMENT_HIDDEN_BY_MOVE,
})

/** Corte geral do mesmo port. Publicação/reservas continuam na implementação Root herdada. */
export class DrizzleGeneralThreadRepository extends DrizzleThreadRepository {
  override activityByAuthors(
    ..._input: Parameters<DrizzleThreadRepository['activityByAuthors']>
  ): ReturnType<DrizzleThreadRepository['activityByAuthors']> {
    throw new HubLegacyOperationRetiredError()
  }
  override listShowcaseByAuthors(
    ..._input: Parameters<DrizzleThreadRepository['listShowcaseByAuthors']>
  ): ReturnType<DrizzleThreadRepository['listShowcaseByAuthors']> {
    throw new HubLegacyOperationRetiredError()
  }
  constructor(
    private readonly generalDb: Database,
    clock: () => Date = () => new Date(),
  ) {
    super(generalDb, clock)
  }
  override setThreadStatus(
    ..._args: Parameters<DrizzleThreadRepository['setThreadStatus']>
  ): ReturnType<DrizzleThreadRepository['setThreadStatus']> {
    throw new HubLegacyOperationRetiredError()
  }
  override setCommentStatus(
    ..._args: Parameters<DrizzleThreadRepository['setCommentStatus']>
  ): ReturnType<DrizzleThreadRepository['setCommentStatus']> {
    throw new HubLegacyOperationRetiredError()
  }
  override setThreadPinned(
    ..._args: Parameters<DrizzleThreadRepository['setThreadPinned']>
  ): ReturnType<DrizzleThreadRepository['setThreadPinned']> {
    throw new HubLegacyOperationRetiredError()
  }
  override setThreadLocked(
    ..._args: Parameters<DrizzleThreadRepository['setThreadLocked']>
  ): ReturnType<DrizzleThreadRepository['setThreadLocked']> {
    throw new HubLegacyOperationRetiredError()
  }
  override async citedShowcaseGames(
    playIds: readonly string[],
    audience: 'adult' | 'kids',
    context?: HubActorIdentityContext,
  ): Promise<JogoCitado[]> {
    if (playIds.length === 0) return []
    return withGeneralHubOperation(this.generalDb, context, undefined, async (scope) => {
      await scope.budget()
      return readCitedGames(scope.tx, playIds, audience)
    })
  }
  override async hasVisibleShowcasePlayId(
    playId: string,
    countHit = false,
    audience?: 'adult' | 'kids',
    context?: HubActorIdentityContext,
  ) {
    if (countHit) throw new HubLegacyOperationRetiredError()
    return withGeneralHubOperation(this.generalDb, context, undefined, async (scope) => {
      await scope.budget()
      const [row] = await scope.tx
        .select({
          id: threads.id,
          authorId: threads.authorId,
          authorAccountId: threads.authorAccountId,
          authorDisplayName: threads.authorDisplayName,
          playsCount: threads.playsCount,
        })
        .from(threads)
        .innerJoin(channels, eq(channels.id, threads.channelId))
        .innerJoin(spaces, eq(spaces.id, channels.spaceId))
        .where(
          and(
            eq(threads.playId, playId),
            eq(threads.isShowcase, true),
            eq(threads.status, 'visible'),
            isNull(spaces.institutionId),
            audience ? eq(spaces.audience, audience) : undefined,
          ),
        )
        .limit(1)
      if (row) {
        await scope.budget()
        await projectGeneralSubjects(scope.tx, 'thread', [row])
      }
      return {
        visible: Boolean(row),
        authorDisplayName: row?.authorDisplayName ?? null,
        authorId: row?.authorId ?? null,
        authorAccountId: row?.authorAccountId ?? null,
        playsCount: row?.playsCount ?? 0,
      }
    })
  }
  override async latestActivityByChannel(
    channelIds: string[],
    context?: HubActorIdentityContext,
    muralBand?: AgeBand,
  ): Promise<Map<string, Date>> {
    return withGeneralHubOperation(this.generalDb, context, undefined, async (scope) => {
      const result = new Map<string, Date>()
      if (!channelIds.length) return result
      await scope.budget()
      const rows = await scope.tx
        .select({ id: threads.channelId, last: max(threads.lastActivityAt) })
        .from(threads)
        .where(
          and(
            inArray(threads.channelId, channelIds),
            eq(threads.status, 'visible'),
            muralBand ? eq(threads.publishedKidsBand, muralBand) : undefined,
          ),
        )
        .groupBy(threads.channelId)
      for (const row of rows) if (row.last) result.set(row.id, row.last)
      return result
    })
  }
  override async unreadCountByChannel(
    since: ReadonlyMap<string, Date>,
    cap: number,
    context?: HubActorIdentityContext,
    muralBand?: AgeBand,
  ): Promise<Map<string, number>> {
    return withGeneralHubOperation(this.generalDb, context, undefined, async (scope) => {
      const result = new Map<string, number>()
      if (since.size === 0) return result
      await scope.budget()
      // Uma consulta agrupada para a lista de canais (nunca uma por canal).
      const rows = await scope.tx
        .select({ id: threads.channelId, n: count() })
        .from(threads)
        .where(
          and(
            eq(threads.status, 'visible'),
            muralBand ? eq(threads.publishedKidsBand, muralBand) : undefined,
            or(
              ...[...since].map(([channelId, at]) =>
                and(eq(threads.channelId, channelId), gt(threads.lastActivityAt, at)),
              ),
            ),
          ),
        )
        .groupBy(threads.channelId)
      for (const row of rows) if (row.n > 0) result.set(row.id, Math.min(Number(row.n), cap))
      return result
    })
  }
  override async createThread(input: CreateThreadInput): Promise<Thread> {
    const { subject, context } = assertHubSubjectUser(input.context, input.authorId)
    if (input.authorAccountId !== subject.creatorAccountSnapshotId)
      throw new HubSubjectClassificationRequiredError()
    return withGeneralHubOperation(this.generalDb, input.context, input.authorId, async (scope) => {
      await scope.budget()
      await assertGeneralParticipation(scope, context, input.channelId, 'post')
      await assertCommunityAgreementOn(scope, context, input.channelId)
      await scope.budget()
      const [row] = await scope.tx
        .insert(threads)
        .values({
          id: input.id,
          channelId: input.channelId,
          authorId: input.authorId,
          authorAccountId: subject.creatorAccountSnapshotId,
          authorDisplayName: input.authorDisplayName,
          authorPublic: input.authorPublic,
          title: input.title,
          slug: input.slug,
          body: input.body,
          status: input.status,
          publishedKidsBand: input.publishedKidsBand ?? null,
          playId: input.playId ?? null,
          createdAt: input.now,
          lastActivityAt: input.now,
        })
        .returning()
      if (!row) throw new ThreadNotFoundError()
      await recordGeneralContentSubject(scope, { kind: 'thread', id: row.id }, input.now)
      await linkGeneralAttachments(scope, input.attachmentIds, { kind: 'thread', id: row.id })
      return { ...toThread(row), authorSubject: scope.subject, viewerOwns: true }
    })
  }
  override async createComment(input: CreateCommentInput): Promise<Comment> {
    const { subject, context } = assertHubSubjectUser(input.context, input.authorId)
    if (input.authorAccountId !== subject.creatorAccountSnapshotId)
      throw new HubSubjectClassificationRequiredError()
    return withGeneralHubOperation(this.generalDb, input.context, input.authorId, async (scope) => {
      const thread = await lockContentThread(scope.tx, input.threadId)
      if (
        !thread ||
        thread.channelId !== input.expectedChannelId ||
        thread.status !== 'visible' ||
        (thread.isLocked && !input.allowLocked)
      )
        throw new ConcurrencyConflictError()
      await assertGeneralParticipation(scope, context, thread.channelId, 'post')
      await assertCommunityAgreementOn(scope, context, thread.channelId)
      if (input.replyToId) {
        const [reply] = await scope.tx
          .select({ id: comments.id })
          .from(comments)
          .where(
            and(
              eq(comments.id, input.replyToId),
              eq(comments.threadId, thread.id),
              eq(comments.status, 'visible'),
              isNull(comments.movedAt),
            ),
          )
          .for('update')
        if (!reply) throw new CommentNotFoundError()
      }
      await scope.budget()
      const [row] = await scope.tx
        .insert(comments)
        .values({
          id: input.id,
          threadId: thread.id,
          originChannelId: thread.channelId,
          authorId: input.authorId,
          authorAccountId: subject.creatorAccountSnapshotId,
          authorDisplayName: input.authorDisplayName,
          authorPublic: input.authorPublic,
          body: input.body,
          status: input.status,
          replyToId: input.replyToId,
          playId: input.playId ?? null,
          createdAt: input.now,
        })
        .returning()
      if (!row) throw new CommentNotFoundError()
      await recordGeneralContentSubject(scope, { kind: 'comment', id: row.id }, input.now)
      if (row.status === 'visible')
        await scope.tx
          .update(threads)
          .set({ commentCount: sql`${threads.commentCount}+1`, lastActivityAt: input.now })
          .where(eq(threads.id, thread.id))
      await linkGeneralAttachments(scope, input.attachmentIds, { kind: 'comment', id: row.id })
      return { ...toComment(row), authorSubject: scope.subject, viewerOwns: true }
    })
  }
  override async findThreadById(
    id: string,
    context?: HubActorIdentityContext,
  ): Promise<Thread | null> {
    return withGeneralHubOperation(this.generalDb, context, undefined, async (scope) => {
      const [row] = await scope.tx.select().from(threads).where(eq(threads.id, id)).limit(1)
      return row
        ? ((await projectGeneralSubjects(scope.tx, 'thread', [toThread(row)]))[0] ?? null)
        : null
    })
  }
  override async findCommentById(
    id: string,
    context?: HubActorIdentityContext,
  ): Promise<Comment | null> {
    return withGeneralHubOperation(this.generalDb, context, undefined, async (scope) => {
      const [row] = await scope.tx.select().from(comments).where(eq(comments.id, id)).limit(1)
      return row
        ? ((await projectGeneralSubjects(scope.tx, 'comment', [toComment(row)]))[0] ?? null)
        : null
    })
  }
  override async updateThread(thread: Thread, context?: HubActorIdentityContext): Promise<boolean> {
    const current = assertHubSubjectUser(context).context
    return withGeneralContentEdit(
      this.generalDb,
      context,
      { kind: 'thread', id: thread.id },
      async (scope, binding) => {
        const row = await lockContentThread(scope.tx, thread.id)
        if (!row || row.channelId !== thread.channelId) return false
        if (sameHubSubject(scope.subject, binding))
          await assertCommunityAgreementOn(scope, current, row.channelId)
        if (
          row.authorId !== binding.subjectId ||
          row.authorAccountId !== binding.creatorAccountSnapshotId
        )
          throw new HubSubjectClassificationRequiredError()
        await scope.budget()
        const rows = await scope.tx
          .update(threads)
          .set({
            body: thread.body,
            status: thread.status,
            editedAt: thread.editedAt,
            version: thread.version + 1,
          })
          .where(
            and(
              eq(threads.id, thread.id),
              eq(threads.version, thread.version),
              eq(threads.channelId, thread.channelId),
            ),
          )
          .returning({ id: threads.id })
        return rows.length > 0
      },
    )
  }
  override async updateComment(
    comment: Comment,
    expectedChannelId: string,
    context?: HubActorIdentityContext,
  ): Promise<boolean> {
    const current = assertHubSubjectUser(context).context
    return withGeneralContentEdit(
      this.generalDb,
      context,
      { kind: 'comment', id: comment.id },
      async (scope, binding) => {
        const thread = await lockContentThread(scope.tx, comment.threadId)
        if (!thread || thread.channelId !== expectedChannelId) return false
        if (sameHubSubject(scope.subject, binding))
          await assertCommunityAgreementOn(scope, current, thread.channelId)
        const [stored] = await scope.tx
          .select()
          .from(comments)
          .where(eq(comments.id, comment.id))
          .limit(1)
        if (
          !stored ||
          stored.authorId !== binding.subjectId ||
          stored.authorAccountId !== binding.creatorAccountSnapshotId
        )
          throw new HubSubjectClassificationRequiredError()
        await scope.budget()
        const rows = await scope.tx
          .update(comments)
          .set({
            body: comment.body,
            status: comment.status,
            editedAt: comment.editedAt,
            version: comment.version + 1,
          })
          .where(
            and(
              eq(comments.id, comment.id),
              eq(comments.threadId, thread.id),
              eq(comments.version, comment.version),
              isNull(comments.movedAt),
            ),
          )
          .returning({ id: comments.id })
        if (rows.length > 0 && stored.status === 'visible' && comment.status === 'pending')
          await scope.tx
            .update(threads)
            .set({ commentCount: sql`greatest(0, ${threads.commentCount} - 1)` })
            .where(eq(threads.id, thread.id))
        return rows.length > 0
      },
    )
  }
  /**
   * O autor apaga a própria resposta (Mesa da família, lote 5). Só o sujeito do vínculo: a
   * equipe, que o `withGeneralContentEdit` deixa editar, apaga pela moderação, nunca por aqui.
   */
  override async deleteOwnComment(input: DeleteOwnCommentInput): Promise<DeleteOwnCommentOutcome> {
    return withGeneralContentEdit(
      this.generalDb,
      input.context,
      { kind: 'comment', id: input.commentId },
      async (scope, binding) => {
        if (!sameHubSubject(scope.subject, binding))
          throw new HubSubjectClassificationRequiredError()
        await scope.budget()
        return deleteOwnCommentInTransaction(scope.tx, {
          commentId: input.commentId,
          expectedChannelId: input.expectedChannelId,
          now: input.now,
          author: {
            authorId: binding.subjectId,
            authorAccountId: binding.creatorAccountSnapshotId,
          },
        })
      },
    )
  }
  override async listByAuthor(
    authorId: string,
    limit: number,
    context?: HubActorIdentityContext,
    muralBand?: AgeBand | null,
  ): Promise<Thread[]> {
    return withGeneralHubOperation(this.generalDb, context, authorId, async (scope) => {
      await scope.budget()
      const rows = await scope.tx
        .select()
        .from(threads)
        .where(
          and(
            eq(threads.status, 'visible'),
            ownMuralBandFilter(muralBand),
            eq(threads.authorId, authorId),
            generalSubjectPredicate('thread', sql`${threads.id}`, scope.subject),
          ),
        )
        .orderBy(desc(threads.lastActivityAt), desc(threads.id))
        .limit(limit)
      return projectGeneralSubjects(scope.tx, 'thread', rows.map(toThread))
    })
  }
  override async listThreads(
    channelId: string,
    opts: ListThreadsOpts,
  ): Promise<{ items: Thread[]; hasMore: boolean; total?: number }> {
    return withGeneralHubOperation(this.generalDb, opts.context, opts.viewerId, async (scope) => {
      const vis =
        or(
          eq(threads.status, 'visible'),
          and(
            eq(threads.status, 'pending'),
            opts.includeAllPending &&
              ['admin', 'superadmin', 'staff'].includes(opts.context?.currentRole ?? '')
              ? sql`true`
              : generalSubjectPredicate('thread', sql`${threads.id}`, scope.subject),
          ),
        ) ?? sql`false`
      // Filtro do desafio mensal (prateleira do Mural) e os do mural da instituição (lote 17: o ano,
      // "Os meus" e, na clínica, só quem participa agora). Tudo entra no mesmo `and`.
      const filters: SQL[] = []
      const scopeFilter = threadListScope(channelId, opts)
      if (opts.challengeKey) filters.push(eq(threads.challengeKey, opts.challengeKey))
      if (opts.grade) filters.push(eq(threads.authorGrade, opts.grade))
      if (opts.authorId)
        filters.push(generalSubjectPredicate('thread', sql`${threads.id}`, scope.subject))
      if (opts.authorIds)
        filters.push(
          opts.authorIds.length ? inArray(threads.authorId, [...opts.authorIds]) : sql`false`,
        )
      if (opts.participantsOfSpace)
        filters.push(
          sql`${threads.authorId} in(select wp.profile_id from hub.wall_participants wp where wp.space_id=${opts.participantsOfSpace}::uuid)`,
        )
      // "Sem resposta" (lote 5): combina com "Os meus" e com a ordem.
      if (opts.unansweredOnly) filters.push(eq(threads.commentCount, 0))
      const challenge = filters.length > 0 ? and(...filters) : undefined
      // O total da lista inteira (Tema do mês, lote 5): os mesmos filtros, sem cursor nem limite.
      let total: number | undefined
      if (opts.countTotal) {
        await scope.budget()
        const [row] = await scope.tx
          .select({ n: count() })
          .from(threads)
          .where(and(scopeFilter, vis, challenge))
        total = Number(row?.n ?? 0)
      }
      const withTotal = <T extends object>(page: T) =>
        total === undefined ? page : { ...page, total }
      const sort = opts.sort ?? 'activity'
      if (sort !== 'activity') {
        // Filtros do Mural ("Novidades" e "Mais jogados"): ordem ÚNICA, sem puxar os
        // fixados para o topo. Desempate sempre por `created_at` e depois `id`, então a
        // chave é total e o cursor nunca pula nem repete um item entre páginas.
        // ⚠️ Parâmetros do `sql` cru com CAST explícito e o timestamp em ISO: bindar um
        // `Date` cru num `sql` já quebrou só no container de produção (ver o CLAUDE.md).
        const where: SQL[] = [scopeFilter, vis]
        if (challenge) where.push(challenge)
        const c = opts.cursor
        if (c) {
          const t = sql`${c.t.toISOString()}::timestamptz`
          const id = sql`${c.id}::uuid`
          where.push(
            sort === 'plays'
              ? sql`(${threads.playsCount}, ${threads.createdAt}, ${threads.id}) < (${c.n ?? 0}::int, ${t}, ${id})`
              : sql`(${threads.createdAt}, ${threads.id}) < (${t}, ${id})`,
          )
        }
        const order =
          sort === 'plays'
            ? [desc(threads.playsCount), desc(threads.createdAt), desc(threads.id)]
            : [desc(threads.createdAt), desc(threads.id)]
        await scope.budget()
        const rows = await scope.tx
          .select()
          .from(threads)
          .where(and(...where))
          .orderBy(...order)
          .limit(opts.limit + 1)
        return withTotal({
          items: await projectGeneralSubjects(
            scope.tx,
            'thread',
            rows.slice(0, opts.limit).map(toThread),
          ),
          hasMore: rows.length > opts.limit,
        })
      }
      // Página 1 (sem cursor): os FIXADOS vêm primeiro (sempre visíveis).
      const pinned =
        opts.cursor === null
          ? await scope.tx
              .select()
              .from(threads)
              .where(and(scopeFilter, eq(threads.isPinned, true), vis, challenge))
              .orderBy(desc(threads.lastActivityAt), desc(threads.id))
          : []

      const where: SQL[] = [scopeFilter, eq(threads.isPinned, false), vis]
      if (challenge) where.push(challenge)
      if (opts.cursor) {
        // Row comparison: (last_activity_at, id) < (cursor) → próxima página (desc).
        // ⚠️ ISO + cast, NUNCA o `Date` cru: o postgres.js recusa `Date` como parâmetro de
        // `sql` ("Received an instance of Date"). A 2ª página do Clube e do Mural caía aqui
        // desde sempre; o teste SQL das ordens (tests/db) foi quem pegou, em 09/2026.
        where.push(
          sql`(${threads.lastActivityAt}, ${threads.id}) < (${opts.cursor.t.toISOString()}::timestamptz, ${opts.cursor.id}::uuid)`,
        )
      }
      await scope.budget()
      const rows = await scope.tx
        .select()
        .from(threads)
        .where(and(...where))
        .orderBy(desc(threads.lastActivityAt), desc(threads.id))
        .limit(opts.limit + 1)

      const hasMore = rows.length > opts.limit
      const page = rows.slice(0, opts.limit)
      return withTotal({
        items: await projectGeneralSubjects(scope.tx, 'thread', [...pinned, ...page].map(toThread)),
        hasMore,
      })
    })
  }
  override async listComments(
    threadId: string,
    opts: ListCommentsOpts,
  ): Promise<{ items: Comment[]; hasMore: boolean }> {
    return withGeneralHubOperation(this.generalDb, opts.context, opts.viewerId, async (scope) => {
      const where: SQL[] = [
        eq(comments.threadId, threadId),
        or(
          eq(comments.status, 'visible'),
          and(
            eq(comments.status, 'pending'),
            opts.includeAllPending &&
              ['admin', 'superadmin', 'staff'].includes(opts.context?.currentRole ?? '')
              ? sql`true`
              : generalSubjectPredicate('comment', sql`${comments.id}`, scope.subject),
          ),
        ) as SQL,
      ]
      // Mesa da família, lote 5: a resposta que o autor apagou e que ainda tem resposta visível
      // entra como marca ("Resposta apagada"), só quando a leitura pede.
      if (opts.includeAuthorDeleted) where[1] = or(where[1], authorDeletedWithReplies) as SQL
      where.push(sql`${comments.movedAt} is null`)
      if (opts.participantsOfSpace)
        where.push(
          sql`${comments.authorId} in(select wp.profile_id from hub.wall_participants wp where wp.space_id=${opts.participantsOfSpace}::uuid)`,
        )
      // ISO + cast pelo mesmo motivo da listagem de tópicos: `Date` cru num `sql` quebra
      // no postgres.js, e o "Carregar mais respostas" morria na 2ª página. `desc` (lote 5) pagina
      // pelo `before`; o `after` crescente continua igual.
      const page = commentPage(opts)
      where.push(...page.where)
      await scope.budget()
      const rows = await scope.tx
        .select()
        .from(comments)
        .where(and(...where))
        .orderBy(...page.orderBy)
        .limit(opts.limit + 1)
      const hasMore = rows.length > opts.limit
      return {
        items: await projectGeneralSubjects(
          scope.tx,
          'comment',
          rows.slice(0, opts.limit).map(toComment),
        ),
        hasMore,
      }
    })
  }

  /** O primeiro comentário visível de cada tópico, numa leitura só (cartão do Mural do Construtor). */
  override async firstVisibleComments(
    threadIds: string[],
    opts: FirstVisibleCommentsOpts,
  ): Promise<Comment[]> {
    if (threadIds.length === 0) return []
    return withGeneralHubOperation(this.generalDb, opts.context, opts.viewerId, async (scope) => {
      await scope.budget()
      const rows = await scope.tx
        .selectDistinctOn([comments.threadId])
        .from(comments)
        .where(and(...firstVisibleCommentFilters(threadIds, opts)))
        .orderBy(comments.threadId, asc(comments.createdAt), asc(comments.id))
      return projectGeneralSubjects(scope.tx, 'comment', rows.map(toComment))
    })
  }
}
