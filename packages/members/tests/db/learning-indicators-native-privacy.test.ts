import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { localDateSaoPaulo } from '../../src/domain/gamification/gamification'
import type { StudioAiReserveInput } from '../../src/domain/ports/studio-ai-usage.port'
import { DrizzleLearningIndicatorsRepository } from '../../src/infrastructure/persistence/drizzle/learning-indicators.repository'
import {
  activityAttempts,
  courseRatings,
  courses,
  learningCourseRatings,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStudioAiUsageRepository } from '../../src/infrastructure/persistence/drizzle/studio-ai-usage.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)(
  'Indicadores: pessoas e opiniões nativas no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const now = new Date()
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 120_000)
    afterAll(async () => {
      await database?.close()
    }, 30_000)
    const read = (excludeAccountIds: string[] = []) =>
      new DrizzleLearningIndicatorsRepository(database.connection.db).read({
        from: new Date(now.getTime() - 86_400_000),
        to: now,
        now,
        excludeAccountIds,
      })

    test('dez tentativas da mesma criança não satisfazem o piso de dez pessoas', async () => {
      const profileId = randomUUID(),
        creatorAccountId = randomUUID()
      await database.connection.db.insert(activityAttempts).values(
        Array.from({ length: 10 }, () => ({
          id: randomUUID(),
          profileId,
          creatorAccountId,
          familyId: randomUUID(),
          libraryId: randomUUID(),
          activityId: randomUUID(),
          revisionId: randomUUID(),
          variantId: randomUUID(),
          originKind: 'family_library',
          origin: { kind: 'family_library' },
          libraryLicenseId: randomUUID(),
          policy: {},
          state: 'created',
          startedAt: now,
          updatedAt: now,
        })),
      )
      expect((await read()).activitySteps).toEqual([{ state: 'created', attempts: null }])
    })

    test('lê notas nativas por namespace e exclui a conta de teste sem excluir a criança de UUID igual', async () => {
      const adultCourse = randomUUID(),
        childCourse = randomUUID(),
        legacyCourse = randomUUID()
      const testAccount = randomUUID(),
        historicalCreator = randomUUID()
      await database.connection.db.insert(courses).values([
        {
          id: adultCourse,
          slug: `adult-${adultCourse}`,
          title: 'Adultos',
          audience: 'adult',
          status: 'published',
          createdAt: now,
          updatedAt: now,
        },
        {
          id: childCourse,
          slug: `child-${childCourse}`,
          title: 'Crianças',
          audience: 'kids',
          status: 'published',
          createdAt: now,
          updatedAt: now,
        },
        {
          id: legacyCourse,
          slug: `legacy-${legacyCourse}`,
          title: 'Legado sem classificação',
          audience: 'adult',
          status: 'published',
          createdAt: now,
          updatedAt: now,
        },
      ])
      const adults = [testAccount, ...Array.from({ length: 9 }, () => randomUUID())]
      const children = [testAccount, ...Array.from({ length: 9 }, () => randomUUID())]
      await database.connection.db.insert(learningCourseRatings).values([
        ...adults.map((id) => ({
          id: randomUUID(),
          subjectKind: 'adult_account' as const,
          subjectId: id,
          creatorAccountSnapshotId: id,
          courseId: adultCourse,
          ratingHalf: 8,
          createdAt: now,
          updatedAt: now,
        })),
        ...children.map((id) => ({
          id: randomUUID(),
          subjectKind: 'learner_profile' as const,
          subjectId: id,
          creatorAccountSnapshotId: historicalCreator,
          courseId: childCourse,
          ratingHalf: 8,
          createdAt: now,
          updatedAt: now,
        })),
      ])
      await database.connection.db.insert(courseRatings).values(
        adults.map((userId) => ({
          id: randomUUID(),
          userId,
          subjectKind: 'learner_profile' as const,
          courseId: legacyCourse,
          ratingHalf: 2,
          createdAt: now,
          updatedAt: now,
        })),
      )
      const before = (await read()).courseRatings
      expect(before.find((row) => row.courseId === adultCourse)).toMatchObject({
        average: 4,
        ratings: 10,
      })
      expect(before.find((row) => row.courseId === childCourse)).toMatchObject({
        average: 4,
        ratings: 10,
      })
      expect(before.some((row) => row.courseId === legacyCourse)).toBe(false)
      const after = (await read([testAccount])).courseRatings
      expect(after).toEqual([{ courseId: childCourse, title: 'Crianças', average: 4, ratings: 10 }])
    })

    test('exclui o custo da conta de teste antes da agregação, preservando o custo da família real', async () => {
      const repo = new DrizzleStudioAiUsageRepository(database.connection.db)
      const testAccount = randomUUID(),
        realAccount = randomUUID()
      for (const [accountId, actualMicroUsd] of [
        [testAccount, 20],
        [realAccount, 3],
      ] as const) {
        const input: StudioAiReserveInput = {
          actor: { accountId, userId: randomUUID(), privileged: false },
          now,
          day: localDateSaoPaulo(now),
          estimateMicroUsd: 30,
          expiresAt: new Date(now.getTime() + 60_000),
          externalAvailable: false,
          request: {
            runId: randomUUID(),
            projectId: 'synthetic-cost',
            purpose: 'tutor',
            model: 'test/model',
            inputBytes: 100,
            maxOutputTokens: 100,
            maxAttempts: 1,
          },
          limits: {
            dailyLimit: 10,
            monthlyLimit: 100,
            dailyMicroUsd: 1000,
            monthlyMicroUsd: 10000,
            maxConcurrent: 2,
            externalDailyRuns: 100,
            priceCaps: { prompt: 1, completion: 1, request: 0 },
          },
        }
        expect(await repo.reserve(input)).toMatchObject({ allowed: true, source: 'platform' })
        await repo.dispatch(input.actor, input.request.runId, 1, now)
        await repo.settle(
          input.actor,
          input.request.runId,
          {
            attempt: 1,
            status: 'confirmed',
            actualMicroUsd,
            generationId: `synthetic-${randomUUID()}`,
          },
          now,
        )
        await repo.finish(input.actor, input.request.runId, now)
      }
      const month = localDateSaoPaulo(now).slice(0, 7)
      expect(
        (await repo.stats(month, now)).reduce((sum, row) => sum + row.confirmedMicroUsd, 0),
      ).toBe(23)
      expect(
        (await repo.stats(month, now, [testAccount])).reduce(
          (sum, row) => sum + row.confirmedMicroUsd,
          0,
        ),
      ).toBe(3)
    })
  },
)
