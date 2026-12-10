import { cohortCourseSource } from '@sistemazero/core/course/modality'
import type {
  LiveCohort,
  LiveEnrollment,
  LiveOccurrence,
  LiveSession,
} from '@sistemazero/core/live'
import { and, asc, eq, inArray, isNotNull, sql } from 'drizzle-orm'
import {
  LiveAccessError,
  LiveConflictError,
  LiveNotFoundError,
  LiveUnavailableError,
} from '../../../domain/live/live.errors'
import type { LiveOperationWindow } from '../../../domain/live/live-operation-window'
import { type LivePresenceRow, overlayPresence } from '../../../domain/live/presence'
import type {
  LiveAccessGrant,
  LiveCatalogQuery,
  LiveCohortAggregate,
  LivePresenceTouch,
  LiveRepository,
  LiveRoomRef,
} from '../../../domain/ports/live-repository.port'
import type { Database } from './db'
import { courseModality } from './live-course.repository'
import { queueLiveHomeCopyRetirements } from './live-home-copy-retirement.repository'
import {
  accountDeletionFences,
  courses,
  liveAccessGrants,
  liveAudit,
  liveCohorts,
  liveEnrollments,
  liveOccurrences,
  livePresence,
  liveReplayPositions,
  liveSessions,
} from './schema'
import { transientSqlFailure } from './transient-sql-failure'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Reader = Database | Transaction

/**
 * Loads a cohort aggregate through the given reader. Inside a transaction, pass the `tx`:
 * a second pool connection while a lock is held can exhaust the pool under load.
 */
export async function loadLiveCohort(
  db: Reader,
  id: string,
  window?: LiveOperationWindow,
): Promise<LiveCohortAggregate | null> {
  await beforeLiveSql(db, window)
  const row = (
    await db
      .select({ document: liveCohorts.document, slug: courses.slug })
      .from(liveCohorts)
      .leftJoin(courses, eq(courses.id, liveCohorts.courseId))
      .where(eq(liveCohorts.id, id))
  )[0]
  const cohort = row?.document
  if (!cohort) return null
  if (cohort.course && row?.slug) cohort.course = { ...cohort.course, slug: row.slug }
  await beforeLiveSql(db, window)
  const sessions = (await db.select().from(liveSessions).where(eq(liveSessions.cohortId, id)))
    .map((row) => row.document)
    .sort((a, b) => a.order - b.order)
  await beforeLiveSql(db, window)
  const enrollments = (
    await db.select().from(liveEnrollments).where(eq(liveEnrollments.cohortId, id))
  ).map((row) => row.document)
  await beforeLiveSql(db, window)
  const occurrences = (
    await db.select().from(liveOccurrences).where(eq(liveOccurrences.cohortId, id))
  ).map((row) => row.document)
  await beforeLiveSql(db, window)
  const grants =
    sessions.length === 0
      ? []
      : (
          await db
            .select()
            .from(liveAccessGrants)
            .where(
              inArray(
                liveAccessGrants.sessionId,
                sessions.map((session) => session.id),
              ),
            )
        ).map((row) => ({
          ...row,
          startsAt: row.startsAt.toISOString(),
          endsAt: row.endsAt.toISOString(),
          revokedAt: row.revokedAt?.toISOString() ?? null,
        }))
  await beforeLiveSql(db, window)
  const presence =
    occurrences.length === 0
      ? []
      : await db
          .select()
          .from(livePresence)
          .where(
            inArray(
              livePresence.occurrenceId,
              occurrences.map((occurrence) => occurrence.id),
            ),
          )
  return overlayPresence(
    { cohort, sessions, enrollments, occurrences, grants, audit: [] },
    presence.map((row) => ({
      occurrenceId: row.occurrenceId,
      actorId: row.actorId,
      seenAt: row.seenAt.toISOString(),
      activityAt: row.activityAt?.toISOString() ?? null,
    })),
  )
}

const iso = (value: string) => new Date(value).toISOString()

/**
 * The room of ONE encounter in ONE statement (one snapshot, one round trip): the cohort
 * document, the session, the occurrences of that session, the seats, this session's grants and
 * the presence rows. Nothing of the other encounters is read.
 */
