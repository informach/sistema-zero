import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { canonicalJson } from '@sistemazero/core/creations'
import { ShowcasePublicationNotificationSchema } from '@sistemazero/core/hub-showcase-delivery'
import { isInstitutionGrade } from '@sistemazero/core/institutions'
import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNull,
  lt,
  max,
  or,
  type SQL,
  sql,
} from 'drizzle-orm'
import {
  ConcurrencyConflictError,
  DuplicateSlugError,
  PostingNotAllowedError,
} from '../../../domain/hub-errors'
import type { HubActorIdentityContext } from '../../../domain/identity/hub-actor-identity'
import {
  HubLegacyOperationRetiredError,
  type HubSubjectSnapshot,
} from '../../../domain/identity/hub-general-context'
import { studioPublicationEventAt } from '../../../domain/ports/studio-event-repository.port'
import type {
  StudioReservationInput,
  StudioReservationOutcome,
} from '../../../domain/ports/studio-reservation-repository.port'
import type {
  AuthorActivity,
  ContentMutationScope,
  CreateCommentInput,
  CreateShowcaseThreadInput,
  CreateThreadInput,
  DeleteOwnCommentInput,
  DeleteOwnCommentOutcome,
  FirstVisibleCommentsOpts,
  JogoCitado,
  ListCommentsOpts,
  ListThreadsOpts,
  MoveShowcaseThreadInput,
  ShowcaseSourceRow,
  ThreadRepository,
  UpdateShowcaseThreadInput,
} from '../../../domain/ports/thread-repository.port'
import type { FamilyShowcaseReadContext } from '../../../domain/showcase/family-showcase-read-context'
import {
  captureLearningPublicationAuthority,
  type LearningPublicationAuthority,
  learningPublicationNotification,
  learningPublicationOriginAccountId,
} from '../../../domain/showcase/learning-publication-authority'
import { COMMENT_HIDDEN_BY_MOVE, type Comment, type Thread } from '../../../domain/thread/thread'
import { lockContentThread, lockStudioAccount } from './content-lock'
import { transitionCommentInTransaction, transitionThreadInTransaction } from './content-transition'
import { publicTeamGame, threadListScope } from './creator-game-scope'
import type { Database } from './db'
import { readFamilyShowcase } from './family-showcase.reader'
import { projectGeneralSubjects, recordPublicationGeneralSubject } from './general-subject-context'
import {
  recordLearningPublicationSubject,
  requireLearningPublicationSubject,
} from './learning-publication-subject'
import { assertLearningSubjectOpen, lockLearningSubject } from './learning-subject-lock'
import { ownMuralBandFilter } from './mural-band-filter.sql'

export { lockStudioAccount } from './content-lock'

