/** SQL real; as primeiras provas não fornecem fatos Auth e devem recusar só a nova base. */
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessAction, GrantSource, ResourceRef } from '@sistemazero/core/access-rights'
import type { ComponentFulfillmentCommand } from '@sistemazero/core/commerce/family-order'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import type { FamilyDependencyFacts } from '@sistemazero/core/family-continuity'
import { createLogger } from '@sistemazero/core/logging'
import { eq, sql } from 'drizzle-orm'
import { AllocateAccessProfileService } from '../../src/application/access-rights/allocate-access-profile.service'
import { CurrentFamilyDependencyService } from '../../src/application/access-rights/current-family-dependency.service'
import { WorkContinuityService } from '../../src/application/access-rights/work-continuity.service'
import { FulfillPurchasedComponentsService } from '../../src/application/commerce/fulfill-purchased-components.service'
import { FreeToolAccessService } from '../../src/application/creations/free-tool-access.service'
import { ProfileCapacityService } from '../../src/application/kids-journey/profile-capacity.service'
import { LearningAdultFamilyAccessService } from '../../src/application/learning/learning-adult-family-access.service'
import { FamilyDependencyAdmission } from '../../src/application/profile-admission/family-dependency-admission'
import { FamilyProfileAllocationsService } from '../../src/application/profile-admission/family-profile-allocations.service'
import { licenseCoverage } from '../../src/domain/access-rights/access-decision'
import type { AccessSelection } from '../../src/domain/access-rights/access-facts'
import {
  FamilyDependencyUnavailableError,
  FamilyDependentIneligibleError,
} from '../../src/domain/access-rights/family-dependency.errors'
import {
  PURCHASE_FULFILLMENT_POLICY,
  purchaseSourceId,
} from '../../src/domain/commerce/purchase-delivery'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import type { FamilyDependencyFactsReader } from '../../src/domain/ports/family-dependency-facts.port'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleAccessRightsOperationsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights-operations.repository'
import { DrizzleWorkOwnership } from '../../src/infrastructure/persistence/drizzle/access-work-ownership.repository'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { qualifyCreationSubjectGeneration } from '../../src/infrastructure/persistence/drizzle/creation-subject-generation'
import { DrizzleFamilyAdultLicenseReader } from '../../src/infrastructure/persistence/drizzle/family-adult-license.repository'
import { DrizzleFamilyDependencyChangesInbox } from '../../src/infrastructure/persistence/drizzle/family-dependency-changes.inbox'
import { DrizzleFamilyDependencyReconciliationRepository } from '../../src/infrastructure/persistence/drizzle/family-dependency-reconciliation.repository'
import { DrizzleFamilyDependencySourceReader } from '../../src/infrastructure/persistence/drizzle/family-dependency-source.reader'
import { DrizzleFamilyProfileAllocationsRepository } from '../../src/infrastructure/persistence/drizzle/family-profile-allocations.repository'
import { DrizzleFamilyProfileSourcesReader } from '../../src/infrastructure/persistence/drizzle/family-profile-sources.reader'
import { DrizzleFreeToolAccessReader } from '../../src/infrastructure/persistence/drizzle/free-tool-access.reader'
import { assertFreeToolReservationOn } from '../../src/infrastructure/persistence/drizzle/free-tool-reservation-policy'
import { withLearningStorageWrite } from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import { assertNativeAdultRecordedCourseRewardOn } from '../../src/infrastructure/persistence/drizzle/native-own-course-reward-license'
import { DrizzleOwnedProfileCourseLicenseReader } from '../../src/infrastructure/persistence/drizzle/owned-profile-course-license.reader'
import { DrizzleProfileCapacityRepository } from '../../src/infrastructure/persistence/drizzle/profile-capacity.repository'
import { readProfileLicenseEvidenceOn } from '../../src/infrastructure/persistence/drizzle/profile-license-evidence'
import { DrizzlePurchaseFulfillmentRepository } from '../../src/infrastructure/persistence/drizzle/purchase-fulfillment.repository'
import {
  accessRightsOperations,
  courses,
  familyDependencyDirtyProfiles,
  profileAllocations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { purchasedComponentFixture } from '../support/purchased-component.fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2026-12-10T12:00:00.000Z')
