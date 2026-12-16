/** Fonte e vaga reais no PostgreSQL; pedido privado sintético, sem afirmar integração Auth HTTP. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { HubAccessCheckRequestSchema } from '@sistemazero/core/hub-access'
import { eq } from 'drizzle-orm'
import { HubAccessCheckService } from '../../src/application/access-check/hub-access-check.service'
import { readProfileHubAccess } from '../../src/application/access-check/profile-hub-access'
import { PURCHASE_FULFILLMENT_POLICY } from '../../src/domain/commerce/purchase-delivery'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { createHubAccessReader } from '../../src/infrastructure/persistence/drizzle/hub-access.reader'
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
  test('o pacote da casa abre as Conversas e o Mural adultos, com origem confirmada e prazo atual', async () => {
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
    const answer = await read([randomUUID(), familyId])
    expect(answer.access.communities).toEqual([club, full])
    expect((await read([familyId], 'adult_account', [club])).access.communities).toEqual([club])
    expect((await read([familyId], 'adult_account', [full])).access.communities).toEqual([full])
    expect((await read([familyId], 'learner_profile')).access.communities).toEqual([])
    expect(answer.validUntil).toEqual(new Date(at + 1000).toISOString())
    now = at + 900
    expect((await read([familyId])).validUntil).toEqual(end.toISOString())
    now = at + 1500
    expect((await read([familyId])).access.communities).toEqual([])
    now = at
    await db
      .update(accessGrantSources)
      .set({ state: 'revoked', version: 2 })
      .where(eq(accessGrantSources.id, source.id))
    expect((await read([familyId])).access.communities).toEqual([])
  })
})