export async function loadLiveRoom(
  db: Reader,
  ref: LiveRoomRef,
  window?: LiveOperationWindow,
): Promise<LiveCohortAggregate | null> {
  await beforeLiveSql(db, window)
  const session =
    'sessionId' in ref
      ? sql`s.id = ${ref.sessionId}::uuid`
      : sql`s.id = (select o.session_id from members.live_occurrences o where o.id = ${ref.occurrenceId}::uuid)`
  const rows = await db.execute<{
    cohort: LiveCohort
    session: LiveSession
    occurrences: LiveOccurrence[]
    enrollments: LiveEnrollment[]
    grants: (Omit<LiveAccessGrant, 'revokedAt'> & { revokedAt: string | null })[]
    presence: LivePresenceRow[]
  }>(sql`
    select
      case when course.slug is not null and c.document->'course' is not null
        then jsonb_set(c.document, '{course,slug}', to_jsonb(course.slug))
        else c.document end as cohort,
      s.document as session,
      coalesce((select jsonb_agg(o.document) from members.live_occurrences o
        where o.session_id = s.id), '[]'::jsonb) as occurrences,
      coalesce((select jsonb_agg(e.document) from members.live_enrollments e
        where e.cohort_id = c.id), '[]'::jsonb) as enrollments,
      coalesce((select jsonb_agg(jsonb_build_object(
          'id', g.id, 'enrollmentId', g.enrollment_id, 'sessionId', g.session_id,
          'startsAt', g.starts_at, 'endsAt', g.ends_at, 'revokedAt', g.revoked_at))
        from members.live_access_grants g where g.session_id = s.id), '[]'::jsonb) as grants,
      coalesce((select jsonb_agg(jsonb_build_object(
          'occurrenceId', p.occurrence_id, 'actorId', p.actor_id,
          'seenAt', p.seen_at, 'activityAt', p.activity_at))
        from members.live_presence p join members.live_occurrences o on o.id = p.occurrence_id
        where o.session_id = s.id), '[]'::jsonb) as presence
    from members.live_sessions s
    join members.live_cohorts c on c.id = s.cohort_id
    left join members.courses course on course.id = c.course_id
    where ${session}`)
  const row = [...rows][0]
  if (!row) return null
  return overlayPresence(
    {
      cohort: row.cohort,
      sessions: [row.session],
      occurrences: row.occurrences,
      enrollments: row.enrollments,
      // Same instant format as the full load (the room shows the grant window).
      grants: row.grants.map((grant) => ({
        ...grant,
        startsAt: iso(grant.startsAt),
        endsAt: iso(grant.endsAt),
        revokedAt: grant.revokedAt ? iso(grant.revokedAt) : null,
      })),
      audit: [],
    },
    row.presence,
  )
}

async function lockAccount(tx: Transaction, accountId: string, window?: LiveOperationWindow) {
  await beforeLiveSql(tx, window)
  // Same order as account erasure: account first, then cohort/workspace.
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${accountId}`}, 0))`,
  )
  await beforeLiveSql(tx, window)
  if (
    (
      await tx
        .select({ id: accountDeletionFences.accountId })
        .from(accountDeletionFences)
        .where(eq(accountDeletionFences.accountId, accountId))
    )[0]
  )
    throw new LiveAccessError('Esta conta está em exclusão.')
}

/** All changes to a cohort take the same row lock, including seat allocation. */
export class DrizzleLiveRepository implements LiveRepository {
  constructor(private readonly db: Database) {}

