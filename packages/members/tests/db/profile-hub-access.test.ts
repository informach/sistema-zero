/** Fonte e vaga reais no PostgreSQL; pedido privado sintético, sem afirmar integração Auth HTTP. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { HubAccessCheckRequestSchema } from '@sistemazero/core/hub-access'
import { eq } from 'drizzle-orm'
import { createFamilyCourseAccess } from '../../src/application/access/family-course-access'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import { HubAccessCheckService } from '../../src/application/access-check/hub-access-check.service'
import { readProfileHubAccess } from '../../src/application/access-check/profile-hub-access'
import { FreeToolAccessService } from '../../src/application/creations/free-tool-access.service'
import { PURCHASE_FULFILLMENT_POLICY } from '../../src/domain/commerce/purchase-delivery'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleFreeToolAccessReader } from '../../src/infrastructure/persistence/drizzle/free-tool-access.reader'
import { assertFreeToolReservationOn } from '../../src/infrastructure/persistence/drizzle/free-tool-reservation-policy'
import { createHubAccessReader } from '../../src/infrastructure/persistence/drizzle/hub-access.reader'
import { withLearningStorageWrite } from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import {
  accessGrantSources,
  purchaseSourcePeriods,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('mural por perfil, fonte e espaço reais', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60000)
  afterAll(async () => {
    await database?.close()
  })
  test('vaga cheia não herda acesso; soltar a vaga o retira; mesma chave não abre outro espaço', async () => {
    const at = Date.parse('2027-04-02T12:00:00.000Z'),
      clock = () => new Date(at),
      rights = new DrizzleAccessRightsRepository(database.connection.db),
      reader = createHubAccessReader(database.connection.db, clock),
      profileA = randomUUID(),
      profileB = randomUUID(),
      spaceA = randomUUID(),
      spaceB = randomUUID(),
      familyId = randomUUID(),
      allocationId = randomUUID(),
      source = { kind: 'purchase' as const, id: randomUUID(), version: 1 },
      beneficiary = { kind: 'family' as const, familyId }
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        state: 'confirmed',
        beneficiary,
        profileCapacity: 1,
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary,
            resource: { kind: 'community', spaceId: spaceA, institutionId: null },
            actions: ['read', 'publish'],
            startsAt: clock().toISOString(),
            endsAt: null,
            policyVersion: 'test-v1',
            status: 'active',
          },
        ],
      },
      clock(),
    )
    const read = (profileId: string) => {
      const request = HubAccessCheckRequestSchema.parse({
        purpose: 'hub_access_check_v1',
        actor: {
          kind: 'learner_profile',
          actor: { profileId, userId: randomUUID(), sessionId: randomUUID() },
          sessionExpiresAt: new Date(at + 60000).toISOString(),
        },
        courseRefs: [],
        communityRefs: ['mesma-chave'],
        communityTargets: [spaceA, spaceB]
          .sort()
          .map((spaceId) => ({ spaceId, readRefs: ['mesma-chave'], publishRefs: ['mesma-chave'] })),
      })
      return reader.read(
        { validUntil: new Date(at + 2000).toISOString(), assertCurrent: () => at },
        (session) => readProfileHubAccess(profileId, request, session, () => at),
      )
    }
    const isClosed = (result: Awaited<ReturnType<typeof read>>) =>
      result.access.profileSpaces?.every(
        (space) => space.readRefs.length === 0 && space.publishRefs.length === 0,
      )
    await rights.allocate(
      { operationId: randomUUID(), allocationId, source, profileId: profileA },
      clock(),
    )
    expect(isClosed(await read(profileB))).toBe(true)
    const a = await read(profileA)
    expect(a.access.profileSpaces?.find((space) => space.spaceId === spaceA)?.publishRefs).toEqual([
      'mesma-chave',
    ])
    expect(a.access.profileSpaces?.find((space) => space.spaceId === spaceB)?.readRefs).toEqual([])
    expect(a.access.fullPlan).toBe(false)
    expect(a.access.hasMasterKids).toBe(false)
    await rights.release({ operationId: randomUUID(), allocationId, expectedVersion: 1 }, clock())
    expect(isClosed(await read(profileA))).toBe(true)
    await rights.allocate(
      { operationId: randomUUID(), allocationId: randomUUID(), source, profileId: profileB },
      clock(),
    )
    expect(
      (await read(profileB)).access.profileSpaces?.find((space) => space.spaceId === spaceA)
        ?.readRefs,
    ).toEqual(['mesma-chave'])
    expect(isClosed(await read(profileA))).toBe(true)
  })
  test('o pacote da casa abre as ferramentas, as Conversas e o Mural adultos, com origem confirmada e prazo atual', async () => {
    const db = database.connection.db,
      at = Date.parse('2027-04-02T12:00:00Z')
    let now = at
    const clock = () => new Date(now),
      rights = new DrizzleAccessRightsRepository(db)
    const familyId = randomUUID(),
      source = { kind: 'purchase' as const, id: randomUUID(), version: 1 },
      beneficiary = { kind: 'family' as const, familyId }
    const end = new Date(at + 1500)
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        state: 'confirmed',
        beneficiary,
        profileCapacity: 2,
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary,
            resource: { kind: 'digital_catalog', audience: 'family' },
            actions: ['start', 'read'],
            startsAt: clock().toISOString(),
            endsAt: end.toISOString(),
            policyVersion: PURCHASE_FULFILLMENT_POLICY,
            status: 'active',
          },
        ],
      },
      clock(),
    )
    const full = 'adult-mural-dos-criadores',
      club = 'adult-clube-dos-criadores'
    let reads = 0
    const read = async (
      families: string[],
      kind: 'adult_account' | 'learner_profile' = 'adult_account',
      refs = [club, full, 'clube-dos-criadores', 'mural-dos-criadores'],
      wrongAccount = false,
    ) => {
      const actor = freeToolActorFixture({ clock, kind })
      const hub = new HubAccessCheckService({
        actors: { resolve: async () => actor },
        reader: createHubAccessReader(db, clock),
        families: {
          async adultCommunityScope(accountId) {
            reads++
            return {
              op: 'adult_community_scope',
              accountId: wrongAccount ? randomUUID() : accountId,
              familyIds: families,
              checkedAt: clock().toISOString(),
              validUntil: new Date(now + 1000).toISOString(),
            }
          },
        },
      })
      const answer = await hub.execute({
        purpose: 'hub_access_check_v1',
        actor: actor.actor,
        courseRefs: [],
        communityRefs: refs,
      })
      if (answer.state !== 'resolved') throw Error('unresolved')
      return answer
    }
    expect((await read([familyId], 'learner_profile')).access.communities).toEqual([])
    expect(
      (await read([familyId], 'adult_account', ['clube-dos-criadores'])).access.communities,
    ).toEqual([])
    expect(reads).toBe(0)
    expect((await read([familyId])).access.communities).toEqual([])
    const account = randomUUID()
    const tools = ['adult-estudio-completo', 'adult-molda', 'adult-pinta', 'adult-pensa']
    const refs = [...tools, 'molda', 'adult-outro', 'adult-mural-dos-criadores']
    const readTools = (
      families = [familyId],
      adult = account,
      validFor = 1000,
      adultTools = true,
      profileId?: string,
    ) => {
      const service = new AccessCheckService(
        { listActiveByUser: async () => [] },
        clock,
        undefined,
        undefined,
        {
          reader: createHubAccessReader(db, clock),
          authority: {
            async adultCommunityScope() {
              return {
                op: 'adult_community_scope',
                accountId: adult,
                familyIds: families,
                checkedAt: clock().toISOString(),
                validUntil: new Date(now + validFor).toISOString(),
              }
            },
          },
        },
      )
      return service.executeQualified(account, refs, profileId, { adultTools })
    }
    expect((await readTools()).access.communities).toEqual([])
    const save = async (
      tool: 'pinta' | 'molda' | 'pensa' | 'studio',
      familyIds = [familyId],
      wrong = false,
    ) => {
      const actor = freeToolActorFixture({ clock, kind: 'adult_account' })
      const reader = new DrizzleFreeToolAccessReader(db, clock, {
        async adultCommunityScope(accountId) {
          return {
            op: 'adult_community_scope',
            accountId: wrong ? randomUUID() : accountId,
            familyIds,
            checkedAt: clock().toISOString(),
            validUntil: new Date(now + 1000).toISOString(),
          }
        },
      })
      const access = new FreeToolAccessService({
        actors: { resolve: async () => actor },
        reader,
        subjects: reader,
        shadow: { observeTools: () => {} },
        clock,
      })
      const selection = {
        resource: { kind: 'free_tool' as const, tool },
        operation: 'reserve' as const,
        catalogAudience: 'adult' as const,
      }
      const qualified = await access.authorize({
        purpose: 'free_tool_access_v1',
        actor: actor.actor,
        selection,
      })
      expect(JSON.stringify(qualified.privateReadReceipt())).not.toContain(familyId)
      const context = qualified.creationContext('reserve')
      const reserve = () =>
        withLearningStorageWrite(db, context.storage, clock, async (tx, _identity, _at, budget) => {
          await assertFreeToolReservationOn(tx, context, selection, budget)
        })
      await reserve()
      return reserve
    }
    await expect(save('pinta')).rejects.toThrow('Seu acesso atual não permite reservar')
    await db.insert(purchaseSourcePeriods).values({
      sourceKind: source.kind,
      sourceId: source.id,
      periodStartsAt: clock(),
      periodEndsAt: end,
      pricingMode: 'one_time',
      operationId: randomUUID(),
      recordedAt: clock(),
    })
    expect((await read([randomUUID()])).access.communities).toEqual([])
    expect((await read([familyId], 'adult_account', [full], true)).access.communities).toEqual([])
    expect((await readTools([familyId], account, 1000, false)).access.communities).toEqual([])
    expect(
      (await readTools([familyId], account, 1000, true, randomUUID())).access.communities,
    ).toEqual([])
    await expect(save('pinta', [randomUUID()])).rejects.toThrow(
      'Seu acesso atual não permite reservar',
    )
    await expect(save('pinta', [familyId], true)).rejects.toThrow('Não foi possível conferir')
    for (const tool of ['pinta', 'molda', 'studio', 'pensa'] as const) await save(tool)
    const school = createFamilyCourseAccess(
      {
        async adultCommunityScope(accountId) {
          return {
            op: 'adult_community_scope',
            accountId,
            familyIds: [familyId],
            checkedAt: clock().toISOString(),
            validUntil: new Date(now + 1000).toISOString(),
          }
        },
      },
      createHubAccessReader(db, clock),
      clock,
    )
    expect(await school(account)).toEqual({ endsAt: end.getTime(), validUntil: now + 1000 })
    const paid = await readTools()
    expect(paid.access.communities).toEqual(tools)
    expect(paid.access.familyTool).toBe(true)
    expect(paid.access.hasMaster).toBe(false)
    expect(paid.nextChangeAt).toEqual(new Date(at + 1000))
    // A resposta vale até a prova (1 s); a cobertura acaba no fim do pacote, não na janela.
    expect(paid.coverage['adult-pinta']).toEqual(end)
    expect((await readTools([])).access.communities).toEqual([])
    expect((await readTools([randomUUID()])).access.communities).toEqual([])
    expect((await readTools([familyId], randomUUID())).access.communities).toEqual([])
    expect((await readTools([familyId], account, 0)).access.communities).toEqual([])
    const learnerId = randomUUID(),
      spaceId = randomUUID(),
      key = 'mural-dos-criadores'
    const learner = async (subjectId = learnerId, allocationRequired = true) => {
      const actor = freeToolActorFixture({
        clock,
        kind: 'learner_profile',
        subjectId,
        familyId,
        allocationRequired,
      })
      const hub = new HubAccessCheckService({
        actors: { resolve: async () => actor },
        reader: createHubAccessReader(db, clock),
      })
      const result = await hub.execute({
        purpose: 'hub_access_check_v1',
        actor: actor.actor,
        courseRefs: [],
        communityRefs: [key],
        communityTargets: [{ spaceId, readRefs: [key], publishRefs: [key] }],
      })
      if (result.state !== 'resolved') throw Error('unresolved')
      expect(result.access.hasMasterKids).toBe(false)
      expect(result.access.communities).toEqual([])
      return result
    }
    expect((await learner()).access.familyCommunity).toBeUndefined()
    const allocate = async () => {
      const allocationId = randomUUID()
      await rights.allocate(
        { operationId: randomUUID(), allocationId, source, profileId: learnerId },
        clock(),
      )
      return allocationId
    }
    const allocationId = await allocate()
    expect((await learner()).access.familyCommunity).toBe(true)
    expect((await learner(learnerId, false)).access.familyCommunity).toBe(true)
    expect((await learner(randomUUID())).access.familyCommunity).toBeUndefined()
    await rights.release({ operationId: randomUUID(), allocationId, expectedVersion: 1 }, clock())
    expect((await learner()).access.familyCommunity).toBeUndefined()
    await allocate()
    const extra = { kind: 'purchase' as const, id: randomUUID(), version: 1 },
      extraId = randomUUID()
    const extraEnd = new Date(at + 1200)
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source: extra,
        state: 'confirmed',
        beneficiary,
        profileCapacity: 1,
        grants: [
          {
            id: randomUUID(),
            source: extra,
            beneficiary,
            resource: { kind: 'digital_catalog', audience: 'family' },
            actions: ['start', 'read'],
            startsAt: clock().toISOString(),
            endsAt: extraEnd.toISOString(),
            policyVersion: PURCHASE_FULFILLMENT_POLICY,
            status: 'active',
          },
        ],
      },
      clock(),
    )
    await rights.allocate(
      { operationId: randomUUID(), allocationId: randomUUID(), source: extra, profileId: extraId },
      clock(),
    )
    expect((await learner(extraId)).access.familyCommunity).toBeUndefined()
    await db.insert(purchaseSourcePeriods).values({
      sourceKind: extra.kind,
      sourceId: extra.id,
      periodStartsAt: clock(),
      periodEndsAt: extraEnd,
      pricingMode: 'one_time',
      baseSourceId: source.id,
      additionalProfiles: 1,
      operationId: randomUUID(),
      recordedAt: clock(),
    })
    expect((await learner(extraId)).access.familyCommunity).toBe(true)
    const answer = await read([randomUUID(), familyId])
    expect(answer.access.communities).toEqual([club, full])
    expect((await read([familyId], 'adult_account', [club])).access.communities).toEqual([club])
    expect((await read([familyId], 'adult_account', [full])).access.communities).toEqual([full])
    expect((await read([familyId], 'learner_profile')).access.communities).toEqual([])
    expect(answer.validUntil).toEqual(new Date(at + 1000).toISOString())
    now = at + 900
    expect((await readTools()).nextChangeAt).toEqual(end)
    expect((await read([familyId])).validUntil).toEqual(end.toISOString())
    expect((await learner()).validUntil).toEqual(end.toISOString())
    expect((await learner(extraId)).validUntil).toEqual(extraEnd.toISOString())
    now = at + 1200
    expect((await learner(extraId)).access.familyCommunity).toBeUndefined()
    expect((await learner()).access.familyCommunity).toBe(true)
    now = at + 1500
    expect((await learner()).access.familyCommunity).toBeUndefined()
    expect((await readTools()).access.communities).toEqual([])
    expect((await read([familyId])).access.communities).toEqual([])
    await expect(save('pinta')).rejects.toThrow('Seu acesso atual não permite reservar')
    now = at
    const reserveAgain = await save('studio')
    await db
      .update(accessGrantSources)
      .set({ state: 'revoked', version: 2 })
      .where(eq(accessGrantSources.id, source.id))
    expect((await learner()).access.familyCommunity).toBeUndefined()
    expect((await learner(extraId)).access.familyCommunity).toBeUndefined()
    await expect(reserveAgain()).rejects.toThrow('Seu acesso atual não permite reservar')
    expect((await readTools()).access.communities).toEqual([])
    expect(await school(account)).toBeNull()
    expect((await read([familyId])).access.communities).toEqual([])
  })
})
