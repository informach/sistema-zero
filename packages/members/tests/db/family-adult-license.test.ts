/** SQL e fulfillment reais; fatos Auth/financiamento declarados, sem cobrança ou aceite humano real. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ComponentFulfillmentCommand } from '@sistemazero/core/commerce/family-order'
import { currentLearningStorageContext } from '@sistemazero/core/learning-identity/current-actor'
import { eq, sql } from 'drizzle-orm'
import { HubAccessCheckService } from '../../src/application/access-check/hub-access-check.service'
import { FulfillPurchasedComponentsService } from '../../src/application/commerce/fulfill-purchased-components.service'
import { FreeToolAccessService } from '../../src/application/creations/free-tool-access.service'
import { LearnerCoursesService } from '../../src/application/learning/learner-courses.service'
import { LearningAdultFamilyAccessService } from '../../src/application/learning/learning-adult-family-access.service'
import { LearningOwnIdentityService } from '../../src/application/learning/learning-own-identity.service'
import {
  CurrentAccountFamilyMembershipSchema,
  familyAdultLicenseCoverage,
} from '../../src/domain/access-rights/family-adult-license'
import { purchaseSourceId } from '../../src/domain/commerce/purchase-delivery'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import type { OwnRegularSessionAuthority } from '../../src/domain/ports/own-regular-session-authority.port'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { qualifyCreationSubjectGeneration } from '../../src/infrastructure/persistence/drizzle/creation-subject-generation'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { readFamilyAdultSourceEvidenceOn } from '../../src/infrastructure/persistence/drizzle/family-adult-license.reader'
import { DrizzleFamilyAdultLicenseReader } from '../../src/infrastructure/persistence/drizzle/family-adult-license.repository'
import { DrizzleFreeToolAccessReader } from '../../src/infrastructure/persistence/drizzle/free-tool-access.reader'
import { assertFreeToolReservationOn } from '../../src/infrastructure/persistence/drizzle/free-tool-reservation-policy'
import { createHubAccessReader } from '../../src/infrastructure/persistence/drizzle/hub-access.reader'
import { DrizzleLearningCourseCollectionReader } from '../../src/infrastructure/persistence/drizzle/learning-course-collection.reader'
import { withLearningStorageWrite } from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import { assertNativeAdultRecordedCourseRewardOn } from '../../src/infrastructure/persistence/drizzle/native-own-course-reward-license'
import { DrizzlePurchaseFulfillmentRepository } from '../../src/infrastructure/persistence/drizzle/purchase-fulfillment.repository'
import {
  accessGrantSources,
  courses,
  entitlements,
  profileAllocations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { purchasedComponentFixture } from '../support/purchased-component.fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)(
  'licença digital dos adultos da família no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const db = () => database.connection.db
    let at = Date.parse('2026-12-12T12:00:00.000Z')
    const clock = () => new Date(at),
      accountId = randomUUID(),
      peerId = randomUUID(),
      familyId = randomUUID()
    const resource = { kind: 'free_tool' as const, tool: 'molda' as const }
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 120000)
    afterAll(async () => {
      await database?.close()
    })
    function snapshot(id: string, joined = true) {
      return CurrentAccountFamilyMembershipSchema.parse({
        facts: {
          source: 'auth-family-adult-membership-v1',
          accountId: id,
          memberships: joined
            ? [
                {
                  familyId,
                  familyVersion: 1,
                  membershipVersion: 1,
                  startsAt: '2026-12-01T00:00:00.000Z',
                  endsAt: null,
                },
              ]
            : [],
        },
        window: { checkedAt: clock().toISOString(), validUntil: new Date(at + 2000).toISOString() },
      })
    }
    async function read(id: string, joined = true, lock = false) {
      const scope = snapshot(id, joined)
      return db().transaction(
        async (tx) => {
          const beforeSql = async () => {
            await tx.execute(
              sql`select set_config('statement_timeout','1900ms',true),set_config('lock_timeout','1900ms',true)`,
            )
          }
          const sources = await readFamilyAdultSourceEvidenceOn(
            tx,
            scope,
            resource,
            () => at,
            beforeSql,
            lock,
          )
          return {
            sources,
            coverage: familyAdultLicenseCoverage(
              { accountId: id, resource, action: 'start' },
              scope,
              sources,
              clock(),
            ),
          }
        },
        { isolationLevel: 'repeatable read', accessMode: lock ? 'read write' : 'read only' },
      )
    }
    function command(): ComponentFulfillmentCommand {
      const component = purchasedComponentFixture({
        delivery: {
          kind: 'resource_access',
          profileCapacity: 2,
          actions: ['start', 'continue', 'read', 'export'],
          resources: [{ kind: 'digital_catalog', audience: 'family' }, resource],
        },
      })
      return {
        operationId: randomUUID(),
        orderId: randomUUID(),
        componentId: component.id,
        generation: 1,
        snapshotSha256: 'd'.repeat(64),
        component,
        parentComponent: null,
        beneficiary: { kind: 'family', familyId },
        fundedAt: '2026-12-01T12:05:00.000Z',
        period: { startsAt: '2026-12-01T12:05:00.000Z', endsAt: '2027-01-01T12:05:00.000Z' },
      }
    }
    test('a compra real de Base no banco cobre os dois adultos sem criar vaga infantil ou matrícula legada', async () => {
      const service = new FulfillPurchasedComponentsService({
          purchases: new DrizzlePurchaseFulfillmentRepository(db()),
          clock,
        }),
        purchase = command()
      await service.fulfill(purchase)
      const publishedId = randomUUID(),
        archivedId = randomUUID(),
        schoolId = randomUUID()
      await db()
        .insert(courses)
        .values(
          [publishedId, archivedId, schoolId].map((id) => ({
            id,
            slug: id,
            title: 'Prova declarada do catálogo familiar',
            audience: 'adult' as const,
            status: id === archivedId ? ('archived' as const) : ('published' as const),
            origin: 'app_specific' as const,
            destination: id === schoolId ? ('escola' as const) : ('familia' as const),
            createdAt: clock(),
            updatedAt: clock(),
          })),
        )
      for (const id of [accountId, peerId]) {
        expect((await read(id)).coverage.state).toBe('covered')
        expect((await read(id, true, true)).coverage.state).toBe('covered')
        for (const kind of ['adult_account', 'owned_learner_profile'] as const) {
          const source = freeToolActorFixture({
              clock,
              kind,
              ...(kind === 'adult_account' ? { subjectId: id } : { authorizer: id }),
              familyMemberships: snapshot(id).facts.memberships,
            }),
            creation = LearningCreationContext.capture(source, clock)
          await withLearningStorageWrite(
            db(),
            creation.storage,
            clock,
            (tx, _identity, _at, budget) =>
              qualifyCreationSubjectGeneration(tx, creation, true, budget),
          )
          const reader = new DrizzleFreeToolAccessReader(db(), clock),
            access = new FreeToolAccessService({
              actors: { resolve: async () => source },
              reader,
              subjects: reader,
              shadow: { observeTools: () => {} },
              clock,
            }),
            selection = {
              resource,
              operation: 'reserve' as const,
              catalogAudience: 'adult' as const,
            },
            authorized = await access.authorize({
              purpose: 'free_tool_access_v1',
              actor: source.actor,
              selection,
            })
          expect(authorized.view.canReserve).toBe(true)
          const accepted = authorized.creationContext('reserve')
          await withLearningStorageWrite(
            db(),
            accepted.storage,
            clock,
            (tx, _identity, _at, budget) =>
              assertFreeToolReservationOn(tx, accepted, selection, budget),
          )
          expect(accepted.identity).toEqual(source.identity)
          const regular: OwnRegularSessionAuthority = {
              read: async (request) => ({
                state: 'resolved',
                request,
                accountId: id,
                role: 'customer',
                userVersion: 1,
                ...(request.includeFamilyMembership
                  ? { familyMembership: snapshot(id).facts }
                  : {}),
                checkedAt: clock().toISOString(),
                validUntil: new Date(at + 2000).toISOString(),
              }),
            },
            family = new LearningAdultFamilyAccessService({
              regular,
              licenses: new DrizzleFamilyAdultLicenseReader(db()),
            }),
            courseSelection = {
              resource: { kind: 'course' as const, courseId: randomUUID() },
              action: 'read' as const,
              catalogPublished: true,
            },
            executionActor = {
              userId:
                source.identity.kind === 'adult_account'
                  ? source.identity.accountId
                  : source.identity.profileId,
              accountId: id,
              regularSessionId:
                source.actor.kind === 'learner_profile' ? undefined : source.actor.sessionId,
              privileged: false,
            },
            courseLicense = await family.read(
              executionActor,
              currentLearningStorageContext(source),
              courseSelection,
              source,
            )
          expect(courseLicense?.period.endsAt).toBe('2027-01-08T12:05:00.000Z')
          expect(courseLicense?.validUntil).toBe(at + 2000)
          const licensedCourse = await new DrizzleCourseRepository(db()).findCourseById(publishedId)
          if (!licensedCourse) throw new Error('Curso declarado ausente.')
          const rewardContext = LearningCreationContext.capture(source, clock)
          await withLearningStorageWrite(
            db(),
            rewardContext.storage,
            clock,
            (tx, _identity, _at, budget) =>
              assertNativeAdultRecordedCourseRewardOn(tx, rewardContext, licensedCourse, budget),
          )
          expect(
            await family.read(
              executionActor,
              currentLearningStorageContext(source),
              { ...courseSelection, catalogPublished: false },
              source,
            ),
          ).toBeNull()
          const collection = new LearnerCoursesService({
              own: new LearningOwnIdentityService({ regular, clock }),
              adultFamily: family,
              recorded: {
                collection: async () => {
                  throw new Error('Catálogo adulto não usa guarda infantil.')
                },
              },
              entitlements: new DrizzleEntitlementRepository(db()),
              courses: new DrizzleCourseRepository(db()),
              facts: new DrizzleLearningCourseCollectionReader(db(), clock),
              kidsRegistry: {
                owners: async () => {
                  throw new Error('Catálogo adulto não requer vaga infantil.')
                },
              },
              clock,
            }),
            listed = await collection.list({
              actor: executionActor,
              storage: { resolve: async () => currentLearningStorageContext(source) },
            })
          expect(listed.courses.some((course) => course.courseId === publishedId)).toBe(true)
          expect(listed.courses.some((course) => course.courseId === archivedId)).toBe(false)
          expect(listed.courses.some((course) => course.courseId === schoolId)).toBe(false)
        }
      }
      expect((await read(accountId, false)).coverage.state).toBe('not_covered')
      expect(
        await db()
          .select()
          .from(profileAllocations)
          .where(eq(profileAllocations.beneficiaryId, familyId)),
      ).toEqual([])
      expect(await db().select().from(entitlements)).toEqual([])
      const id = purchaseSourceId(purchase.orderId, purchase.componentId)
      await db()
        .update(accessGrantSources)
        .set({ state: 'revoked', version: 2, updatedAt: clock() })
        .where(eq(accessGrantSources.id, id))
      expect((await read(accountId)).coverage.state).toBe('revoked')
      const revokedSource = freeToolActorFixture({
          kind: 'adult_account',
          subjectId: accountId,
          familyMemberships: snapshot(accountId).facts.memberships,
          clock,
        }),
        revokedContext = LearningCreationContext.capture(revokedSource, clock),
        revokedCourse = await new DrizzleCourseRepository(db()).findCourseById(publishedId)
      if (!revokedCourse) throw new Error('Curso declarado ausente.')
      await expect(
        withLearningStorageWrite(
          db(),
          revokedContext.storage,
          clock,
          (tx, _identity, _at, budget) =>
            assertNativeAdultRecordedCourseRewardOn(tx, revokedContext, revokedCourse, budget),
        ),
      ).rejects.toBeInstanceOf(AccessDeniedError)
    })
    test('a entrega real da comunidade cobre os adultos somente no espaço concedido', async () => {
      const observedAt = Date.parse('2026-12-12T12:00:00.000Z')
      const current = () => new Date(observedAt)
      const communityFamily = randomUUID()
      const adults = [randomUUID(), randomUUID()]
      const community = { kind: 'community' as const, spaceId: randomUUID(), institutionId: null }
      const component = purchasedComponentFixture({
        delivery: {
          kind: 'resource_access',
          profileCapacity: 2,
          actions: ['start', 'continue', 'read', 'export', 'publish'],
          resources: [{ kind: 'digital_catalog', audience: 'family' }, community],
        },
      })
      const purchase = {
        ...command(),
        componentId: component.id,
        component,
        beneficiary: { kind: 'family' as const, familyId: communityFamily },
      }
      await new FulfillPurchasedComponentsService({
        purchases: new DrizzlePurchaseFulfillmentRepository(db()),
        clock: current,
      }).fulfill(purchase)
      async function coverage(account: string, resource: typeof community) {
        const scope = CurrentAccountFamilyMembershipSchema.parse({
          facts: {
            source: 'auth-family-adult-membership-v1',
            accountId: account,
            memberships: [
              {
                familyId: communityFamily,
                familyVersion: 1,
                membershipVersion: 1,
                startsAt: '2026-12-01T00:00:00.000Z',
                endsAt: null,
              },
            ],
          },
          window: {
            checkedAt: current().toISOString(),
            validUntil: new Date(observedAt + 2000).toISOString(),
          },
        })
        return db().transaction(
          async (tx) => {
            const sources = await readFamilyAdultSourceEvidenceOn(
              tx,
              scope,
              resource,
              () => observedAt,
              async () => {
                await tx.execute(
                  sql`select set_config('statement_timeout','1900ms',true),set_config('lock_timeout','1900ms',true)`,
                )
              },
            )
            return familyAdultLicenseCoverage(
              { accountId: account, resource, action: 'read' },
              scope,
              sources,
              current(),
            )
          },
          { isolationLevel: 'repeatable read', accessMode: 'read only' },
        )
      }
      async function hubProjection(
        account: string,
        kind: 'adult_account' | 'owned_learner_profile',
      ) {
        const context = freeToolActorFixture({
          clock: current,
          kind,
          ...(kind === 'adult_account' ? { subjectId: account } : { authorizer: account }),
          familyMemberships: [
            {
              familyId: communityFamily,
              familyVersion: 1,
              membershipVersion: 1,
              startsAt: '2026-12-01T00:00:00.000Z',
              endsAt: null,
            },
          ],
        })
        const service = new HubAccessCheckService({
          actors: { resolve: async () => context },
          reader: createHubAccessReader(db(), current),
        })
        const result = await service.execute({
          purpose: 'hub_access_check_v1',
          actor: context.actor,
          courseRefs: [],
          communityRefs: ['mesma-chave'],
          communityTargets: [community.spaceId, randomUUID()].sort().map((spaceId) => ({
            spaceId,
            readRefs: ['mesma-chave'],
            publishRefs: ['mesma-chave'],
          })),
        })
        if (result.state !== 'resolved') throw Error('Projeção da comunidade não resolvida.')
        expect(result.identity).toEqual(context.identity)
        expect(result.authorizerAccountId).toBe(account)
        expect(result.access.communities).toEqual([])
        expect(
          result.access.profileSpaces
            ?.filter((target) => target.spaceId !== community.spaceId)
            .every((target) => !target.readRefs.length && !target.publishRefs.length),
        ).toBe(true)
        return result.access.profileSpaces?.find((target) => target.spaceId === community.spaceId)
      }
      for (const adult of adults) {
        const result = await coverage(adult, community)
        expect(result.state).toBe('covered')
        if (result.state !== 'covered') throw Error('Comunidade não coberta pela entrega real.')
        expect(result.grants.map((entry) => entry.source.id)).toEqual([
          purchaseSourceId(purchase.orderId, purchase.componentId),
        ])
        expect((await coverage(adult, { ...community, spaceId: randomUUID() })).state).toBe(
          'not_covered',
        )
        for (const kind of ['adult_account', 'owned_learner_profile'] as const)
          expect(await hubProjection(adult, kind)).toEqual({
            spaceId: community.spaceId,
            readRefs: ['mesma-chave'],
            publishRefs: ['mesma-chave'],
          })
        expect(
          await db().select().from(entitlements).where(eq(entitlements.userId, adult)),
        ).toEqual([])
      }
      expect(
        await db()
          .select()
          .from(profileAllocations)
          .where(eq(profileAllocations.beneficiaryId, communityFamily)),
      ).toEqual([])
      await db()
        .update(accessGrantSources)
        .set({ state: 'revoked', version: 2, updatedAt: current() })
        .where(eq(accessGrantSources.id, purchaseSourceId(purchase.orderId, purchase.componentId)))
      expect((await coverage(adults[0]!, community)).state).toBe('revoked')
      for (const kind of ['adult_account', 'owned_learner_profile'] as const)
        expect(await hubProjection(adults[0]!, kind)).toEqual({
          spaceId: community.spaceId,
          readRefs: [],
          publishRefs: [],
        })
    })

    test('a carência mantém acesso e o período renovado prevalece sobre a carência anterior', async () => {
      const service = new FulfillPurchasedComponentsService({
          purchases: new DrizzlePurchaseFulfillmentRepository(db()),
          clock,
        }),
        purchase = command()
      at = Date.parse('2026-12-12T12:00:00.000Z')
      await service.fulfill(purchase)
      at = Date.parse('2027-01-03T12:00:00.000Z')
      expect((await read(accountId)).coverage.state).toBe('covered')
      await service.fulfill({
        ...purchase,
        operationId: randomUUID(),
        generation: 2,
        fundedAt: '2027-01-01T12:05:00.000Z',
        period: { startsAt: '2027-01-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' },
      })
      const result = await read(peerId)
      expect(result.coverage.state).toBe('covered')
      const current = result.sources.find(
        (source) => source.source.id === purchaseSourceId(purchase.orderId, purchase.componentId),
      )
      expect(current?.currentPeriods).toHaveLength(1)
      expect(current?.currentPeriods[0]?.startsAt).toBe('2027-01-01T12:05:00.000Z')
    })
  },
)