  async readReplayPosition(sessionId: string, learnerId: string, version: number) {
    const row = (
      await this.db
        .select()
        .from(liveReplayPositions)
        .where(
          and(
            eq(liveReplayPositions.sessionId, sessionId),
            eq(liveReplayPositions.learnerId, learnerId),
            eq(liveReplayPositions.version, version),
          ),
        )
    )[0]
    return row?.positionSeconds ?? 0
  }
  /**
   * The course row is locked in the same transaction and its cohort source re-checked (live, or
   * recorded marked "pode ser usado em turma ao vivo"): changing the modality or dropping the mark
   * checks "no cohort" under that same lock, so the two never cross.
   */
  async createCohort(aggregate: LiveCohortAggregate) {
    await this.db.transaction(async (tx) => {
      const courseId = aggregate.cohort.courseId
      if (courseId) {
        const [course] = await tx
          .select()
          .from(courses)
          .where(eq(courses.id, courseId))
          .for('update')
        if (!course) throw new LiveNotFoundError()
        const source = cohortCourseSource({
          modality: courseModality(course),
          metadata: course.metadata,
        })
        const expected = aggregate.cohort.courseSource ?? 'live'
        if (source !== expected)
          throw new LiveConflictError(
            expected === 'live'
              ? 'Este curso não é mais ao vivo. Atualize a página.'
              : source === null
                ? 'Este curso não pode mais ter turma. Atualize a página.'
                : 'Este curso mudou de modalidade. Atualize a página.',
          )
      }
      await tx.insert(liveCohorts).values({
        id: aggregate.cohort.id,
        programId: aggregate.cohort.programId || null,
        courseId: aggregate.cohort.courseId ?? null,
        document: aggregate.cohort,
      })
      await persistLiveAggregateOn(tx, aggregate)
    })
  }

  private load(
    db: Reader,
    id: string,
    window?: LiveOperationWindow,
  ): Promise<LiveCohortAggregate | null> {
    return loadLiveCohort(db, id, window)
  }

