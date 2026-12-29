/** RED de corte: aplicação FREE e stores reais; Auth atual é frame sintético declarado, sem claim de aceite real Auth. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalJson, creativeToolAccessRef } from '@sistemazero/core/creations'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { prepareCreationUpload } from '../../src/application/creations/creation-application-rules'
import { FreeToolAccessService } from '../../src/application/creations/free-tool-access.service'
import { NativeFreeCreationsService } from '../../src/application/creations/native-free-creations.service'
import { FreeToolAccessUnavailableError } from '../../src/domain/creations/authorized-free-tool-context'
import { CreationSubjectGenerationConflictError } from '../../src/domain/creations/creation-subject-generation.errors'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import {
  JourneyHistoryReviewContext,
  JourneyReviewApplySchema,
} from '../../src/domain/gamification/journey-history-review'
import { LearnerProfileConflictError } from '../../src/domain/learning/learner-profile.errors'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { qualifyCreationSubjectGeneration } from '../../src/infrastructure/persistence/drizzle/creation-subject-generation'
import { DrizzleFreeToolAccessReader } from '../../src/infrastructure/persistence/drizzle/free-tool-access.reader'
import { DrizzleGamificationRepository } from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import { DrizzleJourneyHistoryReviewRepository } from '../../src/infrastructure/persistence/drizzle/journey-history-review.repository'
import { DrizzleKidsJourneyRepository } from '../../src/infrastructure/persistence/drizzle/kids-journey.repository'
import { DrizzleCanonicalLearningCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-creations.repository'
import { DrizzleNativeOwnGamificationRepository } from '../../src/infrastructure/persistence/drizzle/native-own-gamification.repository'
import { DrizzleNativeOwnPersonaRepository } from '../../src/infrastructure/persistence/drizzle/native-own-persona.repository'
import {
  adultJourneyGrants,
  canonicalLearnerProfiles,
  coinEvents,
  creationSubjectGenerations,
  entitlements,
  gamificationProfiles,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { creationAnchoringAuthFake } from '../support/creation-anchoring-auth-fake'
import { withCreationSourceMode } from '../support/creation-source-mode-fixture'
import { learnerMaterializationV2Fixture } from '../support/learner-materialization-v2-fixture'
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
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>,
      journey: DrizzleKidsJourneyRepository
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      journey = new DrizzleKidsJourneyRepository(database.connection.db)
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
      const command: Parameters<NativeFreeCreationsService['reserve']>[1] = {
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
      }
      expect(await failure(free.reserve(actor, command))).toBeInstanceOf(
        FreeToolAccessUnavailableError,
      )
      // Protege WRITE mesmo sem passar pela leitura comercial da aplicação.
      expect(
        await failure(
          new DrizzleCanonicalLearningCreationsRepository(db, clock).reserve(context(), {
            ...prepareCreationUpload(command),
            tool: 'molda',
          }),
        ),
      ).toBeInstanceOf(CreationSubjectGenerationConflictError)
      expect(
        await db
          .select()
          .from(creationSubjectGenerations)
          .where(eq(creationSubjectGenerations.subjectId, accountId)),
      ).toHaveLength(0)
      const [untouched] = await db
        .select()
        .from(gamificationProfiles)
        .where(eq(gamificationProfiles.userId, accountId))
      expect(untouched).toMatchObject({ xp: 777, coinBalance: 333 })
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
    test('V2 recusa ledger de moedas órfão sem222; não cria registry/âncora nem apaga evidência', async () => {
      const db = database.connection.db,
        profileId = randomUUID(),
        creator = randomUUID(),
        familyId = randomUUID()
      await db.insert(coinEvents).values({
        id: randomUUID(),
        userId: profileId,
        audience: 'kids',
        sourceType: 'mission_reward',
        sourceId: 'old-reward',
        amount: 5,
        balanceAfter: 5,
        createdAt: oldAt,
      })
      expect(
        await failure(
          journey.initializeLearnerV2(
            learnerMaterializationV2Fixture({
              creatorAccountSnapshotId: creator,
              learner: {
                profileId,
                admission: 'pending',
                custody: { kind: 'family_account', familyId },
              },
              authProfileCreatedAtUTC6: newAuthBirth,
              creation: {
                requestId: randomUUID(),
                requestHash: 'a'.repeat(64),
                authorityRef: randomUUID(),
                createdAtUTC6: newAuthBirth,
              },
            }),
          ),
        ),
      ).toBeInstanceOf(LearnerProfileConflictError)
      expect(
        await db
          .select()
          .from(creationSubjectGenerations)
          .where(eq(creationSubjectGenerations.subjectId, profileId)),
      ).toHaveLength(0)
      expect(
        await db.select().from(coinEvents).where(eq(coinEvents.userId, profileId)),
      ).toHaveLength(1)
      expect(
        await db
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, profileId)),
      ).toHaveLength(0)
    })
    test('lote V3: a revisão de creations não qualifica gamification, curriculum nem persona; a da Jornada de gamification não qualifica creations', async () => {
      const db = database.connection.db,
        q = database.connection.sql,
        now = () => new Date(),
        generation = '2026-11-01T12:00:00.123456Z',
        auth = creationAnchoringAuthFake({ clock: now }),
        actor = { userId: randomUUID(), sessionId: randomUUID() },
        onlyCreations = randomUUID(),
        onlyGamification = randomUUID()
      for (const id of [onlyCreations, onlyGamification]) {
        const at = now().toISOString()
        await q`insert into members.creations (id,audience,user_id,account_id,tool,item_id,name,kind,item_updated_at,created_at,synced_at,revision,storage_ref,format_version,bytes)
          values (${randomUUID()},'adult',${id},${id},'studio',${randomUUID()},'Obra','pro',${at},${at},${at},1,${`creations/adult/${id}/studio/x/1.json.gz`},1,20)`
        auth.add({ kind: 'adult', id, createdAt: generation })
      }
      await db.insert(gamificationProfiles).values({
        id: randomUUID(),
        userId: onlyGamification,
        accountId: onlyGamification,
        audience: 'adult',
        xp: 12,
        coinBalance: 3,
        createdAt: now(),
        updatedAt: now(),
      })
      // O caminho reaproveitado pelo lote V3 (revisão da Jornada), um domínio por sujeito.
      const review = async (accountId: string, domain: 'creations' | 'gamification') => {
        const subject = { kind: 'adult_account' as const, accountId }
        const selection = { operationId: randomUUID(), subject, domains: [domain] }
        const request = { actor, ids: [accountId] }
        const capture = async () =>
          JourneyHistoryReviewContext.capture({
            inspection: await auth.identities.inspect(request),
            lifecycle: await auth.lifecycle.read({
              purpose: 'learning_event_delivery_lifecycle',
              operationId: selection.operationId,
              subjects: [subject],
            }),
            request,
            selection,
            clock: now,
          })
        const repository = new DrizzleJourneyHistoryReviewRepository(db, now)
        const preview = await repository.preview(await capture(), selection)
        return repository.apply(
          await capture(),
          JourneyReviewApplySchema.parse({
            ...selection,
            confirmPreservedHistory: true,
            expectedSnapshots: preview.expectedSnapshots,
          }),
        )
      }
      expect((await review(onlyCreations, 'creations')).state).toBe('applied')
      expect((await review(onlyGamification, 'gamification')).state).toBe('applied')
      const context = (accountId: string) =>
        LearningCreationContext.capture(
          currentLearningActorFixture({
            kind: 'adult_account',
            accountId,
            role: 'customer',
            clock: now,
            authCreatedAtUTC6: generation,
          }),
          now,
        )
      const qualify = (
        accountId: string,
        domain: 'creations' | 'gamification' | 'curriculum' | 'persona',
      ) =>
        db.transaction((tx) =>
          qualifyCreationSubjectGeneration(tx, context(accountId), false, async () => {}, domain),
        )
      expect(await qualify(onlyCreations, 'creations')).toBe(true)
      for (const domain of ['gamification', 'curriculum', 'persona'] as const)
        expect(await failure(qualify(onlyCreations, domain))).toBeInstanceOf(
          LearningSubjectClassificationRequiredError,
        )
      expect(await qualify(onlyGamification, 'gamification')).toBe(true)
      expect(await failure(qualify(onlyGamification, 'creations'))).toBeInstanceOf(
        LearningSubjectClassificationRequiredError,
      )
      // Os leitores vivos seguem a mesma regra: a gamificação e a persona do sujeito revisado só em
      // creations recusam, e nada foi adotado.
      expect(
        await failure(
          new DrizzleNativeOwnGamificationRepository(db, now, {
            observeTools() {},
            observeRecordedCourse() {},
          }).me(context(onlyCreations)),
        ),
      ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
      expect(
        await failure(
          new DrizzleNativeOwnPersonaRepository(db, now).avatar(context(onlyCreations)),
        ),
      ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
    })
    test('sujeitos limpos ganham somente sua própria âncora; perfil/adulto UUID igual não compartilham XP ou carteira', async () => {
      // Virada, lotes V5 e V7a: o gravador canônico da família e do adulto só grava com a fonte
      // virada (a ativação de verdade). As provas de cima deixam V1 de sujeito revisado sem
      // importação (o selo recusaria), e depois da escrita nativa a fonte não volta ao `legacy` (só
      // para frente): esta prova roda num banco próprio, por último.
      const shared = { database, journey }
      database = await openAccessRightsDatabase()
      journey = new DrizzleKidsJourneyRepository(database.connection.db)
      try {
        await withCreationSourceMode(database.connection, 'canonical', async () => {
          const db = database.connection.db,
            id = randomUUID(),
            creator = randomUUID(),
            authorizer = randomUUID(),
            familyId = randomUUID()
          expect(
            await journey.initializeLearnerV2(
              learnerMaterializationV2Fixture({
                creatorAccountSnapshotId: creator,
                learner: {
                  profileId: id,
                  admission: 'pending',
                  custody: { kind: 'family_account', familyId },
                },
                authProfileCreatedAtUTC6: newAuthBirth,
                creation: {
                  requestId: randomUUID(),
                  requestHash: 'a'.repeat(64),
                  authorityRef: randomUUID(),
                  createdAtUTC6: newAuthBirth,
                },
              }),
            ),
          ).not.toBeNull()
          const childContext = () =>
            LearningCreationContext.capture(
              currentLearningActorFixture({
                kind: 'learner_profile',
                profileId: id,
                creatorAccountSnapshotId: creator,
                authorizerAccountId: authorizer,
                familyId,
                financialOriginAccountId: null,
                clock,
                authCreatedAtUTC6: newAuthBirth,
              }),
              clock,
            )
          await new DrizzleGamificationRepository(db, clock).awardForSubject(
            childContext().storage,
            {
              userId: id,
              accountId: creator,
              audience: 'kids',
              events: [{ sourceType: 'lesson_complete', sourceId: randomUUID(), amount: 10 }],
              now: clock(),
              today: '2027-04-01',
              privileged: false,
            },
          )
          // Equipe regular própria é permitida no editor por decisão vigente; não usa claim como papel.
          const actor: LearningDeliveryActor = {
              kind: 'adult_account',
              accountId: id,
              sessionId: randomUUID(),
              sessionExpiresAt: new Date(base + 3600000).toISOString(),
            },
            source = () =>
              currentLearningActorFixture({
                kind: 'adult_account',
                accountId: id,
                role: 'admin',
                deliveryActor: actor,
                clock,
                authCreatedAtUTC6: newAuthBirth,
              }),
            reader = new DrizzleFreeToolAccessReader(db, clock),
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
          const reserve = await free.reserve(actor, {
            tool: 'molda',
            catalogAudience: 'kids',
            itemId: randomUUID(),
            name: 'Nova obra adulta',
            kind: 'model',
            itemUpdatedAt: clock(),
            bytes: 20,
            formatVersion: 1,
            baseRevision: 0,
            parts: [],
            numberedIntent: numberedAcceptanceFixture(),
          })
          expect(reserve.result.storageKey).toContain('subject-creations/v1/adult_account/')
          const anchors = await db
            .select()
            .from(creationSubjectGenerations)
            .where(eq(creationSubjectGenerations.subjectId, id))
          expect(anchors.map((row) => row.subjectKind).sort()).toEqual([
            'adult_account',
            'learner_profile',
          ])
          const gamification = new DrizzleNativeOwnGamificationRepository(db, clock, {
            observeTools() {},
            observeRecordedCourse() {},
          })
          expect(
            await gamification.me(LearningCreationContext.capture(source(), clock)),
          ).toMatchObject({ xp: 0, coins: { balance: 0 } })
          expect(await gamification.me(childContext())).toMatchObject({ xp: 10 })
          expect(
            await new DrizzleNativeOwnPersonaRepository(db, clock).avatar(
              LearningCreationContext.capture(source(), clock),
            ),
          ).toMatchObject({ balance: 0 })
        })
      } finally {
        const own = database
        ;({ database, journey } = shared)
        await own.close()
      }
    }, 120000)
  },
)
