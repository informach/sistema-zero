import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import {
  activityAttemptOperations,
  sharedLearningParticipants,
  sharedLearningSessions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/** Real PG/editorial/coverage/HTTP; Auth is the declared fixture, never a fabricated Study. */
describe.skipIf(!accessRightsDatabaseUrl)(
  'FAM-03/FAM-04: guardian shared activity admission',
  () => {
    let h: ActivityPlayerHarness
    let afterCoverage: (() => Promise<void>) | undefined
    beforeAll(async () => {
      h = await openActivityPlayerHarness({
        beforeCoverageReturn: async () => {
          await afterCoverage?.()
        },
      })
    }, 120_000)
    afterAll(async () => {
      await h?.close()
    }, 30_000)

    async function fixture() {
      const published = await h.authoring.publishedLibrary(),
        family = randomUUID()
      const first = h.child(family),
        second = h.child(family),
        parent = h.parentOf(first, second)
      await h.grantLibrary(published.library.id, first.profileId)
      await h.grantLibrary(published.library.id, second.profileId)
      const variant = published.activity.publication.variants.find(
        (item) => item.audience === 'home',
      )
      if (!variant) throw new Error('Missing home variant')
      const command = {
        operationId: randomUUID(),
        revisionId: published.activity.revision.id,
        variantId: variant.id,
        profileIds: [first.profileId, second.profileId],
      }
      const create = () =>
        h.call(
          h.parentHeaders(parent),
          'POST',
          '/members/parents/shared-learning-sessions',
          command,
        )
      return { published, first, second, parent, command, create }
    }

    async function untilBlocked(pid: number) {
      const deadline = performance.now() + 3000
      while (performance.now() < deadline) {
        const [row] = await h.database.connection.sql<{ blocked: boolean }[]>`
        select exists(select 1 from pg_stat_activity where datname=current_database()
          and ${pid}=any(pg_blocking_pids(pid))) as blocked`
        if (row?.blocked) return
        await new Promise<void>((resolve) => setImmediate(resolve))
      }
      throw new Error('Operation did not reach PostgreSQL barrier')
    }

    test('real lock timeout remains a guardian-purpose refusal and leaves no session or receipt', async () => {
      const { parent, command, published } = await fixture()
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const gate = h.database.connection.sql.begin(async (tx) => {
        const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!row) throw new Error('Missing guardian timeout barrier')
        await tx`select id from members.activities where id=${published.activity.revision.activityId} for update`
        held.resolve(row.pid)
        await release.promise
      })
      const pid = await held.promise
      const pending = h.call(
        {
          ...h.parentHeaders(parent),
          'x-auth-session-expires-at': new Date(h.now().getTime() + 1000).toISOString(),
        },
        'POST',
        '/members/parents/shared-learning-sessions',
        command,
      )
      try {
        await untilBlocked(pid)
        // Não avançar o clock do harness: quem encerra esta espera é o PostgreSQL real.
        const response = await pending
        expect(response.status).toBe(503)
        expect(response.body.error?.code).toBe('PARENT_AUTHORITY_UNAVAILABLE')
        expect(
          await h.db
            .select()
            .from(sharedLearningSessions)
            .where(eq(sharedLearningSessions.createdByAccountId, parent.userId)),
        ).toHaveLength(0)
        expect(
          await h.db
            .select()
            .from(activityAttemptOperations)
            .where(
              and(
                eq(activityAttemptOperations.actorId, parent.userId),
                eq(activityAttemptOperations.operationId, command.operationId),
              ),
            ),
        ).toHaveLength(0)
      } finally {
        release.resolve()
        await Promise.allSettled([gate, pending])
      }
    }, 15_000)

    test('create waiting at INSERT cannot outlive original organize_activities authorization', async () => {
      const { parent, command, create } = await fixture(),
        originalTime = h.now()
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const gate = h.database.connection.sql.begin(async (tx) => {
        const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!row) throw new Error('Missing barrier connection')
        await tx`lock table members.shared_learning_sessions in access exclusive mode`
        held.resolve(row.pid)
        await release.promise
      })
      const pid = await held.promise,
        pending = create()
      try {
        await untilBlocked(pid)
        h.setNow(new Date(originalTime.getTime() + 1100))
        release.resolve()
        await gate
        expect((await pending).status).toBe(503)
        expect(
          await h.db
            .select()
            .from(sharedLearningSessions)
            .where(eq(sharedLearningSessions.createdByAccountId, parent.userId)),
        ).toHaveLength(0)
        expect(
          await h.db
            .select()
            .from(activityAttemptOperations)
            .where(
              and(
                eq(activityAttemptOperations.actorId, parent.userId),
                eq(activityAttemptOperations.operationId, command.operationId),
              ),
            ),
        ).toHaveLength(0)
      } finally {
        release.resolve()
        await Promise.allSettled([gate, pending])
        h.setNow(originalTime)
      }
    }, 15_000)

    test('safety withdrawal after snapshot but before create leaves no shared session', async () => {
      const { published, parent, create } = await fixture()
      const entered = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      afterCoverage = async () => {
        entered.resolve()
        await release.promise
      }
      const pending = create()
      try {
        await entered.promise
        await h.libraryRepo.withdraw(h.author, {
          requestId: randomUUID(),
          revisionId: published.activity.revision.id,
          expectedCurrentRevisionId: published.activity.revision.id,
          replacementRevisionId: null,
          reason: 'safety',
          impact: 'Safety races guardian admission.',
        })
        release.resolve()
        expect((await pending).status).toBe(410)
        expect(
          await h.db
            .select()
            .from(sharedLearningSessions)
            .where(eq(sharedLearningSessions.createdByAccountId, parent.userId)),
        ).toHaveLength(0)
      } finally {
        release.resolve()
        await Promise.allSettled([pending])
        afterCoverage = undefined
      }
    }, 15_000)

    test('withdraw waiting for session row rolls back participant and receipt after guardian expiry', async () => {
      const { parent, first, create } = await fixture()
      const created = await create()
      expect(created.status).toBe(200)
      const id = String(created.body.id),
        originalTime = h.now(),
        operationId = randomUUID()
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const gate = h.database.connection.sql.begin(async (tx) => {
        const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!row) throw new Error('Missing barrier connection')
        await tx`select id from members.shared_learning_sessions where id=${id} for update`
        held.resolve(row.pid)
        await release.promise
      })
      const pid = await held.promise
      const pending = h.call(
        h.parentHeaders(parent),
        'POST',
        `/members/parents/shared-learning-sessions/${id}/participants/${first.profileId}/withdraw`,
        { operationId, expectedVersion: 1 },
      )
      try {
        await untilBlocked(pid)
        h.setNow(new Date(originalTime.getTime() + 1100))
        release.resolve()
        await gate
        expect((await pending).status).toBe(503)
        const [participant] = await h.db
          .select()
          .from(sharedLearningParticipants)
          .where(
            and(
              eq(sharedLearningParticipants.sessionId, id),
              eq(sharedLearningParticipants.profileId, first.profileId),
            ),
          )
        expect(participant?.status).toBe('invited')
        expect(
          await h.db
            .select()
            .from(activityAttemptOperations)
            .where(
              and(
                eq(activityAttemptOperations.actorId, parent.userId),
                eq(activityAttemptOperations.operationId, operationId),
              ),
            ),
        ).toHaveLength(0)
      } finally {
        release.resolve()
        await Promise.allSettled([gate, pending])
        h.setNow(originalTime)
      }
    }, 15_000)
    test('current guardian creates and withdraws once; repeat acknowledges the same receipt', async () => {
      const { parent, first, second, create } = await fixture()
      const created = await create()
      expect(created.status).toBe(200)
      expect((await create()).body.id).toBe(created.body.id)
      const id = String(created.body.id),
        command = { operationId: randomUUID(), expectedVersion: 1 }
      const withdraw = () =>
        h.call(
          h.parentHeaders(parent),
          'POST',
          `/members/parents/shared-learning-sessions/${id}/participants/${first.profileId}/withdraw`,
          command,
        )
      expect((await withdraw()).status).toBe(200)
      expect((await withdraw()).status).toBe(200)
      const [session] = await h.db
        .select()
        .from(sharedLearningSessions)
        .where(eq(sharedLearningSessions.id, id))
      expect(session?.version).toBe(2)
      const participants = await h.db
        .select()
        .from(sharedLearningParticipants)
        .where(eq(sharedLearningParticipants.sessionId, id))
      expect(participants.find((item) => item.profileId === first.profileId)?.status).toBe(
        'withdrawn',
      )
      expect(participants.find((item) => item.profileId === second.profileId)?.status).toBe(
        'invited',
      )
      expect(
        await h.db
          .select()
          .from(activityAttemptOperations)
          .where(
            and(
              eq(activityAttemptOperations.actorId, parent.userId),
              eq(activityAttemptOperations.operationId, command.operationId),
            ),
          ),
      ).toHaveLength(1)
    }, 15_000)
  },
)