  async findCohort(id: string) {
    return this.db.transaction((tx) => this.load(tx, id), {
      isolationLevel: 'repeatable read',
      accessMode: 'read only',
    })
  }
  async findBySession(id: string) {
    const row = (
      await this.db
        .select({ cohortId: liveSessions.cohortId })
        .from(liveSessions)
        .where(eq(liveSessions.id, id))
    )[0]
    return row ? this.findCohort(row.cohortId) : null
  }
  async findByOccurrence(id: string) {
    const row = (
      await this.db
        .select({ cohortId: liveOccurrences.cohortId })
        .from(liveOccurrences)
        .where(eq(liveOccurrences.id, id))
    )[0]
    return row ? this.findCohort(row.cohortId) : null
  }
  async sessionRef(id: string) {
    const row = (
      await this.db
        .select({
          cohortId: liveSessions.cohortId,
          lessonId: sql<string | null>`${liveSessions.document}->>'lessonId'`,
          occurrenceId: sql<string>`${liveSessions.document}->>'occurrenceId'`,
        })
        .from(liveSessions)
        .where(eq(liveSessions.id, id))
    )[0]
    return row
      ? { cohortId: row.cohortId, lessonId: row.lessonId, occurrenceId: row.occurrenceId }
      : null
  }
  async findByEnrollment(id: string, window?: LiveOperationWindow) {
    if (window)
      return this.db
        .transaction(
          async (tx) => {
            await beforeLiveSql(tx, window)
            const [row] = await tx
              .select({ cohortId: liveEnrollments.cohortId })
              .from(liveEnrollments)
              .where(eq(liveEnrollments.id, id))
            const result = row ? await this.load(tx, row.cohortId, window) : null
            await finishLiveSql(tx, window)
            return result
          },
          { isolationLevel: 'repeatable read', accessMode: 'read only' },
        )
        .catch((error) => liveSqlFailure(error, window))
    const row = (
      await this.db
        .select({ cohortId: liveEnrollments.cohortId })
        .from(liveEnrollments)
        .where(eq(liveEnrollments.id, id))
    )[0]
    return row ? this.findCohort(row.cohortId) : null
  }
  async listCohorts(query?: LiveCatalogQuery, window?: LiveOperationWindow) {
    return this.db
      .transaction(
        async (tx) => {
          await beforeLiveSql(tx, window)
          const rows = await tx
            .select({ id: liveCohorts.id })
            .from(liveCohorts)
            .where(
              and(
                // Old script cohorts (no course) are archived by 0114 and never listed.
                isNotNull(liveCohorts.courseId),
                query?.cursor ? sql`${liveCohorts.id} > ${query.cursor}::uuid` : undefined,
                query?.audience
                  ? sql`${liveCohorts.document}->'course'->>'audience' = ${query.audience}`
                  : undefined,
                query && query.mode !== 'admin'
                  ? sql`(
              (${liveCohorts.document}->>'status' = 'open' and ${liveCohorts.courseId} = any(${`{${(query.discoverableCourseIds ?? []).join(',')}}`}::uuid[])) or exists (
                select 1 from ${liveEnrollments} where ${liveEnrollments.cohortId} = ${liveCohorts.id}
                  and ${
                    query.mode === 'parents'
                      ? sql`(${liveEnrollments.learnerId} = any(${`{${(query.guardedProfileIds ?? []).join(',')}}`}::uuid[]) or (${query.ownAdult === true} and ${liveCohorts.document}->'course'->>'audience' = 'adult' and ${liveEnrollments.learnerId} = ${query.actor.id}::uuid and ${liveEnrollments.accountId} = ${query.actor.id}::uuid))`
                      : sql`${liveEnrollments.accountId} = ${query.actor.accountId}::uuid and ${liveEnrollments.learnerId} = ${query.actor.id}::uuid`
                  }
              ) or (${query.actor.staff} and ${liveCohorts.document}->'teacherIds' @> ${JSON.stringify([query.actor.id])}::jsonb)
            )`
                  : undefined,
              ),
            )
            .orderBy(asc(liveCohorts.id))
            .limit(query?.limit ?? 50)
          const aggregates: LiveCohortAggregate[] = []
          for (const row of rows) {
            await beforeLiveSql(tx, window)
            const aggregate = await this.load(tx, row.id, window)
            if (aggregate) aggregates.push(aggregate)
          }
          await finishLiveSql(tx, window)
          return aggregates
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      .catch((error) => liveSqlFailure(error, window))
  }
  async findRoom(ref: LiveRoomRef, window?: LiveOperationWindow) {
    if (!window) return loadLiveRoom(this.db, ref)
    return this.db
      .transaction(
        async (tx) => {
          await beforeLiveSql(tx, window)
          const result = await loadLiveRoom(tx, ref, window)
          await finishLiveSql(tx, window)
          return result
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      .catch((error) => liveSqlFailure(error, window))
  }
  async roomTransaction<T>(
    ref: LiveRoomRef,
    mutate: (aggregate: LiveCohortAggregate) => T | Promise<T>,
    accountId?: string,
    window?: LiveOperationWindow,
  ): Promise<T> {
    return this.db
      .transaction(async (tx) => {
        if (accountId) await lockAccount(tx, accountId, window)
        await beforeLiveSql(tx, window)
        const target = (
          await tx.execute<{ session_id: string; cohort_id: string }>(
            'sessionId' in ref
              ? sql`select id as session_id, cohort_id from members.live_sessions where id = ${ref.sessionId}::uuid`
              : sql`select session_id, cohort_id from members.live_occurrences where id = ${ref.occurrenceId}::uuid`,
          )
        )[0]
        if (!target) throw new LiveNotFoundError()
        // The same cohort row lock as every other cohort write: seats, commands and recording.
        await beforeLiveSql(tx, window)
        await tx
          .select({ id: liveCohorts.id })
          .from(liveCohorts)
          .where(eq(liveCohorts.id, target.cohort_id))
          .for('update')
        await beforeLiveSql(tx, window)
        const aggregate = await loadLiveRoom(tx, { sessionId: target.session_id }, window)
        if (!aggregate) throw new LiveNotFoundError()
        const before = structuredClone(aggregate)
        const result = await mutate(aggregate)
        await persistLiveAggregateOn(tx, aggregate, before, window)
        await finishLiveSql(tx, window)
        return result
      })
      .catch((error) => liveSqlFailure(error, window))
  }
  async touchPresence(input: LivePresenceTouch) {
    await this.db.transaction(async (tx) => {
      await lockAccount(tx, input.accountId)
      const row = {
        occurrenceId: input.occurrenceId,
        actorId: input.actorId,
        accountId: input.accountId,
        seenAt: input.at,
        activityAt: input.activity ? input.at : null,
      }
      await tx
        .insert(livePresence)
        .values(row)
        .onConflictDoUpdate({
          target: [livePresence.occurrenceId, livePresence.actorId],
          set: {
            seenAt: sql`greatest(${livePresence.seenAt}, excluded.seen_at)`,
            activityAt: input.activity
              ? sql`greatest(${livePresence.activityAt}, excluded.activity_at)`
              : sql`${livePresence.activityAt}`,
          },
        })
    })
  }
  async overdueOccurrences(now: Date) {
    const rows = await this.db
      .select({ id: liveOccurrences.id })
      .from(liveOccurrences)
      .where(
        // Scheduled occurrences whose end passed are cancelled by the sweep (never stuck).
        sql`${liveOccurrences.document}->>'state' in ('live', 'lobby', 'scheduled') and (${liveOccurrences.document}->>'hardEndsAt')::timestamptz <= ${now.toISOString()}::timestamptz`,
      )
      .orderBy(
        sql`(${liveOccurrences.document}->>'hardEndsAt')::timestamptz`,
        asc(liveOccurrences.id),
      )
      .limit(100)
    return rows.map((row) => row.id)
  }

  async cohortsWithExpiredHolds(now: Date) {
    const rows = await this.db
      .selectDistinct({ cohortId: liveEnrollments.cohortId })
      .from(liveEnrollments)
      .where(
        sql`${liveEnrollments.status} = 'held' and (${liveEnrollments.document}->'hold'->>'expiresAt')::timestamptz <= ${now.toISOString()}::timestamptz`,
      )
      .limit(100)
    // A turma exclusiva reservada e não paga (`document.group`).
    const groups = await this.db
      .select({ cohortId: liveCohorts.id })
      .from(liveCohorts)
      .where(
        sql`${liveCohorts.document}->'group'->>'status' = 'held' and (${liveCohorts.document}->'group'->>'expiresAt')::timestamptz <= ${now.toISOString()}::timestamptz`,
      )
      .limit(100)
    return [...new Set([...rows, ...groups].map((row) => row.cohortId))].slice(0, 100)
  }

  async cohortsForming() {
    const rows = await this.db
      .select({ cohortId: liveCohorts.id })
      .from(liveCohorts)
      .where(
        sql`${liveCohorts.document}->>'status' = 'open' and ${liveCohorts.document}->'sale'->>'minimumPaidSeats' is not null and coalesce(${liveCohorts.document}->'formation'->>'state', 'forming') = 'forming'`,
      )
      // Ordem estável: a busca seguinte não repete sempre as mesmas 100 deixando as outras.
      .orderBy(sql`${liveCohorts.document}->>'createdAt'`, liveCohorts.id)
      .limit(100)
    return rows.map((row) => row.cohortId)
  }

  async cohortsCanceledSince(since: Date) {
    const rows = await this.db
      .select({ cohortId: liveCohorts.id })
      .from(liveCohorts)
      .where(
        sql`${liveCohorts.document}->'formation'->>'state' = 'canceled' and (${liveCohorts.document}->'formation'->>'decidedAt')::timestamptz >= ${since.toISOString()}::timestamptz`,
      )
      .orderBy(
        sql`(${liveCohorts.document}->'formation'->>'decidedAt')::timestamptz`,
        liveCohorts.id,
      )
      .limit(100)
    return rows.map((row) => row.cohortId)
  }

  async cohortsWithGroupOf(accountId: string) {
    const rows = await this.db
      .select({ id: liveCohorts.id })
      .from(liveCohorts)
      .where(sql`${liveCohorts.document}->'group'->>'accountId' = ${accountId}`)
      .limit(50)
    const found = await Promise.all(rows.map((row) => this.findCohort(row.id)))
    return found.flatMap((item) => (item ? [item] : []))
  }

  async schoolCohortsTaughtBy(institutionIds: readonly string[], userId: string) {
    if (!institutionIds.length) return []
    const schools = sql.join(
      institutionIds.map((id) => sql`${id}`),
      sql`, `,
    )
    const rows = await this.db
      .select({ id: liveCohorts.id })
      .from(liveCohorts)
      .where(
        sql`${liveCohorts.document}->'owner'->>'kind' = 'institution' and ${liveCohorts.document}->'owner'->>'institutionId' in (${schools}) and ${liveCohorts.document}->'teacherIds' @> ${JSON.stringify([userId])}::jsonb and ${liveCohorts.document}->>'status' <> 'draft'`,
      )
      .orderBy(liveCohorts.id)
      .limit(50)
    const found = await Promise.all(rows.map((row) => this.findCohort(row.id)))
    return found.flatMap((item) => (item ? [item] : []))
  }

  async teacherBusy(
    userIds: readonly string[],
    ranges: readonly { startsAt: string; endsAt: string }[],
    excludeCohortId: string,
  ) {
    if (!userIds.length || !ranges.length) return false
    const teaches = sql.join(
      userIds.map(
        (userId) =>
          sql`${liveCohorts.document}->'teacherIds' @> ${JSON.stringify([userId])}::jsonb`,
      ),
      sql` or `,
    )
    const crosses = sql.join(
      ranges.map(
        (range) =>
          sql`((${liveSessions.document}->>'startsAt')::timestamptz < ${range.endsAt}::timestamptz and (${liveSessions.document}->>'endsAt')::timestamptz > ${range.startsAt}::timestamptz)`,
      ),
      sql` or `,
    )
    const [row] = await this.db
      .select({ id: liveSessions.id })
      .from(liveSessions)
      .innerJoin(liveCohorts, eq(liveCohorts.id, liveSessions.cohortId))
      .where(
        sql`${liveCohorts.id} <> ${excludeCohortId} and ${liveCohorts.document}->>'status' in ('draft', 'open') and (${teaches}) and (${crosses})`,
      )
      .limit(1)
    return Boolean(row)
  }

  async transaction<T>(
    id: string,
    mutate: (aggregate: LiveCohortAggregate) => T | Promise<T>,
    accountId?: string,
    window?: LiveOperationWindow,
  ): Promise<T> {
    return this.db
      .transaction(async (tx) => {
        if (accountId) await lockAccount(tx, accountId, window)
        await beforeLiveSql(tx, window)
        const row = (
          await tx
            .select({ id: liveCohorts.id })
            .from(liveCohorts)
            .where(eq(liveCohorts.id, id))
            .for('update')
        )[0]
        if (!row) throw new LiveNotFoundError()
        await beforeLiveSql(tx, window)
        const aggregate = await this.load(tx, id, window)
        if (!aggregate) throw new LiveNotFoundError()
        const before = structuredClone(aggregate)
        const result = await mutate(aggregate)
        await persistLiveAggregateOn(tx, aggregate, before, window)
        await finishLiveSql(tx, window)
        return result
      })
      .catch((error) => liveSqlFailure(error, window))
  }
}

export async function persistLiveAggregateOn(
  tx: Transaction,
  aggregate: LiveCohortAggregate,
  before?: LiveCohortAggregate,
  window?: LiveOperationWindow,
) {
  const { cohort } = aggregate
  const changed = (left: unknown, right: unknown) => JSON.stringify(left) !== JSON.stringify(right)
  if (changed(before?.cohort, cohort)) {
    await beforeLiveSql(tx, window)
    await tx.update(liveCohorts).set({ document: cohort }).where(eq(liveCohorts.id, cohort.id))
  }
  for (const document of aggregate.sessions) {
    if (
      !changed(
        before?.sessions.find((item) => item.id === document.id),
        document,
      )
    )
      continue
    await beforeLiveSql(tx, window)
    await tx
      .insert(liveSessions)
      .values({ id: document.id, cohortId: cohort.id, document })
      .onConflictDoUpdate({ target: liveSessions.id, set: { document } })
  }
  for (const document of aggregate.enrollments) {
    if (
      !changed(
        before?.enrollments.find((item) => item.id === document.id),
        document,
      )
    )
      continue
    const row = {
      id: document.id,
      cohortId: cohort.id,
      accountId: document.accountId,
      learnerId: document.learnerId,
      status: document.status,
      document,
    }
    await beforeLiveSql(tx, window)
    await tx
      .insert(liveEnrollments)
      .values(row)
      .onConflictDoUpdate({ target: liveEnrollments.id, set: row })
    // Item 10: a vaga saiu; as cópias do projeto de casa dela vão para a fila de retirada.
    const previous = before?.enrollments.find((item) => item.id === document.id)
    if (
      document.status === 'revoked' &&
      previous?.status !== 'revoked' &&
      document.homeCopies?.length
    ) {
      await beforeLiveSql(tx, window)
      await queueLiveHomeCopyRetirements(tx, [document.id], 'revoked', new Date())
    }
  }
  for (const grant of aggregate.grants) {
    if (
      !changed(
        before?.grants.find((item) => item.id === grant.id),
        grant,
      )
    )
      continue
    const row = {
      ...grant,
      startsAt: new Date(grant.startsAt),
      endsAt: new Date(grant.endsAt),
      revokedAt: grant.revokedAt ? new Date(grant.revokedAt) : null,
    }
    await beforeLiveSql(tx, window)
    await tx
      .insert(liveAccessGrants)
      .values(row)
      .onConflictDoUpdate({ target: liveAccessGrants.id, set: row })
  }
  for (const document of aggregate.occurrences) {
    if (
      !changed(
        before?.occurrences.find((item) => item.id === document.id),
        document,
      )
    )
      continue
    await beforeLiveSql(tx, window)
    await tx
      .insert(liveOccurrences)
      .values({ id: document.id, cohortId: cohort.id, sessionId: document.sessionId, document })
      .onConflictDoUpdate({ target: liveOccurrences.id, set: { document } })
  }
  for (const entry of aggregate.audit) {
    await beforeLiveSql(tx, window)
    await tx
      .insert(liveAudit)
      .values({ ...entry, cohortId: cohort.id, createdAt: new Date(entry.createdAt) })
  }
  for (const position of aggregate.replayPositions ?? []) {
    await beforeLiveSql(tx, window)
    await tx
      .insert(liveReplayPositions)
      .values(position)
      .onConflictDoUpdate({
        target: [
          liveReplayPositions.sessionId,
          liveReplayPositions.learnerId,
          liveReplayPositions.version,
        ],
        set: { positionSeconds: position.positionSeconds },
      })
  }
}

/** Every qualified query shares the original civil/monotonic budget, including lock waits. */
export async function beforeLiveSql(tx: Reader, window?: LiveOperationWindow) {
  if (!window) return
  window.assertCurrent()
  const remaining = String(window.remainingMs)
  await tx.execute(
    sql`select set_config('statement_timeout', ${remaining}, true), set_config('lock_timeout', ${remaining}, true)`,
  )
  window.assertCurrent()
}
export async function finishLiveSql(tx: Transaction, window?: LiveOperationWindow) {
  if (!window) return
  await beforeLiveSql(tx, window)
  await tx.execute(sql`set constraints all immediate`)
  await beforeLiveSql(tx, window)
  const [row] = await tx.execute<{ at: string }>(sql`select clock_timestamp()::text as at`)
  window.assertCurrent(row ? Date.parse(row.at) : NaN)
}
/** Global recording lock order: cohort, then job; the caller performs no network under it. */
export async function withLiveRecordingFrontier<T>(
  db: Database,
  occurrenceId: string,
  mutate: (tx: Transaction, aggregate: LiveCohortAggregate) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({ cohortId: liveOccurrences.cohortId })
      .from(liveOccurrences)
      .where(eq(liveOccurrences.id, occurrenceId))
    if (!target) throw new LiveNotFoundError()
    await tx
      .select({ id: liveCohorts.id })
      .from(liveCohorts)
      .where(eq(liveCohorts.id, target.cohortId))
      .for('update')
    const aggregate = await loadLiveRoom(tx, { occurrenceId })
    if (!aggregate) throw new LiveNotFoundError()
    const before = structuredClone(aggregate),
      result = await mutate(tx, aggregate)
    await persistLiveAggregateOn(tx, aggregate, before)
    return result
  })
}

function liveSqlFailure(error: unknown, window?: LiveOperationWindow): never {
  if (window && transientSqlFailure(error)) throw new LiveUnavailableError()
  throw error
}
