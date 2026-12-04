import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import {
  ActivityPlayerViewSchema,
  LearnerLibraryCardSchema,
} from '@sistemazero/core/activity-attempts'
import { evaluateStudioSectionObjectives } from '@sistemazero/studio/server-project-checks'
import { and, eq } from 'drizzle-orm'
import {
  activityAttemptOperations,
  activityAttempts,
  participationEvidence,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
  PASSING_PROJECT,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/** Real PG/HTTP/editorial/access workflow; Auth and evaluator suspension are explicit doubles. */
describe.skipIf(!accessRightsDatabaseUrl)(
  'FAM-03/FAM-04: current activity authority at commit',
  () => {
    let h: ActivityPlayerHarness
    let evaluating: (() => Promise<void>) | undefined
    beforeAll(async () => {
      h = await openActivityPlayerHarness({
        evaluator: {
          async evaluateObjectives(input) {
            await evaluating?.()
            const result = evaluateStudioSectionObjectives(input.checks, input.project)
            return {
              results: result.results.map((item) => ({
                id: item.checkId,
                passed: item.passed,
              })),
              passed: result.passed,
            }
          },
        },
      })
    }, 120_000)
    afterAll(async () => {
      await h?.close()
    }, 30_000)

    async function fixture(ready: boolean) {
      const published = await h.authoring.publishedLibrary(),
        kid = h.child()
      await h.grantLibrary(published.library.id, kid.profileId)
      const variant = published.activity.publication.variants.find(
        (item) => item.audience === 'home',
      )
      if (!variant) throw new Error('Missing home variant')
      const [project, play] = variant.steps
      if (!project || !play) throw new Error('Missing activity steps')
      const list = await h.call(h.studentHeaders(kid), 'GET', '/members/activity-libraries')
      const cards = LearnerLibraryCardSchema.array().parse(list.body)
      const library = cards.find((item) => item.libraryId === published.library.id)
      if (!library) throw new Error('Published library not covered')
      const started = await h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', {
        operationId: randomUUID(),
        revisionId: published.activity.revision.id,
        variantId: variant.id,
        origin: {
          kind: 'family_library',
          libraryLicenseId: library.libraryLicenseId,
        },
      })
      expect(started.status).toBe(200)
      const attempt = ActivityPlayerViewSchema.parse(started.body).attempt
      const text = JSON.stringify(PASSING_PROJECT)
      const saved = await h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/activity-attempts/${attempt.id}/projects/${project.id}`,
        {
          operationId: randomUUID(),
          expectedRevision: 0,
          sha256: createHash('sha256').update(text).digest('hex'),
          bytes: Buffer.byteLength(text),
        },
      )
      expect(saved.status).toBe(200)
      const verify = (headers = h.studentHeaders(kid)) =>
        h.call(headers, 'POST', `/members/activity-attempts/${attempt.id}/verifications`, {
          operationId: randomUUID(),
          stepId: project.id,
          revision: 1,
          project: PASSING_PROJECT,
        })
      if (ready) {
        expect((await verify()).status).toBe(200)
        expect(
          (
            await h.call(
              h.studentHeaders(kid),
              'POST',
              `/members/activity-attempts/${attempt.id}/participation-records`,
              {
                operationId: randomUUID(),
                stepId: play.id,
                criterionId: null,
                projectRevision: 1,
                statement: 'Joguei a regra que construí.',
                withSupport: false,
              },
            )
          ).status,
        ).toBe(200)
      }
      return { published, kid, attempt, verify, project }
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
      throw new Error('Writer did not reach the PostgreSQL lock barrier')
    }

    test('activity details do not escape the original Study window after the reader returns', async () => {
      const { published, kid, attempt } = await fixture(false)
      const reader = h.player.httpDeps.activityPlayer.reader
      const original = reader.read.bind(reader)
      reader.read = async (...args) => {
        const result = await original(...args)
        h.setNow(new Date(h.now().getTime() + 2100))
        return result
      }
      try {
        const response = await h.call(
          h.studentHeaders(kid),
          'GET',
          `/members/activities/${published.activity.revision.activityId}/revisions/${attempt.revisionId}`,
        )
        expect(response.status).toBe(503)
        expect(response.body).not.toHaveProperty('content')
      } finally {
        reader.read = original
      }
    })

    test('pair listings held in PostgreSQL cannot return after the original Study window', async () => {
      const { published, kid, attempt } = await fixture(false)
      const familyId = h.state.families.get(kid.profileId)
      if (!familyId) throw new Error('Missing family fixture')
      const sibling = h.child(familyId),
        parent = h.parentOf(kid, sibling)
      await h.grantLibrary(published.library.id, sibling.profileId)
      const created = await h.call(
        h.parentHeaders(parent),
        'POST',
        '/members/parents/shared-learning-sessions',
        {
          operationId: randomUUID(),
          revisionId: attempt.revisionId,
          variantId: attempt.variantId,
          profileIds: [kid.profileId, sibling.profileId],
        },
      )
      expect(created.status).toBe(200)
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const gate = h.database.connection.sql.begin(async (tx) => {
        const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!row) throw new Error('Missing reader barrier')
        await tx`lock table members.shared_learning_sessions in access exclusive mode`
        held.resolve(row.pid)
        await release.promise
      })
      const pid = await held.promise,
        originalTime = h.now()
      const pending = h.call(h.studentHeaders(kid), 'GET', '/members/shared-learning-sessions/mine')
      try {
        await untilBlocked(pid)
        h.setNow(new Date(originalTime.getTime() + 2100))
        release.resolve()
        await gate
        const response = await pending
        expect(response.status).toBe(503)
        expect(response.body).not.toHaveProperty('sessions')
      } finally {
        release.resolve()
        await Promise.allSettled([gate, pending])
      }
    }, 15_000)

    test('expiry while waiting for the attempt lock rolls back completion and operation receipt', async () => {
      const { kid, attempt } = await fixture(true)
      const operationId = randomUUID(),
        originalTime = h.now()
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const gate = h.database.connection.sql.begin(async (tx) => {
        const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!row) throw new Error('Missing lock connection')
        await tx`select id from members.activity_attempts where id=${attempt.id} for update`
        held.resolve(row.pid)
        await release.promise
      })
      const pid = await held.promise
      const pending = h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/activity-attempts/${attempt.id}/complete`,
        {
          operationId,
          expectedVersion: attempt.version,
        },
      )
      try {
        await untilBlocked(pid)
        h.setNow(new Date(originalTime.getTime() + 2100))
        release.resolve()
        await gate
        const response = await pending
        expect(response.status).toBe(503)
        const [stored] = await h.db
          .select()
          .from(activityAttempts)
          .where(eq(activityAttempts.id, attempt.id))
        expect(stored?.state).toBe('in_progress')
        expect(stored?.completedAt).toBeNull()
        expect(
          await h.db
            .select()
            .from(activityAttemptOperations)
            .where(
              and(
                eq(activityAttemptOperations.actorId, kid.profileId),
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

    test('safety withdrawal during external evaluation leaves no accepted evaluation evidence', async () => {
      const { published, attempt, verify } = await fixture(false)
      const entered = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      evaluating = async () => {
        entered.resolve()
        await release.promise
      }
      const pending = verify()
      try {
        await entered.promise
        await h.libraryRepo.withdraw(h.author, {
          requestId: randomUUID(),
          revisionId: published.activity.revision.id,
          expectedCurrentRevisionId: published.activity.revision.id,
          replacementRevisionId: null,
          reason: 'safety',
          impact: 'Retirada real enquanto o avaliador está suspenso.',
        })
        release.resolve()
        expect((await pending).status).toBe(410)
        expect(
          await h.db
            .select()
            .from(participationEvidence)
            .where(eq(participationEvidence.attemptId, attempt.id)),
        ).toHaveLength(0)
      } finally {
        release.resolve()
        await Promise.allSettled([pending])
        evaluating = undefined
      }
    }, 15_000)
    test('slow evaluation has an explicit fresh admission of the same Study identity and project', async () => {
      const { attempt, verify } = await fixture(false)
      const originalTime = h.now(),
        reads = h.state.storageReads
      evaluating = async () => {
        h.setNow(new Date(originalTime.getTime() + 2100))
      }
      try {
        expect((await verify()).status).toBe(200)
        expect(h.state.storageReads).toBeGreaterThanOrEqual(reads + 2)
        expect(
          await h.db
            .select()
            .from(participationEvidence)
            .where(eq(participationEvidence.attemptId, attempt.id)),
        ).toHaveLength(1)
      } finally {
        evaluating = undefined
        h.setNow(originalTime)
      }
    }, 15_000)

    test('fresh source after evaluation never renews the original JWT', async () => {
      const { kid, attempt, verify } = await fixture(false)
      const originalTime = h.now()
      evaluating = async () => {
        h.setNow(new Date(originalTime.getTime() + 2100))
      }
      try {
        const headers = {
          ...h.studentHeaders(kid),
          'x-auth-session-expires-at': new Date(originalTime.getTime() + 1000).toISOString(),
        }
        expect((await verify(headers)).status).toBe(503)
        expect(
          await h.db
            .select()
            .from(participationEvidence)
            .where(eq(participationEvidence.attemptId, attempt.id)),
        ).toHaveLength(0)
      } finally {
        evaluating = undefined
        h.setNow(originalTime)
      }
    }, 15_000)

    test('authorization version drift across evaluation rejects without an evidence or receipt', async () => {
      const { kid, attempt, verify } = await fixture(false)
      const originalTime = h.now(),
        version = h.state.authorizationVersion
      evaluating = async () => {
        h.state.authorizationVersion = version + 1
        h.setNow(new Date(originalTime.getTime() + 2100))
      }
      try {
        expect((await verify()).status).toBe(503)
        expect(
          await h.db
            .select()
            .from(participationEvidence)
            .where(eq(participationEvidence.attemptId, attempt.id)),
        ).toHaveLength(0)
        expect(
          await h.db
            .select()
            .from(activityAttemptOperations)
            .where(
              and(
                eq(activityAttemptOperations.actorId, kid.profileId),
                eq(activityAttemptOperations.kind, 'attempt.verify'),
              ),
            ),
        ).toHaveLength(0)
      } finally {
        evaluating = undefined
        h.state.authorizationVersion = version
        h.setNow(originalTime)
      }
    }, 15_000)

    test('a newer project while the evaluator runs cannot receive the old evaluation', async () => {
      const { kid, attempt, verify, project } = await fixture(false)
      const entered = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      evaluating = async () => {
        entered.resolve()
        await release.promise
      }
      const pending = verify()
      try {
        await entered.promise
        expect(
          (
            await h.call(
              h.studentHeaders(kid),
              'POST',
              `/members/activity-attempts/${attempt.id}/projects/${project.id}`,
              {
                operationId: randomUUID(),
                expectedRevision: 1,
                sha256: createHash('sha256').update('new project bytes').digest('hex'),
                bytes: 17,
              },
            )
          ).status,
        ).toBe(200)
        release.resolve()
        const response = await pending
        expect(response.status).toBe(422)
        expect(response.body.error?.code).toBe('ATTEMPT_PROJECT_MISMATCH')
        expect(
          await h.db
            .select()
            .from(participationEvidence)
            .where(eq(participationEvidence.attemptId, attempt.id)),
        ).toHaveLength(0)
      } finally {
        release.resolve()
        await Promise.allSettled([pending])
        evaluating = undefined
      }
    }, 15_000)

    test('writer holding the shared activity lock commits before safety withdrawal can finish', async () => {
      const { kid, attempt, published } = await fixture(true)
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const gate = h.database.connection.sql.begin(async (tx) => {
        const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!row) throw new Error('Missing barrier connection')
        await tx`lock table members.activity_attempt_operations in access exclusive mode`
        held.resolve(row.pid)
        await release.promise
      })
      const gatePid = await held.promise
      const operationId = randomUUID()
      const pending = h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/activity-attempts/${attempt.id}/complete`,
        {
          operationId,
          expectedVersion: attempt.version,
        },
      )
      let withdrawing: Promise<unknown> | undefined
      try {
        await untilBlocked(gatePid)
        const [writer] = await h.database.connection.sql<{ pid: number }[]>`
          select pid from pg_stat_activity where datname=current_database()
            and ${gatePid}=any(pg_blocking_pids(pid))`
        if (!writer) throw new Error('Writer connection not found')
        withdrawing = h.libraryRepo.withdraw(h.author, {
          requestId: randomUUID(),
          revisionId: published.activity.revision.id,
          expectedCurrentRevisionId: published.activity.revision.id,
          replacementRevisionId: null,
          reason: 'safety',
          impact: 'Withdrawal races real completion.',
        })
        await untilBlocked(writer.pid)
        release.resolve()
        await gate
        await Promise.all([pending, withdrawing])
        const [stored] = await h.db
          .select()
          .from(activityAttempts)
          .where(eq(activityAttempts.id, attempt.id))
        expect(stored?.state).toBe('completed')
        expect(
          await h.db
            .select()
            .from(activityAttemptOperations)
            .where(
              and(
                eq(activityAttemptOperations.actorId, kid.profileId),
                eq(activityAttemptOperations.operationId, operationId),
              ),
            ),
        ).toHaveLength(1)
      } finally {
        release.resolve()
        await Promise.allSettled([gate, pending, withdrawing])
      }
    }, 15_000)
  },
)
