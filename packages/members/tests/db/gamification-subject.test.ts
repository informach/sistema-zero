import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { and, eq } from 'drizzle-orm'
import { LearnerProfileConflictError } from '../../src/domain/learning/learner-profile.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { AwardInput } from '../../src/domain/ports/gamification-repository.port'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import { DrizzleGamificationRepository } from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import {
  accountDeletionFences,
  canonicalLearnerProfiles,
  coinEvents,
  courses,
  gamificationProfiles,
  kidsJourneyEarned,
  studioBlockGrants,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

/** Auth facts are a labeled fixture; the real SQL proves subject fences and atomic reward effects. */
describe.skipIf(!accessRightsDatabaseUrl)(
  'P1-02: premiação por sujeito autenticado no PostgreSQL',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const base = Date.parse('2027-01-10T15:00:00.000Z')
    const clock = () => new Date(base)
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      await activateEmptyConversationSourceFixture(database.connection.db, clock)
      await publishKidsSeedForTest(database.connection.db)
    }, 60_000)
    afterAll(async () => {
      await database?.close()
    })
    const repo = (readClock = clock) =>
      new DrizzleGamificationRepository(database.connection.db, readClock)

    function child(shared = false) {
      const creator = randomUUID(),
        profileId = shared ? creator : randomUUID()
      const authorizer = randomUUID(),
        sessionId = randomUUID()
      const context: Extract<LearningStorageContext, { kind: 'learner_profile' }> = {
        kind: 'learner_profile',
        scope: {
          state: 'resolved',
          actor: { userId: authorizer, profileId, sessionId },
          verifiedActor: {
            kind: 'learner',
            actorId: authorizer,
            sessionId,
            effectiveProfileId: profileId,
            familyId: randomUUID(),
            supportCaseId: null,
            authorizationVersion: 1,
          },
          identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
          authorizationVersion: 1,
          checkedAt: clock().toISOString(),
          validUntil: new Date(base + 2000).toISOString(),
        },
      }
      const input: AwardInput = {
        userId: profileId,
        accountId: creator,
        audience: 'kids',
        privileged: false,
        events: [{ sourceType: 'lesson_complete', sourceId: randomUUID(), amount: 20, coins: 2 }],
        today: '2027-01-10',
        now: clock(),
      }
      return { creator, profileId, authorizer, context, input }
    }

    async function removeAdult(accountId: string) {
      const operationId = randomUUID()
      return new DrizzleAdultRemovalPeerRepository(database.connection.db, clock).purge(
        {
          purpose: 'adult_removal_peer_v2',
          namespace: 'members',
          operationId,
          target: { kind: 'adult_account', accountId },
          expectedPurposeHash: 'a'.repeat(64),
        },
        {
          request: {
            purpose: 'adult_removal_purpose_v2',
            operationId,
            target: { kind: 'adult_account', accountId },
          },
          purposeHash: 'a'.repeat(64),
          checkedAt: new Date(base).toISOString(),
          validUntil: new Date(base + 2000).toISOString(),
          assertCurrent: () => base,
        },
      )
    }

    async function eventsFor(userId: string) {
      return database.connection.db.select().from(xpEvents).where(eq(xpEvents.userId, userId))
    }

    async function failure(operation: Promise<unknown>): Promise<unknown> {
      return operation.then(
        () => null,
        (error: unknown) => error,
      )
    }

    test('criador A removido, autorizador B atual e UUID igual: XP, moedas e currículo continuam infantis', async () => {
      const s = child(true),
        { db } = database.connection
      const receipt = await removeAdult(s.creator)
      expect(receipt.target.accountId).toBe(s.creator)
      await db.insert(accountDeletionFences).values({ accountId: s.creator, createdAt: clock() })
      const courseId = randomUUID()
      await db.insert(courses).values({
        id: courseId,
        slug: `premiacao-${courseId}`,
        title: 'Curso por criação',
        audience: 'kids',
        learner: 'child',
        status: 'published',
        level: 'primeiros-passos',
        track: '2d',
        careerSlot: 1,
        journeyRole: 'positioned',
        metadata: { studioUnlockBlocks: ['event-start'] },
        createdAt: clock(),
        updatedAt: clock(),
      })
      const input: AwardInput = {
        ...s.input,
        events: [
          ...s.input.events,
          { sourceType: 'course_complete', sourceId: courseId, amount: 0 },
          { sourceType: 'course_showcased', sourceId: courseId, amount: 0 },
        ],
      }
      // Contraprova do caminho legado: a cerca global do criador não serve ao novo sujeito.
      expect((await repo().award(input)).xpAwarded).toBe(0)
      const result = await repo().awardForSubject(s.context, input)
      expect(result.xpAwarded).toBe(20)
      expect(result.coinsAwarded).toBe(2)
      expect(result.newEvents).toHaveLength(3)
      const [profile] = await db
        .select()
        .from(gamificationProfiles)
        .where(eq(gamificationProfiles.userId, s.profileId))
      expect(profile).toMatchObject({
        accountId: s.creator,
        audience: 'kids',
        xp: 20,
        coinBalance: 2,
      })
      const [earned] = await db
        .select()
        .from(kidsJourneyEarned)
        .where(eq(kidsJourneyEarned.userId, s.profileId))
      // Trilhas por faixa (T7b): o award não mexe mais na Jornada (ela fica como histórico).
      expect(earned).toBeUndefined()
      const [grant] = await db
        .select()
        .from(studioBlockGrants)
        .where(
          and(eq(studioBlockGrants.userId, s.profileId), eq(studioBlockGrants.courseId, courseId)),
        )
      expect(grant?.blocks).toEqual(['event-start'])
      expect(await eventsFor(s.authorizer)).toEqual([])
      expect(
        await failure(
          repo().awardForSubject(
            { kind: 'adult_account', accountId: s.creator },
            {
              ...s.input,
              userId: s.creator,
              accountId: s.creator,
              audience: 'adult',
            },
          ),
        ),
      ).toBeInstanceOf(ForbiddenError)
      expect((await eventsFor(s.profileId)).every((event) => event.audience === 'kids')).toBe(true)
    })

    test('replay e concorrência compartilham o ledger e não duplicam XP nem moedas', async () => {
      const s = child()
      const results = await Promise.all([
        repo().awardForSubject(s.context, s.input),
        repo().awardForSubject(s.context, s.input),
      ])
      expect(results.reduce((sum, result) => sum + result.xpAwarded, 0)).toBe(20)
      expect(results.reduce((sum, result) => sum + result.coinsAwarded, 0)).toBe(2)
      expect(await eventsFor(s.profileId)).toHaveLength(1)
      expect(
        await database.connection.db
          .select()
          .from(coinEvents)
          .where(eq(coinEvents.userId, s.profileId)),
      ).toHaveLength(1)
      const replay = await repo().awardForSubject(s.context, s.input)
      expect(replay).toMatchObject({ xpAwarded: 0, totalXp: 20, coinsAwarded: 0, coinBalance: 2 })
    })

    test('sujeito, origem e vitrine divergentes recusam e não materializam identidade nem ledger', async () => {
      const s = child()
      for (const patch of [
        { userId: randomUUID() },
        { accountId: s.authorizer },
        { audience: 'adult' as const },
      ])
        expect(
          await failure(repo().awardForSubject(s.context, { ...s.input, ...patch })),
        ).toBeInstanceOf(ForbiddenError)
      expect(await eventsFor(s.profileId)).toEqual([])
      expect(
        await database.connection.db
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, s.profileId)),
      ).toEqual([])
    })

    test('proveniência divergente no perfil histórico desfaz inclusive o novo evento', async () => {
      const s = child(),
        { db } = database.connection
      await db.insert(gamificationProfiles).values({
        id: randomUUID(),
        userId: s.profileId,
        accountId: randomUUID(),
        audience: 'kids',
        createdAt: clock(),
        updatedAt: clock(),
      })
      expect(await failure(repo().awardForSubject(s.context, s.input))).toBeInstanceOf(
        LearnerProfileConflictError,
      )
      expect(await eventsFor(s.profileId)).toEqual([])
      expect(await db.select().from(coinEvents).where(eq(coinEvents.userId, s.profileId))).toEqual(
        [],
      )
    })

    test('perfil infantil encerrado e janela Auth expirada recusam novos eventos', async () => {
      const s = child(),
        { db } = database.connection
      await db.insert(canonicalLearnerProfiles).values({
        profileId: s.profileId,
        creatorAccountSnapshotId: s.creator,
        createdAt: clock(),
        deletedAt: clock(),
      })
      expect(await failure(repo().awardForSubject(s.context, s.input))).toBeInstanceOf(
        LearnerProfileConflictError,
      )
      const fresh = child()
      expect(
        await failure(
          repo(() => new Date(base + 2000)).awardForSubject(fresh.context, fresh.input),
        ),
      ).toBeInstanceOf(LearningIdentityUnavailableError)
      expect(await eventsFor(s.profileId)).toEqual([])
      expect(await eventsFor(fresh.profileId)).toEqual([])
    })

    test('espera pelo lock da premiação conserva o prazo original e desfaz todos os efeitos após expirar', async () => {
      const s = child(),
        { sql, db } = database.connection
      let now = base
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const holder = sql.begin(async (tx) => {
        const [session] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!session) throw new Error('Sessão da barreira ausente.')
        await tx`select pg_advisory_xact_lock(hashtextextended(${`gamification:${s.profileId}`},0))`
        held.resolve(session.pid)
        await release.promise
      })
      const blockerPid = await held.promise
      const awarding = repo(() => new Date(now)).awardForSubject(s.context, s.input)
      const observed = awarding.then(
        () => {},
        () => {},
      )
      try {
        const deadline = performance.now() + 1500
        let blocked = false
        while (performance.now() < deadline) {
          const [row] = await sql<
            { blocked: boolean }[]
          >`select exists(select 1 from pg_stat_activity where datname=current_database() and ${blockerPid}=any(pg_blocking_pids(pid))) as blocked`
          if (row?.blocked) {
            blocked = true
            break
          }
          await new Promise<void>((resolve) => setImmediate(resolve))
        }
        expect(blocked).toBe(true)
        now = base + 2001
        release.resolve()
        await holder
        expect(await failure(awarding)).toBeInstanceOf(LearningIdentityUnavailableError)
        expect(await eventsFor(s.profileId)).toEqual([])
        expect(
          await db.select().from(coinEvents).where(eq(coinEvents.userId, s.profileId)),
        ).toEqual([])
        expect(
          await db
            .select()
            .from(canonicalLearnerProfiles)
            .where(eq(canonicalLearnerProfiles.profileId, s.profileId)),
        ).toEqual([])
      } finally {
        release.resolve()
        await Promise.allSettled([holder, observed])
      }
    }, 10_000)
  },
)
