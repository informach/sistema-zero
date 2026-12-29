import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { StudioAiReserveInput } from '../../src/domain/ports/studio-ai-usage.port'
import { DrizzleStudioAiUsageRepository } from '../../src/infrastructure/persistence/drizzle/studio-ai-usage.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)(
  'AI usage provider facts per attempt — isolated real PG',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>,
      repo: DrizzleStudioAiUsageRepository
    const now = new Date('2026-12-05T12:00:00Z')
    const input = (): StudioAiReserveInput => ({
      actor: {
        accountId: randomUUID(),
        userId: randomUUID(),
        audience: 'adult',
        privileged: false,
      },
      now,
      day: '2026-12-05',
      estimateMicroUsd: 20,
      expiresAt: new Date(now.getTime() + 300000),
      externalAvailable: false,
      request: {
        runId: randomUUID(),
        projectId: 'synthetic-project',
        purpose: 'tutor',
        model: 'routing-placeholder',
        inputBytes: 1000,
        maxOutputTokens: 100,
        maxAttempts: 3,
      },
      limits: {
        dailyLimit: 10,
        monthlyLimit: 100,
        dailyMicroUsd: 1000,
        monthlyMicroUsd: 10000,
        maxConcurrent: 2,
        externalDailyRuns: 200,
        priceCaps: { prompt: 1, completion: 4, request: 0 },
      },
    })
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      repo = new DrizzleStudioAiUsageRepository(database.connection.db)
    }, 120000)
    afterAll(async () => {
      await database?.close()
    }, 30000)
    const outcome = (work: Promise<unknown>) =>
      work.then(
        () => null,
        (error: unknown) => error,
      )

    test('costs and calls remain with each actual provider/model, never all assigned to the final repair', async () => {
      const request = input()
      await repo.reserve(request)
      await repo.dispatch(request.actor, request.request.runId, 1, now)
      await repo.settle(
        request.actor,
        request.request.runId,
        {
          attempt: 1,
          status: 'confirmed',
          actualMicroUsd: 4,
          provider: 'openai',
          model: 'gpt-4.1',
        },
        now,
      )
      await repo.dispatch(request.actor, request.request.runId, 2, now)
      await repo.settle(
        request.actor,
        request.request.runId,
        {
          attempt: 2,
          status: 'confirmed',
          actualMicroUsd: 7,
          provider: 'anthropic',
          model: 'claude-sonnet-4-5',
        },
        now,
      )
      await repo.finish(request.actor, request.request.runId, now)
      const stats = await repo.stats('2026-12', now)
      expect(stats.find((row) => row.model === 'openai:gpt-4.1')).toMatchObject({
        confirmedMicroUsd: 4,
        uncertainMicroUsd: 0,
        calls: 1,
      })
      expect(stats.find((row) => row.model === 'anthropic:claude-sonnet-4-5')).toMatchObject({
        confirmedMicroUsd: 7,
        uncertainMicroUsd: 0,
        calls: 1,
      })
      expect(stats.reduce((sum, row) => sum + row.confirmedMicroUsd, 0)).toBe(11)
      expect(
        (await repo.costs(request.actor.accountId, request.day, now)).platform.today
          .confirmedMicroUsd,
      ).toBe(11)
    })

    test('replayed amount cannot acknowledge a different final provider/model and cannot double charge', async () => {
      const request = input()
      await repo.reserve(request)
      await repo.dispatch(request.actor, request.request.runId, 1, now)
      const first = {
        attempt: 1,
        status: 'confirmed' as const,
        actualMicroUsd: 3,
        provider: 'openai' as const,
        model: 'gpt-4.1',
      }
      await repo.settle(request.actor, request.request.runId, first, now)
      await repo.settle(request.actor, request.request.runId, first, now)
      expect(
        await outcome(
          repo.settle(
            request.actor,
            request.request.runId,
            { ...first, provider: 'anthropic', model: 'claude-sonnet-4-5' },
            now,
          ),
        ),
      ).toMatchObject({ code: 'STUDIO_AI_CONFLICT' })
      expect(
        (await repo.costs(request.actor.accountId, request.day, now)).platform.today,
      ).toMatchObject({ confirmedMicroUsd: 3, calls: 1 })
    })

    test('uncertain and reserved amounts are attributed once; known rejection remains zero and excluded accounts stay excluded', async () => {
      const request = input()
      await repo.reserve(request)
      await repo.dispatch(request.actor, request.request.runId, 1, now)
      await repo.settle(
        request.actor,
        request.request.runId,
        {
          attempt: 1,
          status: 'uncertain',
          provider: 'openrouter',
          model: 'openai/gpt-4.1',
          generationId: `gen-${randomUUID()}`,
        },
        now,
      )
      const ownOnly = await repo.stats('2026-12', now)
      const stats = ownOnly.filter(
        (row) => row.model === 'openrouter:openai/gpt-4.1' || row.model === 'routing-placeholder',
      )
      expect(stats.find((row) => row.model === 'openrouter:openai/gpt-4.1')).toMatchObject({
        confirmedMicroUsd: 0,
        uncertainMicroUsd: 20,
        reservedMicroUsd: 0,
        calls: 1,
      })
      const totals = await repo.costs(request.actor.accountId, request.day, now)
      expect(totals.platform.today).toMatchObject({
        confirmedMicroUsd: 0,
        uncertainMicroUsd: 20,
        reservedMicroUsd: 40,
        calls: 1,
      })
      const without = await repo.stats('2026-12', now, [request.actor.accountId])
      expect(without.some((row) => row.model === 'openrouter:openai/gpt-4.1')).toBe(false)
      await repo.finish(request.actor, request.request.runId, now)
      expect(
        (await repo.costs(request.actor.accountId, request.day, now)).platform.today
          .reservedMicroUsd,
      ).toBe(0)
      await repo.settle(
        request.actor,
        request.request.runId,
        { attempt: 1, status: 'confirmed', actualMicroUsd: 5 },
        now,
      )
      expect(
        (await repo.costs(request.actor.accountId, request.day, now)).platform.today,
      ).toMatchObject({ confirmedMicroUsd: 5, uncertainMicroUsd: 0, calls: 1 })
      const refused = input()
      await repo.reserve(refused)
      await repo.dispatch(refused.actor, refused.request.runId, 1, now)
      await repo.settle(
        refused.actor,
        refused.request.runId,
        { attempt: 1, status: 'rejected', provider: 'anthropic', model: 'not-available' },
        now,
      )
      expect(
        (await repo.stats('2026-12', now)).find((row) => row.model === 'anthropic:not-available'),
      ).toMatchObject({ confirmedMicroUsd: 0, uncertainMicroUsd: 0, calls: 1 })
    })

    test('a half provider attribution and a direct-provider OpenRouter generation are refused without changing the liability', async () => {
      const request = input()
      await repo.reserve(request)
      await repo.dispatch(request.actor, request.request.runId, 1, now)
      for (const metadata of [
        { provider: 'openai' as const },
        { model: 'gpt-4.1' },
        { provider: 'openai' as const, model: 'gpt-4.1', generationId: 'gen-invalid-direct' },
      ])
        expect(
          await outcome(
            repo.settle(
              request.actor,
              request.request.runId,
              { attempt: 1, status: 'confirmed', actualMicroUsd: 3, ...metadata },
              now,
            ),
          ),
        ).toMatchObject({ code: 'STUDIO_AI_CONFLICT' })
      expect(
        (await repo.costs(request.actor.accountId, request.day, now)).platform.today,
      ).toMatchObject({ confirmedMicroUsd: 0, uncertainMicroUsd: 20, calls: 1 })
    })
  },
)
