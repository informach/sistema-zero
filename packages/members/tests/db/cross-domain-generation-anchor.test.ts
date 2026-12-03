/** RED de corte: aplicação FREE e stores reais; Auth atual é frame sintético declarado, sem claim de aceite real Auth. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalJson, creativeToolAccessRef } from '@sistemazero/core/creations'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { FreeToolAccessService } from '../../src/application/creations/free-tool-access.service'
import { NativeFreeCreationsService } from '../../src/application/creations/native-free-creations.service'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { DrizzleFreeToolAccessReader } from '../../src/infrastructure/persistence/drizzle/free-tool-access.reader'
import { DrizzleCanonicalLearningCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-creations.repository'
import { DrizzleNativeOwnGamificationRepository } from '../../src/infrastructure/persistence/drizzle/native-own-gamification.repository'
import { DrizzleNativeOwnPersonaRepository } from '../../src/infrastructure/persistence/drizzle/native-own-persona.repository'
import {
  adultJourneyGrants,
  creationSubjectGenerations,
  entitlements,
  gamificationProfiles,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'
import { numberedAcceptanceFixture } from '../support/numbered-creation-intent-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2027-04-01T12:00:00.000Z'),
  clock = () => new Date(base),
  newAuthBirth = '2027-04-01T00:00:00.123456Z',
  oldAt = new Date('2025-04-01T00:00:00.000Z'),
  failure = (work: Promise<unknown>) =>
    work.then(
      () => null,
      (error: unknown) => error,
    )
describe.skipIf(!accessRightsDatabaseUrl)(
  'âncora cruzada FREE e histórico de gamificação/persona',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60000)
    afterAll(async () => {
      await database?.close()
    }, 20000)
    test('reserva FREE não pode qualificar carteira/conquistas antigas sem prova de geração', async () => {
      const db = database.connection.db,
        accountId = randomUUID(),
        actor: LearningDeliveryActor = {
          kind: 'adult_account',
          accountId,
          sessionId: randomUUID(),
          sessionExpiresAt: new Date(base + 3600000).toISOString(),
        },
        source = () =>
          currentLearningActorFixture({
            kind: 'adult_account',
            accountId,
            role: 'customer',
            clock,
            deliveryActor: actor,
            authCreatedAtUTC6: newAuthBirth,
          }),
        context = () => LearningCreationContext.capture(source(), clock),
        gamification = new DrizzleNativeOwnGamificationRepository(db, clock, {
          observeTools() {},
          observeRecordedCourse() {},
        }),
        persona = new DrizzleNativeOwnPersonaRepository(db, clock)
      // Histórico anterior, sem222 e sem prova de Auth.createdAt. Datas só identificam a fixture;
      // a correção NÃO pode adotá-lo ou classificá-lo por timestamp/UUID/role atual.
      await db.insert(gamificationProfiles).values({
        id: randomUUID(),
        userId: accountId,
        accountId,
        audience: 'adult',
        xp: 777,
        coinBalance: 333,
        createdAt: oldAt,
        updatedAt: oldAt,
      })
      await db
        .insert(adultJourneyGrants)
        .values({ userId: accountId, capability: 'molda', policyVersion: 1, grantedAt: oldAt })
      expect(await failure(gamification.me(context()))).toBeInstanceOf(
        LearningSubjectClassificationRequiredError,
      )
      expect(await failure(persona.avatar(context()))).toBeInstanceOf(
        LearningSubjectClassificationRequiredError,
      )
      const license = randomUUID(),
        product = randomUUID(),
        ref = creativeToolAccessRef('molda', 'adult')
      await db.insert(entitlements).values({
        id: license,
        userId: accountId,
        productId: product,
        productKind: 'content',
        accessType: 'community',
        courseRef: ref,
        sourceKind: 'manual',
        sourceId: license,
        idempotencyKey: license,
        grantedAt: clock(),
        createdAt: clock(),
        updatedAt: clock(),
        snapshot: {
          offerId: license,
          offerSlug: 'qa-current',
          productId: product,
          sku: ref,
          name: 'Molda atual',
          kind: 'content',
          accessType: 'community',
          courseRef: ref,
          fulfillment: null,
          resolvedAt: clock().toISOString(),
        },
      })
      const reader = new DrizzleFreeToolAccessReader(db, clock),
        access = new FreeToolAccessService({
          actors: {
            resolve: async (input) => {
              if (canonicalJson(input) !== canonicalJson(actor))
                throw new Error('Ator de fixture divergente.')
              return source()
            },
          },
          reader,
          subjects: reader,
          shadow: { observeTools() {} },
          clock,
        }),
        free = new NativeFreeCreationsService({
          access,
          creations: new DrizzleCanonicalLearningCreationsRepository(db, clock),
        })
      const reserved = await free.reserve(actor, {
        tool: 'molda',
        catalogAudience: 'adult',
        itemId: randomUUID(),
        name: 'Nova obra',
        kind: 'model',
        itemUpdatedAt: clock(),
        bytes: 20,
        formatVersion: 1,
        baseRevision: 0,
        parts: [],
        numberedIntent: numberedAcceptanceFixture(),
      })
      expect(reserved.result.revision).toBe(1)
      expect(
        await db
          .select()
          .from(creationSubjectGenerations)
          .where(eq(creationSubjectGenerations.subjectId, accountId)),
      ).toHaveLength(1)
      const gamificationResult = await gamification.me(context()).then(
          (value) => ({ adoptedXp: value.xp }),
          (error) => ({ refused: error instanceof LearningSubjectClassificationRequiredError }),
        ),
        personaResult = await persona.avatar(context()).then(
          (value) => ({ adoptedBalance: value.balance }),
          (error) => ({ refused: error instanceof LearningSubjectClassificationRequiredError }),
        )
      expect({ gamification: gamificationResult, persona: personaResult }).toEqual({
        gamification: { refused: true },
        persona: { refused: true },
      })
    })
  },
)