let now = base
const clock = () => new Date(now)
const cutoff = '2027-12-10T03:00:00.000Z'
describe.skipIf(!accessRightsDatabaseUrl)(
  'fatos obrigatórios na alocação da nova base familiar',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const db = () => database.connection.db
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })
    afterEach(() => {
      now = base
    })

    async function seed(
      kind: GrantSource['kind'] = 'purchase',
      policy = PURCHASE_FULFILLMENT_POLICY,
      actions: AccessAction[] = ['read', 'start'],
      capacity = 1,
      resources: readonly ResourceRef[] = [{ kind: 'digital_catalog', audience: 'family' }],
    ) {
      const rights = new DrizzleAccessRightsRepository(db())
      const source = { kind, id: randomUUID(), version: 1 }
      const beneficiary = { kind: 'family' as const, familyId: randomUUID() }
      await rights.applySource(
        {
          operationId: randomUUID(),
          expectedVersion: 0,
          source,
          state: 'confirmed',
          beneficiary,
          profileCapacity: capacity,
          grants: resources.map((resource) => ({
            id: randomUUID(),
            source,
            beneficiary,
            resource,
            actions,
            startsAt: clock().toISOString(),
            endsAt: null,
            policyVersion: policy,
            status: 'active',
          })),
        },
        clock(),
      )
      return { rights, source, familyId: beneficiary.familyId }
    }

    // Frames Auth sintéticos identificados; todo o preparo, SQL e ledger são reais.
    function admission(
      fixture: {
        rights: DrizzleAccessRightsRepository
        source: GrantSource
        familyId: string
      },
      options: {
        unknown?: boolean
        familyId?: string
        until?: (id: string) => string
        otherSources?: readonly GrantSource[]
        afterFacts?: () => Promise<void>
        ageVersion?: () => number
      } = {},
    ) {
      let calls = 0
      const facts: FamilyDependencyFactsReader = {
        async read(request) {
          calls++
          // O RPC não pode acontecer sob a trava comercial da própria fonte.
          for (const source of [fixture.source, ...(options.otherSources ?? [])]) {
            const rows = await db().execute<{ available: boolean }>(sql`
              select pg_try_advisory_xact_lock(hashtextextended(${`access-source:${source.kind}:${source.id}`},0)) as available`)
            expect(rows[0]?.available).toBe(true)
          }
          await options.afterFacts?.()
          const frame: FamilyDependencyFacts = {
            source: 'auth-family-dependency-facts-v1',
            request,
            checkedAt: request.window.checkedAt,
            validUntil: request.window.validUntil,
            records: request.profileIds.map((profileId) =>
              options.unknown
                ? { state: 'unknown', profileId }
                : {
                    state: 'known',
                    profileId,
                    familyId: options.familyId ?? fixture.familyId,
                    profileAgeVersion: options.ageVersion?.() ?? 7,
                    dependentUntil: options.until?.(profileId) ?? cutoff,
                  },
            ),
          }
          return frame
        },
      }
      const dependency = new FamilyDependencyAdmission({
        clock,
        sources: new DrizzleFamilyDependencySourceReader(db()),
        facts,
      })
      const reader = new CurrentFamilyDependencyService({ facts, clock })
      return {
        dependency,
        reader,
        currentRights: new DrizzleAccessRightsRepository(db(), {
          reader,
          clock,
        }),
        calls: () => calls,
        service: new AllocateAccessProfileService({ rights: fixture.rights, dependency }),
      }
    }

    async function allocation(id: string) {
      const [row] = await db()
        .select()
        .from(profileAllocations)
        .where(eq(profileAllocations.id, id))
      return row
    }

    function familyPurchase(
      component = purchasedComponentFixture({
        grossCents: 29700,
        netCents: 29700,
        delivery: {
          kind: 'resource_access',
          resources: [{ kind: 'digital_catalog', audience: 'family' }],
          actions: ['read', 'start'],
          profileCapacity: 2,
        },
      }),
      patch: Partial<ComponentFulfillmentCommand> = {},
    ): ComponentFulfillmentCommand {
      return {
        operationId: randomUUID(),
        orderId: randomUUID(),
        componentId: component.id,
        generation: 1,
        snapshotSha256: 'd'.repeat(64),
        component,
        parentComponent: null,
        beneficiary: { kind: 'family', familyId: randomUUID() },
        fundedAt: clock().toISOString(),
        period: { startsAt: clock().toISOString(), endsAt: '2027-01-10T12:00:00.000Z' },
        ...patch,
      }
    }

    function purchaseFixture(command: ComponentFulfillmentCommand) {
      if (command.beneficiary.kind !== 'family') throw new Error('Família ausente na fixture.')
      return {
        rights: new DrizzleAccessRightsRepository(db()),
        source: {
          kind: 'purchase' as const,
          id: purchaseSourceId(command.orderId, command.componentId),
          version: command.generation,
        },
        familyId: command.beneficiary.familyId,
      }
    }

    function purchases(dependency?: FamilyDependencyAdmission) {
      return new FulfillPurchasedComponentsService({
        clock,
        purchases: new DrizzlePurchaseFulfillmentRepository(db()),
        dependency,
      })
    }

    test('catálogo completo: seleção tardia e repetição preservam a identidade e aceitam a idade atual', async () => {
      const command = familyPurchase()
      expect(await purchases().fulfill(command)).toMatchObject({ status: 'completed' })
      const fixture = purchaseFixture(command),
        current = admission(fixture),
        service = purchases(current.dependency)
      const selection = {
        operationId: randomUUID(),
        orderId: command.orderId,
        componentId: command.componentId,
        beneficiary: command.beneficiary,
        profileIds: [randomUUID()],
      }
      const before = JSON.stringify(selection)
      const first = await service.selectProfiles(selection)
      const again = await service.selectProfiles(selection)
      expect(again).toEqual(first)
      expect(first.allocated).toBe(1)
      const id = first.allocationIds[0]
      if (!id) throw new Error('Alocação ausente.')
      expect(await allocation(id)).toMatchObject({
        profileId: selection.profileIds[0],
        sourceId: fixture.source.id,
        endsAt: null,
        familyDependentUntil: new Date(cutoff),
        familyDependencyAgeVersion: 7,
      })
      expect(JSON.stringify(selection)).toBe(before)
      expect(current.calls()).toBe(2)
      const changed = admission(fixture, {
        until: () => '2027-11-10T03:00:00.000Z',
        ageVersion: () => 8,
      })
      const refreshed = await purchases(changed.dependency).selectProfiles({
        ...selection,
        operationId: randomUUID(),
      })
      expect(refreshed.allocationIds).toEqual(first.allocationIds)
      expect(await allocation(id)).toMatchObject({
        familyDependentUntil: new Date('2027-11-10T03:00:00.000Z'),
        familyDependencyAgeVersion: 8,
        version: 2,
      })
    })

    test.each([
      'purchase_component',
      'existing_family_license',
    ] as const)('catálogo completo: extra %s confirma fatos antes das duas travas comerciais', async (parentKind) => {
      const base = familyPurchase(),
        baseFixture = purchaseFixture(base),
        profileId = randomUUID()
      const endsAt = base.period.endsAt
      if (!endsAt) throw new Error('Base mensal sem fim na fixture.')
      if (parentKind === 'existing_family_license')
        expect(await purchases().fulfill(base)).toMatchObject({ status: 'completed' })
      const extra = purchasedComponentFixture({
        description: 'Dependente extra mensal',
        grossCents: 4990,
        netCents: 4990,
        delivery: {
          kind: 'family_profile_extension',
          parent:
            parentKind === 'purchase_component'
              ? { kind: parentKind, componentId: base.componentId }
              : { kind: parentKind, licenseId: baseFixture.source.id, expectedLicenseVersion: 1 },
          additionalProfiles: 1,
          allocation: { kind: 'selected_profiles', profileIds: [profileId] },
        },
        ...(parentKind === 'existing_family_license'
          ? {
              duration: {
                kind: 'co_termed' as const,
                parentComponentId: baseFixture.source.id,
                parentContractVersion: 1,
                endsAt,
              },
              billingAgreementRef: null,
              autoRenew: false,
            }
          : {}),
      })
      const command = familyPurchase(extra, {
        orderId: parentKind === 'purchase_component' ? base.orderId : randomUUID(),
        beneficiary: base.beneficiary,
        parentComponent: parentKind === 'purchase_component' ? base.component : null,
      })
      const fixture = purchaseFixture(command),
        current = admission(fixture, { otherSources: [baseFixture.source] }),
        service = purchases(current.dependency)
      const before = JSON.stringify(command)
      const result = await service.fulfill(command)
      expect(result.status).toBe('completed')
      if (result.status !== 'completed') throw new Error('Entrega não concluída.')
      expect(result.allocationIds).toHaveLength(1)
      const id = result.allocationIds[0]
      if (!id) throw new Error('Alocação extra ausente.')
      expect(await allocation(id)).toMatchObject({
        sourceId: fixture.source.id,
        profileId,
        familyDependentUntil: new Date(cutoff),
        familyDependencyAgeVersion: 7,
        endsAt: null,
      })
      expect(current.calls()).toBe(1)
      expect(JSON.stringify(command)).toBe(before)
      expect(await service.fulfill(command)).toEqual(result)
      expect((await allocation(id))?.version).toBe(1)
    })

    test.each([
      'allocation',
      'purchase_selection',
    ] as const)('o prazo SQL de %s reverte a transação e permite uma nova tentativa', async (writer) => {
      const command = familyPurchase()
      if (writer === 'purchase_selection') await purchases().fulfill(command)
      const fixture = writer === 'allocation' ? await seed() : purchaseFixture(command)
      const held = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      let blocker: Promise<unknown> | undefined
      const current = admission(fixture, {
        async afterFacts() {
          blocker = db().transaction(async (tx) => {
            await tx.execute(
              sql`select pg_advisory_xact_lock(hashtextextended(${`access-source:${fixture.source.kind}:${fixture.source.id}`},0))`,
            )
            held.resolve()
            await release.promise
          })
          await held.promise
        },
      })
      const operationId = randomUUID(),
        allocationId = randomUUID(),
        profileId = randomUUID()
      const invoke = (dependency: FamilyDependencyAdmission) =>
        writer === 'allocation'
          ? new AllocateAccessProfileService({ rights: fixture.rights, dependency }).allocate({
              operationId,
              allocationId,
              profileId,
              source: fixture.source,
            })
          : purchases(dependency).selectProfiles({
              operationId,
              orderId: command.orderId,
              componentId: command.componentId,
              beneficiary: command.beneficiary,
              profileIds: [profileId],
            })
      let error: unknown
      const started = performance.now()
      try {
        error = await invoke(current.dependency).then(
          () => null,
          (cause: unknown) => cause,
        )
      } finally {
        release.resolve()
        await blocker
      }
      expect(error).toBeInstanceOf(FamilyDependencyUnavailableError)
      expect(performance.now() - started).toBeLessThan(5000)
      expect(
        await db()
          .select()
          .from(accessRightsOperations)
          .where(eq(accessRightsOperations.id, operationId)),
      ).toEqual([])
      expect(
        await db()
          .select()
          .from(profileAllocations)
          .where(eq(profileAllocations.profileId, profileId)),
      ).toEqual([])
      const retry = admission(fixture)
      expect(await invoke(retry.dependency)).toBeDefined()
    }, 10000)

    test('o corte aos 25 encerra a licença e ancora a continuidade 30/90 antes do worker', async () => {
      const DAY = 86_400_000,
        fixture = await seed('purchase', PURCHASE_FULFILLMENT_POLICY, [
          'read',
          'start',
          'edit',
          'export',
        ]),
        cut = base + 10000,
        current = admission(fixture, { until: () => new Date(cut).toISOString() }),
        profileId = randomUUID(),
        allocationId = randomUUID()
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId,
        source: fixture.source,
        profileId,
      })
      const work = { kind: 'activity_attempt' as const, attemptId: randomUUID() },
        licensedResource = { kind: 'course' as const, courseId: randomUUID() },
        operations = new DrizzleAccessRightsOperationsRepository(db(), clock, current.reader),
        continuity = new WorkContinuityService({
          clock,
          rights: current.currentRights,
          operations,
          ownership: new DrizzleWorkOwnership(db()),
          logger: createLogger({ level: 'error' }),
        })
      await continuity.recordStart({ profileId, work, licensedResource })
      now = cut + 10 * DAY
      const selection = { profileId, resource: licensedResource, action: 'start' as const }
      expect(
        licenseCoverage(selection, await current.currentRights.evidence(selection), clock()).state,
      ).not.toBe('covered')
      const segments = await DrizzleAccessRightsOperationsRepository.workCoverageSegments(
        db(),
        { now: clock(), profileId, work, limit: 10 },
        undefined,
        await current.reader.prepare([profileId]),
      )
      expect(segments).toHaveLength(1)
      expect(segments[0]?.segmentEndMs).toBe(cut)
      expect((await allocation(allocationId))?.state).toBe('active')
      expect(await continuity.runCycle()).toBeGreaterThanOrEqual(1)
      for (const [instant, action, covered] of [
        [cut + 30 * DAY - 1, 'edit', true],
        [cut + 30 * DAY, 'edit', false],
        [cut + 90 * DAY - 1, 'export', true],
        [cut + 90 * DAY, 'export', false],
        [cut + 10 * DAY, 'start', false],
      ] as const) {
        now = instant
        const query = { profileId, resource: work, action }
        expect(
          licenseCoverage(query, await current.currentRights.evidence(query), new Date(instant))
            .state === 'covered',
        ).toBe(covered)
      }
      expect(await continuity.runCycle()).toBe(0)
    })

    for (const correction of ['antecipa', 'adia'] as const) {
      test(`continuidade usa o corte Auth que ${correction} a saída antes da reconciliação`, async () => {
        const DAY = 86_400_000,
          fixture = await seed('purchase', PURCHASE_FULFILLMENT_POLICY, [
            'read',
            'start',
            'edit',
            'export',
          ]),
          originalCut = base + 40 * DAY,
          correctedCut = base + (correction === 'antecipa' ? 10 : 80) * DAY
        let currentCut = originalCut
        const current = admission(fixture, { until: () => new Date(currentCut).toISOString() }),
          profileId = randomUUID(),
          allocationId = randomUUID()
        await current.service.allocate({
          operationId: randomUUID(),
          allocationId,
          source: fixture.source,
          profileId,
        })
        const work = { kind: 'activity_attempt' as const, attemptId: randomUUID() },
          licensedResource = { kind: 'course' as const, courseId: randomUUID() },
          operations = new DrizzleAccessRightsOperationsRepository(db(), clock, current.reader),
          continuity = new WorkContinuityService({
            clock,
            rights: current.currentRights,
            operations,
            ownership: new DrizzleWorkOwnership(db()),
            logger: createLogger({ level: 'error' }),
          })
        await continuity.recordStart({ profileId, work, licensedResource })
        currentCut = correctedCut
        now = base + 50 * DAY
        const segments = await DrizzleAccessRightsOperationsRepository.workCoverageSegments(
          db(),
          { profileId, work, limit: 10 },
          undefined,
          await current.reader.prepare([profileId]),
        )
        expect(segments).toHaveLength(1)
        expect(segments[0]?.segmentEndMs).toBe(correctedCut)
        expect((await allocation(allocationId))?.familyDependentUntil?.getTime()).toBe(originalCut)
        expect((await allocation(allocationId))?.state).toBe('active')
        if (correction === 'adia') {
          await continuity.runCycle()
          const state = await operations.profileState(profileId)
          expect(state.works.flatMap((entry) => entry.continuity)).toEqual([])
        }
      })
    }

    for (const correctionDays of [-5, 60]) {
      test(`recibo emitido não fixa o corte antigo após correção de ${correctionDays} dias`, async () => {
        const DAY = 86_400_000
        const fixture = await seed('purchase', PURCHASE_FULFILLMENT_POLICY, [
          'read',
          'start',
          'edit',
          'export',
        ])
        const originalCut = base + 10 * DAY
        let cut = originalCut,
          ageVersion = 7
        const current = admission(fixture, {
          until: () => new Date(cut).toISOString(),
          ageVersion: () => ageVersion,
        })
        const profileId = randomUUID(),
          allocationId = randomUUID()
        await current.service.allocate({
          operationId: randomUUID(),
          allocationId,
          source: fixture.source,
          profileId,
        })
        const work = { kind: 'activity_attempt' as const, attemptId: randomUUID() }
        const operations = new DrizzleAccessRightsOperationsRepository(db(), clock, current.reader)
        const continuity = new WorkContinuityService({
          clock,
          rights: current.currentRights,
          operations,
          ownership: new DrizzleWorkOwnership(db()),
          logger: createLogger({ level: 'error' }),
        })
        await continuity.recordStart({
          profileId,
          work,
          licensedResource: { kind: 'course', courseId: randomUUID() },
        })
        now = originalCut + DAY
        await continuity.runCycle()
        const original = (await operations.profileState(profileId)).works.flatMap(
          (entry) => entry.continuity,
        )
        expect(original).toHaveLength(1)
        const originalReceipt = original[0]
        if (!originalReceipt) throw new Error('Recibo original ausente.')
        cut = originalCut + correctionDays * DAY
        ageVersion++
        const query = { profileId, resource: work, action: 'export' as const }
        expect(
          licenseCoverage(query, await current.currentRights.evidence(query), clock()).state,
        ).not.toBe('covered')
        now = Math.max(now, cut + DAY)
        await new DrizzleFamilyDependencyReconciliationRepository(db()).reconcile(
          fixture.source,
          await current.dependency.prepareExisting(fixture.source, [profileId]),
        )
        await continuity.runCycle()
        const receipts = (await operations.profileState(profileId)).works.flatMap(
          (entry) => entry.continuity,
        )
        expect(receipts).toHaveLength(2)
        expect(receipts).toContainEqual(originalReceipt)
        expect(receipts.map((receipt) => receipt.coveredUntil)).toContain(
          new Date(cut).toISOString(),
        )
        for (const [instant, expected] of [
          [cut + 90 * DAY - 1, true],
          [cut + 90 * DAY, false],
        ] as const) {
          now = instant
          expect(
            licenseCoverage(query, await current.currentRights.evidence(query), new Date(instant))
              .state === 'covered',
          ).toBe(expected)
        }
      })
    }

    test('leitura não libera a nova base por alocação legada sem metadados nem fatos Auth atuais', async () => {
      const fixture = await seed(),
        current = admission(fixture),
        profileId = randomUUID(),
        allocationId = randomUUID()
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId,
        source: fixture.source,
        profileId,
      })
      // Estado possível no rollout: a vaga anterior não traz o marco e a versão de idade.
      await db()
        .update(profileAllocations)
        .set({ familyDependentUntil: null, familyDependencyAgeVersion: null })
        .where(eq(profileAllocations.id, allocationId))
      const selection = {
        profileId,
        resource: { kind: 'course', courseId: randomUUID() },
        action: 'start',
      } satisfies Parameters<typeof licenseCoverage>[0]
      const coverage = licenseCoverage(selection, await fixture.rights.evidence(selection), clock())
      expect(coverage.state).toBe('unavailable')
      expect((await allocation(allocationId))?.state).toBe('active')
    })

    test('sem prova Auth a nova vaga não é criada e não deixa recibo parcial', async () => {
      const { rights, source } = await seed()
      const command = {
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source,
        profileId: randomUUID(),
      }
      await expect(rights.allocate(command, clock())).rejects.toBeInstanceOf(
        FamilyDependencyUnavailableError,
      )
      expect(
        await db()
          .select()
          .from(profileAllocations)
          .where(eq(profileAllocations.id, command.allocationId)),
      ).toEqual([])
      expect(
        await db()
          .select()
          .from(accessRightsOperations)
          .where(eq(accessRightsOperations.id, command.operationId)),
      ).toEqual([])
    })

    test('leitura consulta fatos atuais para legadoNULL e ignora corte salvo após correção de idade', async () => {
      const fixture = await seed(),
        profileId = randomUUID(),
        allocationId = randomUUID()
      let currentEnd = cutoff,
        ageVersion = 7
      const current = admission(fixture, { until: () => currentEnd, ageVersion: () => ageVersion })
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId,
        source: fixture.source,
        profileId,
      })
      await db()
        .update(profileAllocations)
        .set({ familyDependentUntil: null, familyDependencyAgeVersion: null })
        .where(eq(profileAllocations.id, allocationId))
      const selection = {
        profileId,
        resource: { kind: 'course', courseId: randomUUID() },
        action: 'start',
      } satisfies Parameters<typeof licenseCoverage>[0]
      const initial = await current.currentRights.evidence(selection)
      expect(licenseCoverage(selection, initial, clock()).state).toBe('covered')
      expect(initial[0]?.familyDependency).toMatchObject({
        state: 'known',
        profileAgeVersion: 7,
        dependentUntil: cutoff,
      })
      await db()
        .update(profileAllocations)
        .set({ familyDependentUntil: new Date(cutoff), familyDependencyAgeVersion: 7 })
        .where(eq(profileAllocations.id, allocationId))
      currentEnd = new Date(base - 1).toISOString()
      ageVersion = 8
      const corrected = await current.currentRights.evidence(selection)
      expect(licenseCoverage(selection, corrected, clock()).state).toBe('expired')
      expect(corrected[0]?.familyDependency).toMatchObject({
        state: 'known',
        profileAgeVersion: 8,
        dependentUntil: currentEnd,
      })
      expect(await allocation(allocationId)).toMatchObject({
        state: 'active',
        familyDependentUntil: new Date(cutoff),
        familyDependencyAgeVersion: 7,
      })
      expect(current.calls()).toBe(3)
    })

    test('falha da fonte financeira não bloqueia licença independente nem exige outro RPC', async () => {
      const fixture = await seed(),
        profileId = randomUUID()
      let outage = false
      const current = admission(fixture, {
        afterFacts: async () => {
          if (outage) throw new FamilyDependencyUnavailableError()
        },
      })
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source: fixture.source,
        profileId,
      })
      const selection = {
        profileId,
        resource: { kind: 'course', courseId: randomUUID() },
        action: 'start',
      } satisfies Parameters<typeof licenseCoverage>[0]
      outage = true
      expect(
        licenseCoverage(selection, await current.currentRights.evidence(selection), clock()).state,
      ).toBe('unavailable')
      const source = { kind: 'manual', id: randomUUID(), version: 1 } satisfies GrantSource
      const beneficiary = { kind: 'profile', profileId } satisfies Parameters<
        DrizzleAccessRightsRepository['applySource']
      >[0]['beneficiary']
      const grantId = randomUUID()
      await fixture.rights.applySource(
        {
          operationId: randomUUID(),
          expectedVersion: 0,
          source,
          beneficiary,
          profileCapacity: null,
          state: 'confirmed',
          grants: [
            {
              id: grantId,
              source,
              beneficiary,
              resource: selection.resource,
              actions: ['start'],
              startsAt: clock().toISOString(),
              endsAt: null,
              policyVersion: 'independent-manual-fixture-v1',
              status: 'active',
            },
          ],
        },
        clock(),
      )
      const before = current.calls(),
        rows = await current.currentRights.evidence(selection)
      expect(licenseCoverage(selection, rows, clock())).toMatchObject({
        state: 'covered',
        sourceGrantIds: [grantId],
      })
      expect(current.calls()).toBe(before)
    })

    test('concessão manual e compra histórica conservam a alocação sem prova de dependência', async () => {
      for (const fixture of [await seed('manual'), await seed('purchase', 'family-v1')]) {
        const allocationId = randomUUID()
        const current = admission(fixture)
        await current.service.allocate({
          operationId: randomUUID(),
          allocationId,
          source: fixture.source,
          profileId: randomUUID(),
        })
        const [row] = await db()
          .select()
          .from(profileAllocations)
          .where(eq(profileAllocations.id, allocationId))
        expect(row?.state).toBe('active')
        expect(row?.familyDependentUntil).toBeNull()
        expect(row?.familyDependencyAgeVersion).toBeNull()
        expect(current.calls()).toBe(0)
      }
    })

    test('a aplicação guarda o corte e a versão sem encerrar a linha ativa nem alterar o comando', async () => {
      const fixture = await seed(),
        current = admission(fixture)
      const command = {
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source: fixture.source,
        profileId: randomUUID(),
      }
      const before = JSON.stringify(command)
      await current.service.allocate(command)
      expect(await allocation(command.allocationId)).toMatchObject({
        state: 'active',
        endsAt: null,
        familyDependentUntil: new Date(cutoff),
        familyDependencyAgeVersion: 7,
      })
      expect(JSON.stringify(command)).toBe(before)
      expect(current.calls()).toBe(1)
    })

    test('fato atrasado não rebaixa a versão de nascimento já conhecida nem prorroga uma licença vencida', async () => {
      const fixture = await seed(),
        profileId = randomUUID(),
        allocationId = randomUUID()
      const DAY = 86_400_000
      let age = 9,
        cut = base + DAY
      const current = admission(fixture, {
        ageVersion: () => age,
        until: () => new Date(cut).toISOString(),
      })
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId,
        source: fixture.source,
        profileId,
      })
      const before = await allocation(allocationId)
      now += DAY + 1
      // Explicit lagging Auth-frame simulation; the stored version9 has already reached its cutoff.
      age = 8
      cut = now + DAY
      await new DrizzleFamilyDependencyReconciliationRepository(db()).reconcile(
        fixture.source,
        await current.dependency.prepareExisting(fixture.source, [profileId]),
      )
      expect(await allocation(allocationId)).toEqual(before)
      const selection: AccessSelection = {
        profileId,
        resource: { kind: 'course', courseId: randomUUID() },
        action: 'start',
      }
      expect(
        licenseCoverage(selection, await current.currentRights.evidence(selection), clock()).state,
      ).toBe('unavailable')
    })

    test('a dica de uma versão nova permanece pendente até um fato conhecido alcançar essa versão', async () => {
      const fixture = await seed(),
        profileId = randomUUID(),
        allocationId = randomUUID()
      let age = 7
      const current = admission(fixture, { ageVersion: () => age })
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId,
        source: fixture.source,
        profileId,
      })
      now += 10
      const window = () =>
        createAuthorityWindow({ clock, unavailable: () => new FamilyDependencyUnavailableError() })
      const inbox = new DrizzleFamilyDependencyChangesInbox(db())
      await inbox.record(
        [
          {
            profileId,
            profileAgeVersion: 8,
            claimId: randomUUID(),
            leaseUntil: new Date(now + 300000).toISOString(),
          },
        ],
        window(),
      )
      const worker = new DrizzleFamilyDependencyReconciliationRepository(db())
      await worker.reconcile(
        fixture.source,
        await current.dependency.prepareExisting(fixture.source, [profileId]),
      )
      expect((await allocation(allocationId))?.familyDependencyProcessedHintVersion).toBe(0)
      expect(await inbox.settle(window(), 100)).toBe(0)
      const selection: AccessSelection = {
        profileId,
        resource: { kind: 'course', courseId: randomUUID() },
        action: 'start',
      }
      expect(
        licenseCoverage(selection, await current.currentRights.evidence(selection), clock()).state,
      ).toBe('unavailable')
      age = 8
      await worker.reconcile(
        fixture.source,
        await current.dependency.prepareExisting(fixture.source, [profileId]),
      )
      expect(await inbox.settle(window(), 100)).toBe(1)
      expect(
        licenseCoverage(selection, await current.currentRights.evidence(selection), clock()).state,
      ).toBe('covered')
    })

    test('nova alocação não aceita versão anterior à do histórico encerrado do mesmo perfil', async () => {
      const fixture = await seed(),
        profileId = randomUUID(),
        allocationId = randomUUID()
      let age = 9
      const current = admission(fixture, { ageVersion: () => age })
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId,
        source: fixture.source,
        profileId,
      })
      await fixture.rights.release(
        { operationId: randomUUID(), allocationId, expectedVersion: 1 },
        clock(),
      )
      const ended = await allocation(allocationId)
      expect(ended?.state).toBe('ended')
      age = 8
      await expect(
        current.service.allocate({
          operationId: randomUUID(),
          allocationId: randomUUID(),
          source: fixture.source,
          profileId,
        }),
      ).rejects.toBeInstanceOf(FamilyDependencyUnavailableError)
      expect(await allocation(allocationId)).toEqual(ended)
      expect(
        await db()
          .select()
          .from(profileAllocations)
          .where(eq(profileAllocations.profileId, profileId)),
      ).toHaveLength(1)
    })

    test('primeira alocação também respeita a revisão já recebida do perfil antes do fato', async () => {
      const fixture = await seed(),
        profileId = randomUUID()
      let age = 7
      const current = admission(fixture, { ageVersion: () => age })
      const inbox = new DrizzleFamilyDependencyChangesInbox(db())
      const window = () =>
        createAuthorityWindow({ clock, unavailable: () => new FamilyDependencyUnavailableError() })
      await inbox.record(
        [
          {
            profileId,
            profileAgeVersion: 8,
            claimId: randomUUID(),
            leaseUntil: new Date(now + 300000).toISOString(),
          },
        ],
        window(),
      )
      await expect(
        current.service.allocate({
          operationId: randomUUID(),
          allocationId: randomUUID(),
          source: fixture.source,
          profileId,
        }),
      ).rejects.toBeInstanceOf(FamilyDependencyUnavailableError)
      expect(
        await db()
          .select()
          .from(profileAllocations)
          .where(eq(profileAllocations.profileId, profileId)),
      ).toEqual([])
      age = 8
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source: fixture.source,
        profileId,
      })
      expect(await inbox.settle(window(), 100)).toBe(1)
    })

    test('a revisão maior de um perfil não bloqueia o encerramento factual de outro perfil da mesma fonte', async () => {
      const fixture = await seed('purchase', PURCHASE_FULFILLMENT_POLICY, ['read', 'start'], 2)
      const high = randomUUID(),
        other = randomUUID()
      const cut = base + 86400000
      let age = 9
      const current = admission(fixture, {
        ageVersion: () => age,
        until: (id) => (id === high ? cutoff : new Date(cut).toISOString()),
      })
      const firstId = randomUUID(),
        secondId = randomUUID()
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId: firstId,
        source: fixture.source,
        profileId: high,
      })
      age = 7
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId: secondId,
        source: fixture.source,
        profileId: other,
      })
      now = cut + 1
      expect(
        await new DrizzleFamilyDependencyReconciliationRepository(db()).reconcile(
          fixture.source,
          await current.dependency.prepareExisting(fixture.source),
        ),
      ).toBe(1)
      expect((await allocation(firstId))?.state).toBe('active')
      expect(await allocation(secondId)).toMatchObject({
        state: 'ended',
        familyDependencyAgeVersion: 7,
      })
    })

    test('fato desconhecido ou de outra família reverte a vaga e seu recibo', async () => {
      for (const options of [{ unknown: true }, { familyId: randomUUID() }]) {
        const fixture = await seed(),
          current = admission(fixture, options)
        const command = {
          operationId: randomUUID(),
          allocationId: randomUUID(),
          source: fixture.source,
          profileId: randomUUID(),
        }
        await expect(current.service.allocate(command)).rejects.toBeInstanceOf(
          FamilyDependentIneligibleError,
        )
        expect(await allocation(command.allocationId)).toBeUndefined()
        expect(
          await db()
            .select()
            .from(accessRightsOperations)
            .where(eq(accessRightsOperations.id, command.operationId)),
        ).toEqual([])
      }
    })

    test('o titular autônomo conserva sua alocação financiada até o corte de 25, sem virar adulto responsável da família', async () => {
      const fixture = await seed('purchase', PURCHASE_FULFILLMENT_POLICY, ['read', 'start'], 1, [
          { kind: 'digital_catalog', audience: 'family' },
          { kind: 'free_tool', tool: 'pinta' },
        ]),
        current = admission(fixture),
        profileId = randomUUID(),
        creator = randomUUID(),
        owner = randomUUID(),
        sessionId = randomUUID(),
        allocationId = randomUUID()
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId,
        source: fixture.source,
        profileId,
      })
      const capture = () =>
          freeToolActorFixture({
            clock,
            kind: 'owned_learner_profile',
            subjectId: profileId,
            creator,
            authorizer: owner,
            sessionId,
            familyId: fixture.familyId,
            familyMemberships: [],
            dependency: { profileAgeVersion: 8, dependentUntil: cutoff },
          }),
        source = capture(),
        creation = LearningCreationContext.capture(source, clock)
      await withLearningStorageWrite(db(), creation.storage, clock, (tx, _identity, _at, budget) =>
        qualifyCreationSubjectGeneration(tx, creation, true, budget),
      )
      const access = (operation: 'inspect' | 'reserve' = 'inspect') => {
        const source = capture(),
          reader = new DrizzleFreeToolAccessReader(db(), clock),
          service = new FreeToolAccessService({
            actors: { resolve: async () => source },
            reader,
            subjects: reader,
            clock,
            shadow: { observeTools: () => {} },
          })
        return {
          service,
          request: {
            purpose: 'free_tool_access_v1' as const,
            actor: source.actor,
            selection: {
              resource: { kind: 'free_tool' as const, tool: 'pinta' as const },
              catalogAudience: 'adult' as const,
              operation,
            },
          },
        }
      }
      const currentAccess = access('reserve'),
        authorized = await currentAccess.service.authorize(currentAccess.request),
        accepted = authorized.creationContext('reserve')
      expect(authorized.view.canReserve).toBe(true)
      await withLearningStorageWrite(db(), accepted.storage, clock, (tx, _identity, _at, budget) =>
        assertFreeToolReservationOn(tx, accepted, currentAccess.request.selection, budget),
      )
      const courseId = randomUUID()
      await db().insert(courses).values({
        id: courseId,
        slug: courseId,
        title: 'Curso financiado do titular autônomo',
        status: 'published',
        audience: 'adult',
        createdAt: clock(),
        updatedAt: clock(),
      })
      const course = await new DrizzleCourseRepository(db()).findCourseById(courseId)
      if (!course) throw new Error('Curso declarado ausente.')
      let financialReads = 0
      const native = new LearningAdultFamilyAccessService({
          regular: {
            read: async (request) => {
              financialReads++
              return {
                state: 'resolved',
                request,
                accountId: owner,
                role: 'customer',
                userVersion: 1,
                familyMembership: {
                  source: 'auth-family-adult-membership-v1',
                  accountId: owner,
                  memberships: [],
                },
                checkedAt: clock().toISOString(),
                validUntil: new Date(now + 2000).toISOString(),
              }
            },
          },
          licenses: new DrizzleFamilyAdultLicenseReader(db()),
          profiles: new DrizzleOwnedProfileCourseLicenseReader(db(), clock),
        }),
        courseAccess = async () => {
          const current = LearningCreationContext.capture(capture(), clock).captureAccountSession()
          return native.readCourse(
            { userId: profileId, accountId: owner, regularSessionId: sessionId, privileged: false },
            current.context,
            course,
            current,
          )
        }
      expect((await courseAccess())?.period.endsAt).toBe(cutoff)
      expect(financialReads).toBe(0)
      const currentCatalog = LearningCreationContext.capture(
        capture(),
        clock,
      ).captureAccountSession()
      const catalog = await native.catalog(
        { userId: profileId, accountId: owner, regularSessionId: sessionId, privileged: false },
        currentCatalog.context,
        currentCatalog,
        currentCatalog,
      )
      expect(catalog?.project([course]).courses.has(courseId)).toBe(true)
      const reward = () => {
        const current = LearningCreationContext.capture(capture(), clock)
        return withLearningStorageWrite(
          db(),
          current.storage,
          clock,
          (tx, _identity, _at, budget) =>
            assertNativeAdultRecordedCourseRewardOn(tx, current, course, budget),
        )
      }
      await reward()
      now = Date.parse(cutoff)
      const expiredAccess = access()
      expect((await expiredAccess.service.inspect(expiredAccess.request)).view.canReserve).toBe(
        false,
      )
      expect((await allocation(allocationId))?.state).toBe('active')
      expect(await courseAccess()).toBeNull()
      await expect(reward()).rejects.toBeInstanceOf(AccessDeniedError)
    })

    test('a licença nativa sob lock usa o fato Study atual mesmo com metadados legados nulos', async () => {
      const fixture = await seed(),
        current = admission(fixture),
        profileId = randomUUID(),
        allocationId = randomUUID()
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId,
        source: fixture.source,
        profileId,
      })
      await db()
        .update(profileAllocations)
        .set({ familyDependentUntil: null, familyDependencyAgeVersion: null })
        .where(eq(profileAllocations.id, allocationId))
      const selection = {
        profileId,
        resource: {
          kind: 'activity_library' as const,
          libraryId: randomUUID(),
          catalogAudience: 'family' as const,
        },
        action: 'start' as const,
      }
      // Synthetic source frames, actual Core capture, SQL source/allocation and source locks.
      const capture = (dependentUntil?: string) =>
        LearningCreationContext.capture(
          freeToolActorFixture({
            clock,
            subjectId: profileId,
            familyId: fixture.familyId,
            allocationRequired: true,
            ...(dependentUntil ? { dependency: { profileAgeVersion: 8, dependentUntil } } : {}),
          }),
          clock,
        )
      const read = (context: LearningCreationContext) =>
        db().transaction((tx) =>
          readProfileLicenseEvidenceOn(
            tx,
            selection,
            () => context.assertCurrent(),
            async () => {},
            true,
            context.familyDependency,
          ),
        )
      const covered = await read(capture(cutoff))
      expect(covered.state).toBe('covered')
      if (covered.state !== 'covered') throw new Error('Expected native coverage')
      expect(covered.grants[0]?.familyDependency).toMatchObject({
        state: 'known',
        profileAgeVersion: 8,
        dependentUntil: cutoff,
      })
      expect((await read(capture())).state).toBe('unavailable')
      expect((await read(capture(new Date(base - 1).toISOString()))).state).toBe('expired')
    })

    test('só o fato atual encerra a linha vencida e libera capacidade antes do worker', async () => {
      const fixture = await seed(),
        first = randomUUID(),
        second = randomUUID()
      const due = new Date(base + 10000).toISOString()
      const current = admission(fixture, { until: (id) => (id === first ? due : cutoff) })
      const command = (profileId: string) => ({
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source: fixture.source,
        profileId,
      })
      const a = command(first)
      await current.service.allocate(a)
      now = base + 10000
      const sources = await new DrizzleFamilyProfileSourcesReader(db()).list(
        fixture.familyId,
        clock(),
        () => {},
        { cursor: null, limit: 20 },
      )
      expect(sources.sources.find((row) => row.source.id === fixture.source.id)?.allocated).toBe(1)
      const b = command(second)
      await current.service.allocate(b)
      expect(await allocation(a.allocationId)).toMatchObject({
        state: 'ended',
        endsAt: clock(),
        familyDependentUntil: new Date(due),
      })
      expect((await allocation(b.allocationId))?.state).toBe('active')
      await expect(current.service.allocate(command(first))).rejects.toBeInstanceOf(
        FamilyDependentIneligibleError,
      )
    })

    test('DOB corrigido para elegível não libera a vaga só porque o corte salvo venceu', async () => {
      const fixture = await seed(),
        first = randomUUID(),
        second = randomUUID(),
        allocationId = randomUUID()
      let until = new Date(base + 1000).toISOString()
      const current = admission(fixture, { until: (id) => (id === first ? until : cutoff) })
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId,
        source: fixture.source,
        profileId: first,
      })
      now = base + 2000
      until = cutoff
      await expect(
        current.service.allocate({
          operationId: randomUUID(),
          allocationId: randomUUID(),
          source: fixture.source,
          profileId: second,
        }),
      ).rejects.toThrow('Todas as vagas')
      expect((await allocation(allocationId))?.state).toBe('active')
      const worker = new DrizzleFamilyDependencyReconciliationRepository(db())
      expect(
        await worker.reconcile(
          fixture.source,
          await current.dependency.prepareExisting(fixture.source),
        ),
      ).toBe(0)
      expect(await allocation(allocationId)).toMatchObject({
        state: 'active',
        version: 2,
        familyDependentUntil: new Date(cutoff),
        familyDependencyProbedAt: clock(),
      })
    })

    test('corte corrigido anterior à alocação fecha só aquela linha e não reabre após nova correção', async () => {
      const fixture = await seed(),
        first = randomUUID(),
        allocationId = randomUUID()
      let until = cutoff
      const current = admission(fixture, { until: () => until })
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId,
        source: fixture.source,
        profileId: first,
      })
      now = base + 2000
      until = new Date(base - 1).toISOString()
      const worker = new DrizzleFamilyDependencyReconciliationRepository(db())
      expect(
        await worker.reconcile(
          fixture.source,
          await current.dependency.prepareExisting(fixture.source),
        ),
      ).toBe(1)
      const terminal = await allocation(allocationId)
      expect(terminal).toMatchObject({
        state: 'ended',
        version: 2,
        startsAt: new Date(base),
        endsAt: clock(),
        familyDependentUntil: new Date(until),
      })
      until = cutoff
      expect(
        await worker.reconcile(
          fixture.source,
          await current.dependency.prepareExisting(fixture.source),
        ),
      ).toBe(0)
      expect(await allocation(allocationId)).toEqual(terminal)
    })

    test('CAS recusa candidato alterado depois da captura sem encerrar nem avançar o probe', async () => {
      const fixture = await seed(),
        profileId = randomUUID(),
        allocationId = randomUUID()
      let until = cutoff
      const current = admission(fixture, { until: () => until })
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId,
        source: fixture.source,
        profileId,
      })
      now = base + 2000
      until = new Date(base - 1).toISOString()
      const dependency = await current.dependency.prepareExisting(fixture.source)
      await db()
        .update(profileAllocations)
        .set({ version: 2 })
        .where(eq(profileAllocations.id, allocationId))
      const before = await allocation(allocationId)
      expect(
        await new DrizzleFamilyDependencyReconciliationRepository(db()).reconcile(
          fixture.source,
          dependency,
        ),
      ).toBe(0)
      expect(await allocation(allocationId)).toEqual(before)
    })

    test('probe durável limita o lote e permite avançar por fatos desconhecidos sem liberar capacidade', async () => {
      const fixture = await seed('purchase', PURCHASE_FULFILLMENT_POLICY, ['read', 'start'], 30)
      const rows = Array.from({ length: 30 }, () => ({
        id: randomUUID(),
        sourceKind: fixture.source.kind,
        sourceId: fixture.source.id,
        beneficiaryKind: 'family',
        beneficiaryId: fixture.familyId,
        profileId: randomUUID(),
        version: 1,
        state: 'active',
        startsAt: clock(),
      }))
      await db().insert(profileAllocations).values(rows)
      const current = admission(fixture, { unknown: true })
      const dependency = await current.dependency.prepareExisting(fixture.source)
      expect(dependency.reconciliationCandidates).toHaveLength(20)
      const ids = new Set(
        dependency.reconciliationCandidates.map((candidate) => candidate.allocationId),
      )
      const worker = new DrizzleFamilyDependencyReconciliationRepository(db())
      expect(await worker.reconcile(fixture.source, dependency)).toBe(0)
      const after = await db()
        .select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, fixture.source.id))
      expect(after.filter((row) => row.familyDependencyProbedAt.getTime() === now)).toHaveLength(20)
      expect(
        after.every(
          (row) => row.state === 'active' && row.version === 1 && row.familyDependentUntil === null,
        ),
      ).toBe(true)
      const next = await current.dependency.prepareExisting(fixture.source)
      expect(next.reconciliationCandidates).toHaveLength(20)
      expect(
        next.reconciliationCandidates
          .slice(0, 10)
          .every((candidate) => !ids.has(candidate.allocationId)),
      ).toBe(true)
    })

    test('hint coalescente não muda no replay nem é consumido por probe antigo com relógio adiantado', async () => {
      const fixture = await seed(),
        profileId = randomUUID(),
        allocationId = randomUUID()
      let age = 7
      const current = admission(fixture, { ageVersion: () => age })
      await current.service.allocate({
        operationId: randomUUID(),
        allocationId,
        source: fixture.source,
        profileId,
      })
      now += 10
      const old = await current.dependency.prepareExisting(fixture.source)
      const inbox = new DrizzleFamilyDependencyChangesInbox(db())
      const hint = {
        profileId,
        profileAgeVersion: 8,
        claimId: randomUUID(),
        leaseUntil: new Date(now + 300000).toISOString(),
      }
      const receiverWindow = () =>
        createAuthorityWindow({
          clock: () => new Date(base - 100),
          unavailable: () => new FamilyDependencyUnavailableError(),
        })
      const window = () =>
        createAuthorityWindow({ clock, unavailable: () => new FamilyDependencyUnavailableError() })
      await inbox.record([hint], receiverWindow())
      const first = await db()
        .select()
        .from(familyDependencyDirtyProfiles)
        .where(eq(familyDependencyDirtyProfiles.profileId, profileId))
      now += 10
      await inbox.record([{ ...hint, claimId: randomUUID() }], window())
      expect(
        await db()
          .select()
          .from(familyDependencyDirtyProfiles)
          .where(eq(familyDependencyDirtyProfiles.profileId, profileId)),
      ).toEqual(first)
      const worker = new DrizzleFamilyDependencyReconciliationRepository(db())
      await worker.reconcile(fixture.source, old)
      expect(await inbox.settle(window(), 100)).toBe(0)
      expect(
        (await inbox.priorities(window(), 10)).some(
          (plan) => plan.source.id === fixture.source.id && plan.profileIds.includes(profileId),
        ),
      ).toBe(true)
      age = 8
      const prepared = await current.dependency.prepareExisting(fixture.source, [profileId])
      expect(prepared.reconciliationCandidates[0]?.hintVersion).toBe(8)
      await inbox.record([{ ...hint, profileAgeVersion: 9 }], window())
      await worker.reconcile(fixture.source, prepared)
      expect(await inbox.settle(window(), 100)).toBe(0)
      expect(
        (
          await db()
            .select()
            .from(familyDependencyDirtyProfiles)
            .where(eq(familyDependencyDirtyProfiles.profileId, profileId))
        )[0]?.profileAgeVersion,
      ).toBe(9)
      age = 9
      await worker.reconcile(
        fixture.source,
        await current.dependency.prepareExisting(fixture.source, [profileId]),
      )
      expect(await inbox.settle(window(), 100)).toBe(1)
      expect(await allocation(allocationId)).toMatchObject({
        state: 'active',
        familyDependencyAgeVersion: 9,
        familyDependencyProcessedHintVersion: 9,
      })
    })

    test('unknown consome só a dica capturada e conserva capacidade e indisponibilidade', async () => {
      const fixture = await seed(),
        profileId = randomUUID(),
        allocationId = randomUUID()
      await admission(fixture).service.allocate({
        operationId: randomUUID(),
        allocationId,
        source: fixture.source,
        profileId,
      })
      now += 10
      const inbox = new DrizzleFamilyDependencyChangesInbox(db())
      const window = () =>
        createAuthorityWindow({ clock, unavailable: () => new FamilyDependencyUnavailableError() })
      await inbox.record(
        [
          {
            profileId,
            profileAgeVersion: 8,
            claimId: randomUUID(),
            leaseUntil: new Date(now + 300000).toISOString(),
          },
        ],
        window(),
      )
      const current = admission(fixture, { unknown: true })
      await new DrizzleFamilyDependencyReconciliationRepository(db()).reconcile(
        fixture.source,
        await current.dependency.prepareExisting(fixture.source, [profileId]),
      )
      expect(await allocation(allocationId)).toMatchObject({
        state: 'active',
        version: 1,
        familyDependencyAgeVersion: 7,
        familyDependencyProcessedHintVersion: 8,
      })
      expect(await inbox.settle(window(), 100)).toBe(1)
      const selection = {
        profileId,
        resource: { kind: 'digital_catalog' as const, audience: 'family' as const },
        action: 'read' as const,
      }
      expect(
        licenseCoverage(selection, await current.currentRights.evidence(selection), clock()).state,
      ).toBe('unavailable')
    })

    test('a escolha parental usa a mesma prova privada antes de abrir a transação', async () => {
      const fixture = await seed(),
        current = admission(fixture)
      const actor = { userId: randomUUID(), sessionId: randomUUID() }
      const service = new FamilyProfileAllocationsService({
        clock,
        dependency: current.dependency,
        family: {
          authorize: async (request) => ({
            ...request,
            allowed: true,
            familyVersion: 1,
            checkedAt: clock().toISOString(),
            validUntil: new Date(now + 2000).toISOString(),
          }),
        },
        commerce: {
          selectionScope: async (accountId, familyId, profileIds) => ({
            op: 'selection_scope',
            accountId,
            familyId,
            profileIds,
            allowed: true,
            checkedAt: clock().toISOString(),
            validUntil: new Date(now + 2000).toISOString(),
          }),
        },
        repository: new DrizzleFamilyProfileAllocationsRepository(db()),
      })
      const operationId = randomUUID()
      await service.allocate(actor, fixture.familyId, {
        operationId,
        source: fixture.source,
        profileId: randomUUID(),
      })
      expect(await allocation(operationId)).toMatchObject({
        familyDependentUntil: new Date(cutoff),
        familyDependencyAgeVersion: 7,
      })
    })

    test('a reserva de admissão conserva o corte e repete a mesma alocação', async () => {
      const fixture = await seed(),
        current = admission(fixture)
      const service = new ProfileCapacityService(
        new DrizzleProfileCapacityRepository(db(), clock),
        current.dependency,
      )
      const command = {
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source: fixture.source,
        learner: {
          profileId: randomUUID(),
          admission: 'pending' as const,
          custody: { kind: 'family_account' as const, familyId: fixture.familyId },
        },
      }
      const first = await service.reserve(command)
      const again = await service.reserve(command)
      expect(again.allocationId).toBe(first.allocationId)
      expect(await allocation(command.allocationId)).toMatchObject({
        familyDependentUntil: new Date(cutoff),
        familyDependencyAgeVersion: 7,
      })
    })
  },
)