import { isUniqueViolation } from './pg-errors'
import {
  accountDeletionFences,
  attachments,
  type CommentRow,
  channels,
  comments,
  reactions,
  showcaseDeliveries,
  spaces,
  studioPublicationEvents,
  studioPublicationReservations,
  type ThreadRow,
  threads,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Estados em que um post de vitrine ainda representa o projeto (pode ser atualizado). */
const LINKABLE_STATUSES: Thread['status'][] = ['visible', 'hidden', 'pending']

async function assertStudioAccount(tx: Transaction, accountId: string) {
  await lockStudioAccount(tx, accountId)
  const [fence] = await tx
    .select()
    .from(accountDeletionFences)
    .where(eq(accountDeletionFences.accountId, accountId))
    .limit(1)
  if (fence) throw new PostingNotAllowedError('Conta em exclusão')
}

/** Reserva nativa guarda a origem do dado. A sessão do responsável continua apenas na prova atual. */
async function lockStudioPublicationOrigin(tx: Transaction, input: StudioReservationInput) {
  if (!input.learningAuthority) {
    if (input.accountId === null)
      throw new PostingNotAllowedError('A reserva sem conta exige uma fonte qualificada.')
    return assertStudioAccount(tx, input.accountId)
  }
  const source = input.learningAuthority.source
  if (
    input.accountId !== learningPublicationOriginAccountId(input.learningAuthority) ||
    input.audience !== source.payload.audience
  )
    throw new PostingNotAllowedError('A origem da reserva não corresponde ao projeto conferido.')
  if (input.accountId !== null) await lockStudioAccount(tx, input.accountId)
}

const toThread = (r: ThreadRow): Thread => ({
  id: r.id,
  version: r.version,
  channelId: r.channelId,
  authorId: r.authorId,
  authorAccountId: r.authorAccountId,
  title: r.title,
  slug: r.slug,
  body: r.body,
  isPinned: r.isPinned,
  isLocked: r.isLocked,
  status: r.status,
  commentCount: r.commentCount,
  isShowcase: r.isShowcase,
  publishedKidsBand: r.publishedKidsBand,
  authorDisplayName: r.authorDisplayName,
  authorPublic: r.authorPublic,
  coverImageUrl: r.coverImageUrl,
  playId: r.playId,
  playsCount: r.playsCount,
  challengeKey: r.challengeKey,
  studioMeta: r.studioMeta ?? null,
  authorship: r.authorship ?? null,
  origem: r.origem ?? null,
  gameUpdatedAt: r.gameUpdatedAt ?? null,
  authorGrade: isInstitutionGrade(r.authorGrade) ? r.authorGrade : null,
  lastActivityAt: r.lastActivityAt,
  createdAt: r.createdAt,
  editedAt: r.editedAt,
})

const toComment = (r: CommentRow): Comment => ({
  id: r.id,
  version: r.version,
  threadId: r.threadId,
  authorId: r.authorId,
  authorAccountId: r.authorAccountId,
  authorDisplayName: r.authorDisplayName,
  authorPublic: r.authorPublic,
  hiddenByMove: r.movedAt !== null || r.moderationSource === COMMENT_HIDDEN_BY_MOVE,
  authorDeletedAt: r.authorDeletedAt ?? null,
  body: r.body,
  status: r.status,
  replyToId: r.replyToId,
  playId: r.playId ?? null,
  createdAt: r.createdAt,
  editedAt: r.editedAt,
})

/** Os jogos do Mural citados numa conversa que ainda estão no ar (24/12/2026). */
export async function readCitedGames(
  db: Pick<Database, 'select'>,
  playIds: readonly string[],
  audience: 'adult' | 'kids',
): Promise<JogoCitado[]> {
  const rows = await db
    .select({ playId: threads.playId, titulo: threads.title, capa: threads.coverImageUrl })
    .from(threads)
    .innerJoin(channels, eq(channels.id, threads.channelId))
    .innerJoin(spaces, eq(spaces.id, channels.spaceId))
    .where(
      and(
        inArray(threads.playId, [...new Set(playIds)]),
        eq(threads.isShowcase, true),
        eq(threads.status, 'visible'),
        isNull(spaces.institutionId),
        eq(spaces.audience, audience),
      ),
    )
  return rows.flatMap((row) => (row.playId ? [{ ...row, playId: row.playId }] : []))
}

/**
 * Clínica (lote 17): só o conteúdo de quem é participante AGORA do servidor. Tirar a autorização
 * tira da vista os jogos e os comentários daquela criança (regra adotada 61). Cast explícito no
 * `sql` cru, como no resto do arquivo.
 */
function participantAuthor(
  column: typeof threads.authorId | typeof comments.authorId,
  spaceId: string,
): SQL {
  return sql`${column} in (select wp.profile_id from hub.wall_participants wp where wp.space_id = ${spaceId}::uuid)`
}

/** visível OU pendente do próprio viewer (ou TODOS pendentes p/ staff). */
function threadVisibility(opts: { viewerId: string; includeAllPending: boolean }): SQL {
  const pendingArm = opts.includeAllPending
    ? eq(threads.status, 'pending')
    : and(eq(threads.status, 'pending'), eq(threads.authorId, opts.viewerId))
  return or(eq(threads.status, 'visible'), pendingArm) as SQL
}

function commentVisibility(opts: { viewerId: string; includeAllPending: boolean }): SQL {
  const pendingArm = opts.includeAllPending
    ? eq(comments.status, 'pending')
    : and(eq(comments.status, 'pending'), eq(comments.authorId, opts.viewerId))
  return or(eq(comments.status, 'visible'), pendingArm) as SQL
}

/**
 * Mesa da família, lote 5: a resposta que o AUTOR apagou e que ainda tem resposta visível
 * apontando para ela. Entra na lista só com `includeAuthorDeleted` (a tela diz "Resposta
 * apagada"); a apagada sem resposta some, como sempre (nem o pendente apagado vira marca).
 */
export const authorDeletedWithReplies: SQL = sql`(${comments.status} = 'deleted' and ${comments.authorDeletedAt} is not null and exists(select 1 from hub.comments r where r.reply_to_id = ${comments.id} and r.status = 'visible' and r.moved_at is null))`

/**
 * Mesa da família, lote 5: a posição e a ordem da página de respostas. Crescente (a de sempre)
 * segue o `after`; decrescente ("Mais recentes") segue o `before`. ISO + cast, nunca `Date` cru.
 */
export function commentPage(opts: ListCommentsOpts): { where: SQL[]; orderBy: SQL[] } {
  if (opts.order === 'desc')
    return {
      where: opts.before
        ? [
            sql`(${comments.createdAt}, ${comments.id}) < (${opts.before.t.toISOString()}::timestamptz, ${opts.before.id}::uuid)`,
          ]
        : [],
      orderBy: [desc(comments.createdAt), desc(comments.id)],
    }
  return {
    where: opts.after
      ? [
          sql`(${comments.createdAt}, ${comments.id}) > (${opts.after.t.toISOString()}::timestamptz, ${opts.after.id}::uuid)`,
        ]
      : [],
    orderBy: [asc(comments.createdAt), asc(comments.id)],
  }
}

/** O filtro do primeiro comentário do cartão: só o visível, fora da troca, dos participantes. */
export function firstVisibleCommentFilters(
  threadIds: string[],
  opts: FirstVisibleCommentsOpts,
): SQL[] {
  const where: SQL[] = [
    inArray(comments.threadId, threadIds),
    eq(comments.status, 'visible'),
    sql`${comments.movedAt} is null`,
  ]
  if (opts.participantsOfSpace)
    where.push(participantAuthor(comments.authorId, opts.participantsOfSpace))
  return where
}

export class DrizzleThreadRepository implements ThreadRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  private publicationTransaction<T>(
    authority: LearningPublicationAuthority | undefined,
    expected: {
      authorId: string
      accountId?: string | null
      courseId?: string
      /** Sem autoridade, o público declarado decide se o autor é o sujeito adulto (002). */
      audience?: 'kids' | 'adult'
    },
    work: (tx: Transaction) => Promise<T>,
  ): Promise<T> {
    const { audience: declaredAudience, ...authorityExpected } = expected
    const current = authority
      ? captureLearningPublicationAuthority(authority, authorityExpected, this.clock)
      : null
    return this.db.transaction(async (tx) => {
      current?.assertCurrent()
      if (current) {
        await lockLearningSubject(tx, current.source.identity)
        current.assertCurrent()
        await assertLearningSubjectOpen(tx, current.source.identity)
        current.assertCurrent()
      } else if (
        declaredAudience === 'adult' &&
        expected.accountId &&
        expected.authorId === expected.accountId
      ) {
        // Remoção adulta V2 (Reviews046, 002, 07/12/2026): a publicação adulta sem autoridade usa a
        // mesma trava da purga e recusa depois do recibo, em vez de gravar o adulto de novo.
        const adult = { kind: 'adult_account' as const, accountId: expected.accountId }
        await lockLearningSubject(tx, adult)
        await assertLearningSubjectOpen(tx, adult)
      }
      const result = await work(tx)
      // Inclui a espera por locks e todos os efeitos: expirar aqui desfaz a TX inteira.
      current?.assertCurrent()
      return result
    })
  }

  async createThread(input: CreateThreadInput): Promise<Thread> {
    try {
      // Cria o tópico E vincula os anexos na MESMA transação — sem janela de
      // crash que deixe um post sem os próprios anexos (eles ficariam órfãos).
      return await this.db.transaction(async (tx) => {
        const [row] = await tx
          .insert(threads)
          .values({
            id: input.id,
            version: 0,
            channelId: input.channelId,
            authorId: input.authorId,
            authorAccountId: input.authorAccountId,
            authorDisplayName: input.authorDisplayName,
            authorPublic: input.authorPublic,
            title: input.title,
            slug: input.slug,
            body: input.body,
            isPinned: false,
            isLocked: false,
            status: input.status,
            publishedKidsBand: input.publishedKidsBand ?? null,
            commentCount: 0,
            // Referência opcional a um jogo do Mural (já validada pelo service).
            playId: input.playId ?? null,
            lastActivityAt: input.now,
            createdAt: input.now,
            editedAt: null,
          })
          .returning()
        const thread = toThread(row as ThreadRow)
        if (input.attachmentIds.length > 0) {
          await tx
            .update(attachments)
            .set({ threadId: thread.id, status: 'ready' })
            .where(
              and(
                inArray(attachments.id, input.attachmentIds),
                eq(attachments.status, 'pending_upload'),
              ),
            )
        }
        return thread
      })
    } catch (error) {
      if (isUniqueViolation(error)) throw new DuplicateSlugError()
      throw error
    }
  }

  async createShowcaseThread(
    input: CreateShowcaseThreadInput,
  ): Promise<{ thread: Thread; deduped: boolean }> {
    input = structuredClone(input)
    return this.publicationTransaction(
      input.learningAuthority,
      { authorId: input.authorId, courseId: input.coursePublication?.courseId },
      async (tx) => {
        return this.createShowcaseInTransaction(tx, input)
      },
    )
  }

  private async createShowcaseInTransaction(tx: Transaction, input: CreateShowcaseThreadInput) {
    if (input.learningAuthority) {
      const source = input.learningAuthority.source,
        identity = source.identity,
        origin =
          identity.kind === 'learner_profile'
            ? identity.creatorAccountSnapshotId
            : identity.accountId,
        publication = input.coursePublication
      if (
        input.authorAccountId !== origin ||
        !publication ||
        publication.userId !== input.authorId ||
        publication.accountId !== origin ||
        publication.courseId !== source.payload.courseId ||
        publication.audience !== source.payload.audience
      )
        throw new PostingNotAllowedError(
          'A origem da publicação não corresponde ao projeto conferido.',
        )
    }
    // O post novo passa a representar o projeto: quem tinha a chave vira post comum
    // ("Publicar como jogo novo", ou duas primeiras publicações em corrida).
    if (input.showcaseSourceKey) {
      const [holder] = await tx
        .select({ id: threads.id, key: threads.showcaseIdempotencyKey })
        .from(threads)
        .where(eq(threads.showcaseSourceKey, input.showcaseSourceKey))
        .limit(1)
      if (holder)
        await requireLearningPublicationSubject(
          tx,
          { kind: 'thread', id: holder.id },
          input.learningAuthority,
        )
      if (holder && holder.key !== input.idempotencyKey)
        await tx
          .update(threads)
          .set({ showcaseSourceKey: null })
          .where(eq(threads.showcaseSourceKey, input.showcaseSourceKey))
    }
    // Idempotente pela chave: dois publish concorrentes (duplo-clique/re-conclusão)
    // → só um insere; o outro recupera o existente. NASCE `visible` (aparece na hora).
    const inserted = await tx
      .insert(threads)
      .values({
        id: input.id,
        version: 0,
        channelId: input.channelId,
        authorId: input.authorId,
        authorAccountId: input.authorAccountId ?? null,
        title: input.title,
        slug: input.slug,
        body: input.body,
        isPinned: false,
        isLocked: false,
        status: input.status ?? 'visible',
        publishedKidsBand: input.publishedKidsBand ?? null,
        commentCount: 0,
        isShowcase: true,
        authorDisplayName: input.authorDisplayName,
        authorPublic: input.authorPublic,
        coverImageUrl: input.coverImageUrl,
        playId: input.playId,
        challengeKey: input.challengeKey ?? null,
        studioMeta: input.studioMeta ?? null,
        authorship: input.authorship ?? null,
        origem: input.origem ?? null,
        showcaseIdempotencyKey: input.idempotencyKey,
        showcaseSourceKey: input.showcaseSourceKey ?? null,
        authorGrade: input.authorGrade ?? null,
        lastActivityAt: input.now,
        createdAt: input.now,
        editedAt: null,
      })
      .onConflictDoNothing({ target: threads.showcaseIdempotencyKey })
      .returning()
    // Conflito na chave → já publicado; devolve o original.
    const existing =
      inserted[0] ??
      (
        await tx
          .select()
          .from(threads)
          .where(eq(threads.showcaseIdempotencyKey, input.idempotencyKey))
          .limit(1)
      )[0]
    if (!existing) throw new Error('Showcase transaction did not resolve a thread')
    if (inserted.length)
      await recordLearningPublicationSubject(
        tx,
        { kind: 'thread', id: existing.id },
        input.learningAuthority,
        input.now,
      )
    else
      await requireLearningPublicationSubject(
        tx,
        { kind: 'thread', id: existing.id },
        input.learningAuthority,
      )
    if (
      input.learningAuthority &&
      (existing.authorId !== input.authorId ||
        existing.authorAccountId !== input.authorAccountId ||
        existing.channelId !== input.channelId ||
        (existing.publishedKidsBand ?? null) !== (input.publishedKidsBand ?? null))
    )
      throw new PostingNotAllowedError('A publicação pertence a outra origem.')
    if (input.coursePublication) {
      const notification = input.learningAuthority
        ? learningPublicationNotification(input.learningAuthority, existing)
        : ShowcasePublicationNotificationSchema.parse(input.coursePublication)
      await tx
        .insert(showcaseDeliveries)
        .values({
          threadId: existing.id,
          userId: notification.userId,
          accountId: notification.accountId,
          courseId: notification.courseId,
          audience: notification.audience,
          publication: 'publication' in notification ? notification.publication : null,
          nextAttemptAt: input.now,
        })
        .onConflictDoNothing({ target: showcaseDeliveries.threadId })
    }
    return { thread: toThread(existing), deduped: inserted.length === 0 }
  }

  async prepareStudioPublication(input: StudioReservationInput): Promise<StudioReservationOutcome> {
    const captured = structuredClone(input)
    try {
      return await this.publicationTransaction(
        captured.learningAuthority,
        {
          authorId: captured.authorId,
          ...(captured.learningAuthority
            ? {}
            : { accountId: captured.accountId, audience: captured.audience }),
        },
        async (tx) => {
          await lockStudioPublicationOrigin(tx, captured)
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`hub-studio-key:${captured.idempotencyKey}`}, 0))`,
          )
          const [saved] = await tx
            .select()
            .from(studioPublicationReservations)
            .where(
              or(
                eq(studioPublicationReservations.scopeKey, captured.scopeKey),
                eq(studioPublicationReservations.idempotencyKey, captured.idempotencyKey),
              ),
            )
            .for('update')
          if (saved) {
            await requireLearningPublicationSubject(
              tx,
              { kind: 'reservation', id: saved.id },
              captured.learningAuthority,
            )
            if (
              saved.authorId !== captured.authorId ||
              (saved.accountId !== null && saved.accountId !== captured.accountId) ||
              saved.audience !== captured.audience
            )
              throw new PostingNotAllowedError('Reserva pertence a outro autor')
            if (saved.semanticHash !== captured.semanticHash) throw new ConcurrencyConflictError()
            if (saved.phase !== 'reserved') {
              const [thread] = saved.threadId
                ? await tx.select().from(threads).where(eq(threads.id, saved.threadId)).limit(1)
                : []
              if (thread)
                await requireLearningPublicationSubject(
                  tx,
                  { kind: 'thread', id: thread.id },
                  captured.learningAuthority,
                )
              if (
                saved.phase === 'retired' ||
                !thread ||
                thread.status === 'deleted' ||
                thread.status === 'rejected'
              )
                return {
                  state: 'retired',
                  playId: saved.playId,
                  thread: thread ? toThread(thread) : null,
                }
              return { state: 'finalized', thread: toThread(thread), deduped: true }
            }
            if (
              saved.scopeKey !== captured.scopeKey ||
              saved.idempotencyKey !== captured.idempotencyKey ||
              saved.semanticHash !== captured.semanticHash ||
              saved.snapshotHash !== captured.snapshotHash ||
              saved.context !== captured.context ||
              (captured.livePlayId && saved.playId !== captured.livePlayId)
            )
              throw new ConcurrencyConflictError()
            return {
              state: 'reserved',
              reservationId: saved.id,
              playId: saved.playId,
              snapshotHash: captured.snapshotHash,
            }
          }
          // Existing posts are references only; they are not evidence of artifact ownership.
          const [existing] = await tx
            .select()
            .from(threads)
            .where(eq(threads.showcaseIdempotencyKey, captured.idempotencyKey))
            .limit(1)
          if (existing) {
            await requireLearningPublicationSubject(
              tx,
              { kind: 'thread', id: existing.id },
              captured.learningAuthority,
            )
            if (existing.authorId !== captured.authorId)
              throw new PostingNotAllowedError('Autor divergente')
            if (!existing.playId) throw new ConcurrencyConflictError()
            const retired = existing.status === 'deleted' || existing.status === 'rejected'
            await tx.insert(studioPublicationReservations).values({
              id: captured.id,
              idempotencyKey: captured.idempotencyKey,
              playId: existing.playId,
              authorId: captured.authorId,
              accountId: captured.learningAuthority ? captured.accountId : null,
              audience: captured.audience,
              phase: retired ? 'retired' : 'finalized',
              threadId: existing.id,
              createdAt: captured.now,
              updatedAt: captured.now,
            })
            await recordLearningPublicationSubject(
              tx,
              { kind: 'reservation', id: captured.id },
              captured.learningAuthority,
              captured.now,
            )
            return retired
              ? { state: 'retired', playId: existing.playId, thread: toThread(existing) }
              : { state: 'finalized', thread: toThread(existing), deduped: true }
          }
          const playId = captured.livePlayId ?? randomUUID()
          // Live IDs come from a signed Members claim, but cannot alias another post/reservation.
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`hub-studio-play:${playId}`}, 0))`,
          )
          const [playThread] = await tx
            .select({ id: threads.id })
            .from(threads)
            .where(eq(threads.playId, playId))
            .limit(1)
          const [playReservation] = await tx
            .select({ id: studioPublicationReservations.id })
            .from(studioPublicationReservations)
            .where(eq(studioPublicationReservations.playId, playId))
            .limit(1)
          if (playThread || playReservation) throw new ConcurrencyConflictError()
          await tx.insert(studioPublicationReservations).values({
            id: captured.id,
            scopeKey: captured.scopeKey,
            idempotencyKey: captured.idempotencyKey,
            playId,
            authorId: captured.authorId,
            accountId: captured.accountId,
            audience: captured.audience,
            context: captured.context,
            semanticHash: captured.semanticHash,
            snapshotHash: captured.snapshotHash,
            phase: 'reserved',
            createdAt: captured.now,
            updatedAt: captured.now,
          })
          await recordLearningPublicationSubject(
            tx,
            { kind: 'reservation', id: captured.id },
            captured.learningAuthority,
            captured.now,
          )
          return {
            state: 'reserved',
            reservationId: captured.id,
            playId,
            snapshotHash: captured.snapshotHash,
          }
        },
      )
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConcurrencyConflictError()
      throw error
    }
  }

  async finalizeStudioPublication(
    reservationId: string,
    input: StudioReservationInput,
    thread: CreateShowcaseThreadInput,
  ) {
    const captured = structuredClone(input),
      candidate = structuredClone(thread)
    return this.publicationTransaction(
      captured.learningAuthority,
      {
        authorId: captured.authorId,
        ...(captured.learningAuthority
          ? {}
          : { accountId: captured.accountId, audience: captured.audience }),
        courseId: candidate.coursePublication?.courseId,
      },
      async (tx) => {
        if (
          canonicalJson(captured.learningAuthority ?? null) !==
          canonicalJson(candidate.learningAuthority ?? null)
        )
          throw new ConcurrencyConflictError()
        await lockStudioPublicationOrigin(tx, captured)
        const [saved] = await tx
          .select()
          .from(studioPublicationReservations)
          .where(eq(studioPublicationReservations.id, reservationId))
          .for('update')
        if (
          !saved ||
          saved.authorId !== captured.authorId ||
          saved.accountId !== captured.accountId ||
          saved.audience !== captured.audience
        )
          throw new PostingNotAllowedError('Reserva inválida')
        await requireLearningPublicationSubject(
          tx,
          { kind: 'reservation', id: saved.id },
          captured.learningAuthority,
        )
        if (
          saved.scopeKey !== captured.scopeKey ||
          saved.idempotencyKey !== captured.idempotencyKey ||
          saved.semanticHash !== captured.semanticHash ||
          saved.snapshotHash !== captured.snapshotHash ||
          saved.context !== captured.context ||
          saved.playId !== candidate.playId
        )
          throw new ConcurrencyConflictError()
        if (saved.phase !== 'reserved') {
          const [existing] = saved.threadId
            ? await tx.select().from(threads).where(eq(threads.id, saved.threadId)).limit(1)
            : []
          if (
            !existing ||
            (captured.expectedChannelId && existing.channelId !== captured.expectedChannelId) ||
            (captured.expectedPublishedBand !== undefined &&
              (existing.publishedKidsBand ?? null) !== captured.expectedPublishedBand)
          )
            throw new ConcurrencyConflictError()
          await requireLearningPublicationSubject(
            tx,
            { kind: 'thread', id: existing.id },
            captured.learningAuthority,
          )
          return { thread: toThread(existing), deduped: true }
        }
        const result = await this.createShowcaseInTransaction(tx, candidate)
        if (result.thread.playId !== saved.playId) throw new ConcurrencyConflictError()
        // Achados 1 e 2: o Estúdio livre e a oficina gravam quem publicou (a aula usa a prova).
        if (candidate.generalSubject && !candidate.learningAuthority && !result.deduped)
          await recordPublicationGeneralSubject(
            tx,
            candidate.generalSubject,
            result.thread.id,
            captured.now,
          )
        for (const event of candidate.studioEvents ?? [])
          await tx
            .insert(studioPublicationEvents)
            .values({
              eventId: `studio:${result.thread.id}:${event.kind}`,
              threadId: result.thread.id,
              event: studioPublicationEventAt(event, result.thread.createdAt.toISOString()),
              nextAttemptAt: captured.now,
            })
            .onConflictDoNothing()
        await tx
          .update(studioPublicationReservations)
          .set({ phase: 'finalized', threadId: result.thread.id, updatedAt: captured.now })
          .where(eq(studioPublicationReservations.id, saved.id))
        return result
      },
    )
  }

  async citedShowcaseGames(
    playIds: readonly string[],
    audience: 'adult' | 'kids',
    _context?: HubActorIdentityContext,
  ): Promise<JogoCitado[]> {
    return playIds.length === 0 ? [] : readCitedGames(this.db, playIds, audience)
  }

  async hasVisibleShowcasePlayId(
    playId: string,
    countHit = false,
    audience?: 'adult' | 'kids',
  ): Promise<{
    visible: boolean
    authorSubject?: HubSubjectSnapshot | null
    authorDisplayName: string | null
    authorId: string | null
    authorAccountId: string | null
    playsCount: number
  }> {
    const audienceScope =
      audience === undefined
        ? undefined
        : or(
            publicTeamGame,
            sql`exists (
      select 1 from hub.channels c join hub.spaces s on s.id = c.space_id
      where c.id = ${threads.channelId} and s.audience = ${audience}
    )`,
          )
    if (countHit) {
      // Hit FUNDIDO no resolve (1 round-trip): o RETURNING responde o "visível?"
      // (+ o 1º nome do autor p/ a página pública) e o UPDATE conta a jogada. NÃO
      // bump-a `version` — jogar não é edição (um play concorrente não pode fazer a
      // moderação/edição dar 409). O RETURNING também devolve o count NOVO + os
      // snapshots do autor: o crossing exato de 10/100 (marco de plays) é do chamador.
      const rows = await this.db
        .update(threads)
        .set({ playsCount: sql`${threads.playsCount} + 1` })
        .where(
          and(
            eq(threads.playId, playId),
            eq(threads.isShowcase, true),
            eq(threads.status, 'visible'),
            audienceScope,
          ),
        )
        .returning({
          id: threads.id,
          authorDisplayName: threads.authorDisplayName,
          authorId: threads.authorId,
          authorAccountId: threads.authorAccountId,
          playsCount: threads.playsCount,
        })
      const hit = rows[0]
      const [qualified] = hit ? await projectGeneralSubjects(this.db, 'thread', [hit]) : []
      return {
        visible: rows.length > 0,
        authorSubject: qualified?.authorSubject ?? null,
        authorDisplayName: hit?.authorDisplayName ?? null,
        authorId: hit?.authorId ?? null,
        authorAccountId: hit?.authorAccountId ?? null,
        playsCount: hit?.playsCount ?? 0,
      }
    }
    const [row] = await this.db
      .select({
        id: threads.id,
        authorDisplayName: threads.authorDisplayName,
        authorId: threads.authorId,
        authorAccountId: threads.authorAccountId,
        playsCount: threads.playsCount,
      })
      .from(threads)
      .where(
        and(
          eq(threads.playId, playId),
          eq(threads.isShowcase, true),
          eq(threads.status, 'visible'),
          audienceScope,
        ),
      )
      .limit(1)
    const [qualified] = row ? await projectGeneralSubjects(this.db, 'thread', [row]) : []
    return {
      visible: Boolean(row),
      authorSubject: qualified?.authorSubject ?? null,
      authorDisplayName: row?.authorDisplayName ?? null,
      authorId: row?.authorId ?? null,
      authorAccountId: row?.authorAccountId ?? null,
      playsCount: row?.playsCount ?? 0,
    }
  }

  async showcaseCoverReference(playId: string, audience: 'adult' | 'kids') {
    const [reservation] = await this.db
      .select({ phase: studioPublicationReservations.phase })
      .from(studioPublicationReservations)
      .where(
        and(
          eq(studioPublicationReservations.playId, playId),
          eq(studioPublicationReservations.audience, audience),
        ),
      )
      .limit(1)
    if (reservation?.phase === 'reserved')
      return { status: 'pending' as const, coverImageUrl: null }
    const [row] = await this.db
      .select({ status: threads.status, coverImageUrl: threads.coverImageUrl })
      .from(threads)
      .where(
        and(
          eq(threads.playId, playId),
          eq(threads.isShowcase, true),
          sql`exists (
            select 1 from hub.channels c join hub.spaces s on s.id = c.space_id
            where c.id = ${threads.channelId} and s.audience = ${audience}
          )`,
        ),
      )
      .limit(1)
    if (reservation?.phase === 'retired' && row?.status !== 'deleted' && row?.status !== 'rejected')
      return { status: 'deleted' as const, coverImageUrl: null }
    return {
      status: row?.status ?? (reservation ? ('deleted' as const) : ('absent' as const)),
      coverImageUrl: row?.coverImageUrl ?? null,
    }
  }

  async listShowcaseByAuthors(
    authorIds: string[],
    from: Date,
    to: Date,
  ): Promise<Array<{ authorId: string; title: string; playId: string | null; createdAt: Date }>> {
    if (authorIds.length === 0) return []
    // Usa o threads_author_status_idx (autor+status); a janela é curta (1 semana).
    const rows = await this.db
      .select({
        authorId: threads.authorId,
        title: threads.title,
        playId: threads.playId,
        createdAt: threads.createdAt,
      })
      .from(threads)
      .where(
        and(
          inArray(threads.authorId, authorIds),
          eq(threads.isShowcase, true),
          eq(threads.status, 'visible'),
          gte(threads.createdAt, from),
          lt(threads.createdAt, to),
        ),
      )
      .orderBy(desc(threads.createdAt))
    return rows
  }

  async publicPortfolio(
    authorId: string,
    cursor: { at: string; id: string } | null,
    limit: number,
  ) {
    const rows = await this.db
      .select({
        id: threads.id,
        title: threads.title,
        playId: threads.playId,
        coverImageUrl: threads.coverImageUrl,
        createdAt: threads.createdAt,
        cursorAt: sql<string>`to_char(${threads.createdAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
        publishedKidsBand: threads.publishedKidsBand,
      })
      .from(threads)
      .innerJoin(channels, eq(channels.id, threads.channelId))
      .innerJoin(spaces, eq(spaces.id, channels.spaceId))
      .where(
        and(
          eq(threads.authorId, authorId),
          eq(threads.isShowcase, true),
          eq(threads.status, 'visible'),
          eq(spaces.audience, 'kids'),
          isNull(spaces.institutionId),
          cursor
            ? sql`(${threads.createdAt}, ${threads.id}) < (${cursor.at}::timestamptz, ${cursor.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(desc(threads.createdAt), desc(threads.id))
      .limit(limit + 1)
    return { items: rows.slice(0, limit), hasMore: rows.length > limit }
  }

  async listShowcaseByAuthor(
    authorId: string,
    limit: number,
    audience?: 'adult' | 'kids',
    scope: 'all' | 'public' = 'all',
  ): Promise<
    Array<{ title: string; playId: string | null; coverImageUrl: string | null; createdAt: Date }>
  > {
    // Usa o threads_author_status_idx (autor+status). SEM janela — o perfil público
    // mostra a vitrine INTEIRA do autor, com a CAPA (a variante do report dos pais a omite).
    const rows = await this.db
      .select({
        title: threads.title,
        playId: threads.playId,
        coverImageUrl: threads.coverImageUrl,
        createdAt: threads.createdAt,
      })
      .from(threads)
      .where(
        and(
          eq(threads.authorId, authorId),
          eq(threads.isShowcase, true),
          eq(threads.status, 'visible'),
          audience === undefined
            ? undefined
            : sql`exists (select 1 from hub.channels c join hub.spaces s on s.id = c.space_id where c.id = ${threads.channelId} and s.audience = ${audience})`,
          // O perfil público (lote 17, regra adotada 67) só lê murais SEM instituição.
          scope === 'public'
            ? sql`exists (select 1 from hub.channels c join hub.spaces s on s.id = c.space_id where c.id = ${threads.channelId} and s.institution_id is null)`
            : undefined,
        ),
      )
      .orderBy(desc(threads.createdAt))
      .limit(limit)
    return rows
  }

  async listFamilyShowcase(
    context: FamilyShowcaseReadContext,
    limit: number,
    cursor?: import('@sistemazero/core/family-membership').FamilyShowcaseCursor | null,
  ) {
    return readFamilyShowcase(this.db, context, limit, cursor)
  }

  async showcaseStatsByAuthor(authorId: string): Promise<{ published: number; plays: number }> {
    // Agregado NO banco (usa o threads_author_status_idx): "seus jogos já foram
    // jogados N vezes" do card de jornada — nunca lista threads p/ somar no app.
    const [row] = await this.db
      .select({
        published: sql<number>`count(*)::int`,
        plays: sql<number>`coalesce(sum(${threads.playsCount}), 0)::int`,
      })
      .from(threads)
      .where(
        and(
          eq(threads.authorId, authorId),
          eq(threads.isShowcase, true),
          eq(threads.status, 'visible'),
        ),
      )
    return { published: row?.published ?? 0, plays: row?.plays ?? 0 }
  }

  async activityByAuthors(authorIds: string[]): Promise<AuthorActivity[]> {
    if (authorIds.length === 0) return []
    // 3 agregações EM LOTE (GROUP BY por autor — nunca N+1). "Clube" = conteúdo
    // APROVADO (`visible`, mesma régua do XP do Clube); vitrine fica de fora dos
    // números do Clube e entra nos do Mural. Contagens em `::int` e soma via
    // `coalesce(sum(...), 0)::int` (o `sum` tipado do drizzle devolveria STRING);
    // `max(coluna)` tipado mapeia p/ Date (mesmo padrão do latestActivityByChannel).
    // As três agregações não compartilham transação nem dependem entre si.
    const [clubThreadRows, clubCommentRows, showcaseRows] = await Promise.all([
      this.db
        .select({
          authorId: threads.authorId,
          count: sql<number>`count(*)::int`,
          last: max(threads.createdAt),
        })
        .from(threads)
        .where(
          and(
            inArray(threads.authorId, authorIds),
            eq(threads.isShowcase, false),
            eq(threads.status, 'visible'),
          ),
        )
        .groupBy(threads.authorId),
      // Comentário só conta quando ele E o tópico-pai do Clube estão visíveis.
      this.db
        .select({
          authorId: comments.authorId,
          count: sql<number>`count(*)::int`,
          last: max(comments.createdAt),
        })
        .from(comments)
        .innerJoin(threads, eq(comments.threadId, threads.id))
        .where(
          and(
            inArray(comments.authorId, authorIds),
            eq(comments.status, 'visible'),
            eq(threads.status, 'visible'),
            eq(threads.isShowcase, false),
          ),
        )
        .groupBy(comments.authorId),
      this.db
        .select({
          authorId: threads.authorId,
          count: sql<number>`count(*)::int`,
          plays: sql<number>`coalesce(sum(${threads.playsCount}), 0)::int`,
          last: max(threads.createdAt),
        })
        .from(threads)
        .where(
          and(
            inArray(threads.authorId, authorIds),
            eq(threads.isShowcase, true),
            eq(threads.status, 'visible'),
          ),
        )
        .groupBy(threads.authorId),
    ])

    const clubThreads = new Map(clubThreadRows.map((r) => [r.authorId, r]))
    const clubComments = new Map(clubCommentRows.map((r) => [r.authorId, r]))
    const showcases = new Map(showcaseRows.map((r) => [r.authorId, r]))
    // Régua das rotas em lote: TODO authorId pedido volta (sem atividade → zeros/nulls).
    return authorIds.map((authorId) => {
      const ct = clubThreads.get(authorId)
      const cc = clubComments.get(authorId)
      const sc = showcases.get(authorId)
      const lastThread = ct?.last ?? null
      const lastComment = cc?.last ?? null
      const lastClubActivityAt =
        lastThread && lastComment
          ? lastThread > lastComment
            ? lastThread
            : lastComment
          : (lastThread ?? lastComment)
      return {
        authorId,
        clubThreads: ct?.count ?? 0,
        clubComments: cc?.count ?? 0,
        lastClubActivityAt,
        showcasePublished: sc?.count ?? 0,
        showcasePlays: sc?.plays ?? 0,
        lastShowcaseAt: sc?.last ?? null,
      }
    })
  }

  async findThreadById(id: string): Promise<Thread | null> {
    const [row] = await this.db.select().from(threads).where(eq(threads.id, id)).limit(1)
    return row ? toThread(row) : null
  }

  async findShowcaseByAuthorPlayId(authorId: string, playId: string): Promise<Thread | null> {
    const [row] = await this.db
      .select()
      .from(threads)
      .where(
        and(
          eq(threads.authorId, authorId),
          eq(threads.playId, playId),
          eq(threads.isShowcase, true),
        ),
      )
      .orderBy(desc(threads.createdAt))
      .limit(1)
    return row ? toThread(row) : null
  }

  async moveShowcaseThread(input: MoveShowcaseThreadInput): Promise<{ thread: Thread } | null> {
    const now = new Date(input.now.getTime())
    return this.db.transaction(async (tx) => {
      const current = await lockContentThread(tx, input.threadId)
      // Só post no ar muda de mural: trocar não pode ser um jeito de fugir da moderação.
      if (
        current?.status !== 'visible' ||
        current.authorId !== input.authorId ||
        !current.isShowcase
      )
        return null
      // Todos os comentários conservam a cerca, inclusive os já moderados. Motivo e recurso
      // não são reescritos; origem legada desconhecida permanece NULL.
      await tx
        .update(comments)
        .set({
          movedAt: sql`coalesce(${comments.movedAt}, ${now.toISOString()}::timestamptz)`,
          version: sql`${comments.version} + 1`,
          status: sql`case when ${comments.status} in ('visible', 'pending') then 'hidden' else ${comments.status} end`,
          moderationSource: sql`case when ${comments.status} in ('visible', 'pending') then ${COMMENT_HIDDEN_BY_MOVE} else ${comments.moderationSource} end`,
        })
        .where(eq(comments.threadId, current.id))
      // As reações do post e dos comentários dele ficam para trás (apagadas).
      await tx
        .delete(reactions)
        .where(
          or(
            and(eq(reactions.targetType, 'thread'), eq(reactions.targetId, current.id)),
            and(
              eq(reactions.targetType, 'comment'),
              sql`${reactions.targetId} in (select c.id from hub.comments c where c.thread_id = ${current.id}::uuid)`,
            ),
          ),
        )
      // O MESMO registro muda de canal: id, play_id, capa, versões, jogadas, chave do projeto e a
      // reserva continuam apontando para ele. Nada vai à fila de limpeza dos arquivos.
      const [row] = await tx
        .update(threads)
        .set({
          channelId: input.toChannelId,
          status: input.status ?? current.status,
          publishedKidsBand: input.publishedKidsBand ?? current.publishedKidsBand,
          authorGrade: input.authorGrade,
          challengeKey: null,
          isPinned: false,
          commentCount: 0,
          createdAt: now,
          lastActivityAt: now,
          version: current.version + 1,
        })
        .where(eq(threads.id, current.id))
        .returning()
      return row ? { thread: toThread(row) } : null
    })
  }

  async findShowcaseSourcesByKeys(
    authorId: string,
    sourceKeys: readonly string[],
  ): Promise<ShowcaseSourceRow[]> {
    if (sourceKeys.length === 0) return []
    const rows = await this.db
      .select({
        sourceKey: threads.showcaseSourceKey,
        threadId: threads.id,
        channelId: threads.channelId,
        playId: threads.playId,
        status: threads.status,
      })
      .from(threads)
      .where(
        and(
          inArray(threads.showcaseSourceKey, [...sourceKeys]),
          eq(threads.authorId, authorId),
          eq(threads.isShowcase, true),
          inArray(threads.status, LINKABLE_STATUSES),
        ),
      )
    return rows.flatMap((row) =>
      row.sourceKey
        ? [{ ...row, sourceKey: row.sourceKey, status: row.status as Thread['status'] }]
        : [],
    )
  }

  async findShowcaseBySourceKey(
    sourceKey: string,
    learningAuthority?: LearningPublicationAuthority,
  ): Promise<Thread | null> {
    if (learningAuthority) {
      const identity = learningAuthority.source.identity
      return this.publicationTransaction(
        learningAuthority,
        {
          authorId: identity.kind === 'learner_profile' ? identity.profileId : identity.accountId,
        },
        async (tx) => {
          const [row] = await tx
            .select()
            .from(threads)
            .where(
              and(
                eq(threads.showcaseSourceKey, sourceKey),
                eq(threads.isShowcase, true),
                inArray(threads.status, LINKABLE_STATUSES),
              ),
            )
            .limit(1)
          if (!row) return null
          await requireLearningPublicationSubject(
            tx,
            { kind: 'thread', id: row.id },
            learningAuthority,
          )
          return toThread(row)
        },
      )
    }
    const [row] = await this.db
      .select()
      .from(threads)
      .where(
        and(
          eq(threads.showcaseSourceKey, sourceKey),
          eq(threads.isShowcase, true),
          inArray(threads.status, LINKABLE_STATUSES),
        ),
      )
      .limit(1)
    return row ? toThread(row) : null
  }

  async adoptShowcaseSource(
    authorId: string,
    playId: string,
    sourceKey: string,
    learningAuthority?: LearningPublicationAuthority,
  ): Promise<Thread | null> {
    try {
      return await this.publicationTransaction(learningAuthority, { authorId }, async (tx) => {
        const [row] = await tx
          .update(threads)
          .set({ showcaseSourceKey: sourceKey })
          .where(
            and(
              eq(threads.authorId, authorId),
              eq(threads.playId, playId),
              eq(threads.isShowcase, true),
              inArray(threads.status, LINKABLE_STATUSES),
              sql`${threads.showcaseSourceKey} is null`,
            ),
          )
          .returning()
        if (row)
          await requireLearningPublicationSubject(
            tx,
            { kind: 'thread', id: row.id },
            learningAuthority,
          )
        return row ? toThread(row) : null
      })
    } catch (error) {
      // Outro post já representa o projeto (corrida): ele vence, este fica como está.
      if (isUniqueViolation(error))
        return this.findShowcaseBySourceKey(sourceKey, learningAuthority)
      throw error
    }
  }

  async findFinalizedReservationThread(authorId: string, context: string): Promise<Thread | null> {
    const [row] = await this.db
      .select({ thread: threads })
      .from(studioPublicationReservations)
      .innerJoin(threads, eq(threads.id, studioPublicationReservations.threadId))
      .where(
        and(
          eq(studioPublicationReservations.authorId, authorId),
          eq(studioPublicationReservations.context, context),
          eq(studioPublicationReservations.phase, 'finalized'),
          eq(threads.isShowcase, true),
          inArray(threads.status, LINKABLE_STATUSES),
        ),
      )
      .orderBy(desc(threads.createdAt))
      .limit(1)
    return row ? toThread(row.thread) : null
  }

  async updateShowcaseThread(
    input: UpdateShowcaseThreadInput,
  ): Promise<{ thread: Thread; previousCoverUrl: string | null } | null> {
    input = structuredClone(input)
    return this.publicationTransaction(
      input.learningAuthority,
      { authorId: input.authorId },
      async (tx) => {
        const [current] = await tx
          .select()
          .from(threads)
          .where(
            and(
              eq(threads.showcaseSourceKey, input.sourceKey),
              eq(threads.authorId, input.authorId),
              eq(threads.playId, input.playId),
              eq(threads.channelId, input.expectedChannelId),
              input.expectedPublishedBand !== undefined
                ? sql`${threads.publishedKidsBand} is not distinct from ${input.expectedPublishedBand}`
                : undefined,
              eq(threads.isShowcase, true),
              inArray(threads.status, LINKABLE_STATUSES),
            ),
          )
          .for('update')
          .limit(1)
        if (!current) return null
        await requireLearningPublicationSubject(
          tx,
          { kind: 'thread', id: current.id },
          input.learningAuthority,
        )
        const set: Partial<typeof threads.$inferInsert> = {
          body: input.body,
          status:
            input.status === 'pending' && current.status === 'visible' ? 'pending' : current.status,
          studioMeta: input.studioMeta,
          ...(input.authorship !== undefined ? { authorship: input.authorship } : {}),
          // A publicação de agora traz a origem inteira (a descrição nova não leva mais a frase).
          origem: input.origem ?? null,
          gameUpdatedAt: input.now,
          version: current.version + 1,
        }
        if (input.title) set.title = input.title
        if (input.coverImageUrl) set.coverImageUrl = input.coverImageUrl
        const [row] = await tx
          .update(threads)
          .set(set)
          .where(eq(threads.id, current.id))
          .returning()
        if (!row) return null
        const replaced =
          input.coverImageUrl && current.coverImageUrl !== input.coverImageUrl
            ? current.coverImageUrl
            : null
        return { thread: toThread(row), previousCoverUrl: replaced }
      },
    )
  }

  async touchShowcaseGame(authorId: string, playId: string, now: Date): Promise<boolean> {
    const rows = await this.db
      .update(threads)
      .set({ gameUpdatedAt: now })
      .where(
        and(
          eq(threads.authorId, authorId),
          eq(threads.playId, playId),
          eq(threads.isShowcase, true),
          inArray(threads.status, LINKABLE_STATUSES),
        ),
      )
      .returning({ id: threads.id })
    return rows.length > 0
  }

  async listByAuthor(
    authorId: string,
    limit: number,
    _context?: HubActorIdentityContext,
    muralBand?: AgeBand | null,
  ): Promise<Thread[]> {
    // Só VISÍVEIS do próprio autor (usa o threads_author_status_idx), mais recentes
    // primeiro. Alimenta o sino "novas respostas nas suas conversas" — o app diffa o
    // commentCount contra um baseline local.
    const rows = await this.db
      .select()
      .from(threads)
      .where(
        and(
          eq(threads.authorId, authorId),
          eq(threads.status, 'visible'),
          ownMuralBandFilter(muralBand),
        ),
      )
      .orderBy(desc(threads.lastActivityAt), desc(threads.id))
      .limit(limit)
    return rows.map(toThread)
  }

  async listThreads(
    channelId: string,
    opts: ListThreadsOpts,
  ): Promise<{ items: Thread[]; hasMore: boolean; total?: number }> {
    const vis = threadVisibility(opts)
    // Filtro do desafio mensal (prateleira do Mural) e os do mural da instituição (lote 17: o ano,
    // "Os meus" e, na clínica, só quem participa agora). Tudo entra no mesmo `and`.
    const filters: SQL[] = []
    const scopeFilter = threadListScope(channelId, opts)
    if (opts.challengeKey) filters.push(eq(threads.challengeKey, opts.challengeKey))
    if (opts.grade) filters.push(eq(threads.authorGrade, opts.grade))
    if (opts.authorId) filters.push(eq(threads.authorId, opts.authorId))
    if (opts.authorIds)
      filters.push(
        opts.authorIds.length ? inArray(threads.authorId, [...opts.authorIds]) : sql`false`,
      )
    if (opts.participantsOfSpace)
      filters.push(participantAuthor(threads.authorId, opts.participantsOfSpace))
    // "Sem resposta" (lote 5): combina com "Os meus" e com a ordem.
    if (opts.unansweredOnly) filters.push(eq(threads.commentCount, 0))
    const challenge = filters.length > 0 ? and(...filters) : undefined
    // O total da lista inteira (Tema do mês, lote 5): os mesmos filtros, sem cursor nem limite.
    const total = opts.countTotal
      ? await this.db
          .select({ n: count() })
          .from(threads)
          .where(and(scopeFilter, vis, challenge))
          .then(([row]) => Number(row?.n ?? 0))
      : undefined
    const withTotal = <T extends object>(page: T) =>
      total === undefined ? page : { ...page, total }
    const sort = opts.sort ?? 'activity'
    if (sort !== 'activity') {
      // Filtros do Mural ("Novidades" e "Mais jogados"): ordem ÚNICA, sem puxar os
      // fixados para o topo. Desempate sempre por `created_at` e depois `id`, então a
      // chave é total e o cursor nunca pula nem repete um item entre páginas.
      // ⚠️ Parâmetros do `sql` cru com CAST explícito e o timestamp em ISO: bindar um
      // `Date` cru num `sql` já quebrou só no container de produção (ver o CLAUDE.md).
      const where: SQL[] = [scopeFilter, vis as SQL]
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
      const rows = await this.db
        .select()
        .from(threads)
        .where(and(...where))
        .orderBy(...order)
        .limit(opts.limit + 1)
      return withTotal({
        items: rows.slice(0, opts.limit).map(toThread),
        hasMore: rows.length > opts.limit,
      })
    }
    // Página 1 (sem cursor): os FIXADOS vêm primeiro (sempre visíveis).
    const pinned =
      opts.cursor === null
        ? await this.db
            .select()
            .from(threads)
            .where(and(scopeFilter, eq(threads.isPinned, true), vis, challenge))
            .orderBy(desc(threads.lastActivityAt), desc(threads.id))
        : []

    const where: SQL[] = [scopeFilter, eq(threads.isPinned, false), vis as SQL]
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
    const rows = await this.db
      .select()
      .from(threads)
      .where(and(...where))
      .orderBy(desc(threads.lastActivityAt), desc(threads.id))
      .limit(opts.limit + 1)

    const hasMore = rows.length > opts.limit
    const page = rows.slice(0, opts.limit)
    return withTotal({ items: [...pinned, ...page].map(toThread), hasMore })
  }

  async latestActivityByChannel(
    channelIds: string[],
    _context?: HubActorIdentityContext,
    muralBand?: AgeBand,
  ): Promise<Map<string, Date>> {
    const map = new Map<string, Date>()
    if (channelIds.length === 0) return map
    const rows = await this.db
      .select({ channelId: threads.channelId, last: max(threads.lastActivityAt) })
      .from(threads)
      .where(
        and(
          inArray(threads.channelId, channelIds),
          eq(threads.status, 'visible'),
          muralBand ? eq(threads.publishedKidsBand, muralBand) : undefined,
        ),
      )
      .groupBy(threads.channelId)
    for (const r of rows) if (r.last) map.set(r.channelId, r.last)
    return map
  }

  async unreadCountByChannel(
    since: ReadonlyMap<string, Date>,
    cap: number,
    _context?: HubActorIdentityContext,
    muralBand?: AgeBand,
  ): Promise<Map<string, number>> {
    const result = new Map<string, number>()
    if (since.size === 0) return result
    const rows = await this.db
      .select({ channelId: threads.channelId, n: count() })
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
    for (const row of rows) if (row.n > 0) result.set(row.channelId, Math.min(Number(row.n), cap))
    return result
  }

  async updateThread(thread: Thread): Promise<boolean> {
    // Edição do autor: só corpo + editedAt (moderação tem métodos próprios).
    const rows = await this.db
      .update(threads)
      .set({ body: thread.body, editedAt: thread.editedAt, version: thread.version + 1 })
      .where(
        and(
          eq(threads.id, thread.id),
          eq(threads.version, thread.version),
          eq(threads.channelId, thread.channelId),
        ),
      )
      .returning({ id: threads.id })
    return rows.length > 0
  }

  async setThreadStatus(
    id: string,
    status: Thread['status'],
    fromStatuses: readonly Thread['status'][],
    now: Date,
    bumpActivity = false,
    scope?: ContentMutationScope,
  ): Promise<'updated' | 'not_found' | 'invalid_state'> {
    const transitionAt = new Date(now.getTime())
    const allowedStatuses = [...fromStatuses]
    return this.db.transaction((tx) =>
      transitionThreadInTransaction(
        tx,
        id,
        status,
        allowedStatuses,
        transitionAt,
        bumpActivity,
        scope,
      ),
    )
  }

  async setThreadPinned(id: string, pinned: boolean): Promise<boolean> {
    const rows = await this.db
      .update(threads)
      .set({ isPinned: pinned })
      .where(eq(threads.id, id))
      .returning({ id: threads.id })
    return rows.length > 0
  }

  async setThreadLocked(id: string, locked: boolean): Promise<boolean> {
    const rows = await this.db
      .update(threads)
      .set({ isLocked: locked })
      .where(eq(threads.id, id))
      .returning({ id: threads.id })
    return rows.length > 0
  }

  async setCommentStatus(
    id: string,
    status: Comment['status'],
    fromStatuses: readonly Comment['status'][],
    now: Date,
    scope?: ContentMutationScope,
  ): Promise<'updated' | 'not_found' | 'invalid_state'> {
    return this.db.transaction((tx) =>
      transitionCommentInTransaction(
        tx,
        id,
        status,
        [...fromStatuses],
        new Date(now.getTime()),
        scope,
      ),
    )
  }

  async createComment(input: CreateCommentInput): Promise<Comment> {
    return this.db.transaction(async (tx) => {
      const thread = await lockContentThread(tx, input.threadId)
      if (
        !thread ||
        thread.channelId !== input.expectedChannelId ||
        thread.status !== 'visible' ||
        (thread.isLocked && !input.allowLocked)
      )
        throw new ConcurrencyConflictError()
      const [row] = await tx
        .insert(comments)
        .values({
          id: input.id,
          version: 0,
          threadId: input.threadId,
          originChannelId: thread.channelId,
          authorId: input.authorId,
          authorAccountId: input.authorAccountId,
          authorDisplayName: input.authorDisplayName,
          authorPublic: input.authorPublic,
          body: input.body,
          status: input.status,
          replyToId: input.replyToId,
          playId: input.playId ?? null,
          createdAt: input.now,
          editedAt: null,
        })
        .returning()
      const comment = toComment(row as CommentRow)
      // Só comentário VISÍVEL move a atividade/contagem (pendente espera aprovação).
      if (input.status === 'visible') {
        await tx
          .update(threads)
          .set({
            commentCount: sql`${threads.commentCount} + 1`,
            lastActivityAt: input.now,
          })
          .where(eq(threads.id, input.threadId))
      }
      // Vincula os anexos na MESMA transação (atomicidade — ver createThread).
      if (input.attachmentIds.length > 0) {
        await tx
          .update(attachments)
          .set({ commentId: comment.id, status: 'ready' })
          .where(
            and(
              inArray(attachments.id, input.attachmentIds),
              eq(attachments.status, 'pending_upload'),
            ),
          )
      }
      return comment
    })
  }

  async findCommentById(id: string): Promise<Comment | null> {
    const [row] = await this.db.select().from(comments).where(eq(comments.id, id)).limit(1)
    return row ? toComment(row) : null
  }

  async listComments(
    threadId: string,
    opts: ListCommentsOpts,
  ): Promise<{ items: Comment[]; hasMore: boolean }> {
    const visibility = commentVisibility(opts) as SQL
    const where: SQL[] = [
      eq(comments.threadId, threadId),
      opts.includeAuthorDeleted ? (or(visibility, authorDeletedWithReplies) as SQL) : visibility,
    ]
    where.push(sql`${comments.movedAt} is null`)
    if (opts.participantsOfSpace)
      where.push(participantAuthor(comments.authorId, opts.participantsOfSpace))
    // ISO + cast pelo mesmo motivo da listagem de tópicos: `Date` cru num `sql` quebra
    // no postgres.js, e o "Carregar mais respostas" morria na 2ª página.
    const page = commentPage(opts)
    where.push(...page.where)
    const rows = await this.db
      .select()
      .from(comments)
      .where(and(...where))
      .orderBy(...page.orderBy)
      .limit(opts.limit + 1)
    const hasMore = rows.length > opts.limit
    return { items: rows.slice(0, opts.limit).map(toComment), hasMore }
  }

  async firstVisibleComments(
    threadIds: string[],
    opts: FirstVisibleCommentsOpts,
  ): Promise<Comment[]> {
    if (threadIds.length === 0) return []
    const rows = await this.db
      .selectDistinctOn([comments.threadId])
      .from(comments)
      .where(and(...firstVisibleCommentFilters(threadIds, opts)))
      .orderBy(comments.threadId, asc(comments.createdAt), asc(comments.id))
    return rows.map(toComment)
  }

  async updateComment(comment: Comment, expectedChannelId: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const thread = await lockContentThread(tx, comment.threadId)
      if (!thread || thread.channelId !== expectedChannelId) return false
      const rows = await tx
        .update(comments)
        .set({ body: comment.body, editedAt: comment.editedAt, version: comment.version + 1 })
        .where(
          and(
            eq(comments.id, comment.id),
            eq(comments.threadId, thread.id),
            eq(comments.version, comment.version),
            sql`${comments.movedAt} is null`,
          ),
        )
        .returning({ id: comments.id })
      return rows.length > 0
    })
  }

  /** Só o corte geral apaga pelo autor (o vínculo do sujeito decide quem é o dono). */
  async deleteOwnComment(_input: DeleteOwnCommentInput): Promise<DeleteOwnCommentOutcome> {
    throw new HubLegacyOperationRetiredError()
  }
}
