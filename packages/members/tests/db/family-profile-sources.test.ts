import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessGrant, ResourceRef } from '@sistemazero/core/access-rights'
import type {
  FamilyAuthorityDecision,
  FamilyAuthorityRequest,
} from '@sistemazero/core/family-identity'
import {
  type FamilyProfileSourcesReader,
  FamilyProfileSourcesService,
} from '../../src/application/profile-admission/family-profile-sources.service'
import { licenseCoverage } from '../../src/domain/access-rights/access-decision'
import type { AccessSourceCommand } from '../../src/domain/access-rights/source-command'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyProfileSourcesReader } from '../../src/infrastructure/persistence/drizzle/family-profile-sources.reader'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const now = new Date('2026-12-01T12:00:00.000Z')
const actor = { userId: randomUUID(), sessionId: randomUUID() }
const library: ResourceRef = {
  kind: 'activity_library',
  libraryId: randomUUID(),
  catalogAudience: 'family',
}
const journey: ResourceRef = { kind: 'journey', audience: 'kids' }

let database: Awaited<ReturnType<typeof openAccessRightsDatabase>> | null = null
function connection(): DbConnection {
  if (!database) throw new Error('Banco não preparado.')
  return database.connection
}
function source(
  familyId: string,
  resources: ResourceRef[],
  options: {
    id?: string
    capacity?: number
    startsAt?: string
    endsAt?: string | null
    kind?: 'purchase' | 'scholarship'
  } = {},
): AccessSourceCommand {
  const grantSource = {
      kind: options.kind ?? 'purchase',
      id: options.id ?? randomUUID(),
      version: 1,
    } as const,
    beneficiary: AccessGrant['beneficiary'] = { kind: 'family', familyId }
  return {
    operationId: randomUUID(),
    expectedVersion: 0,
    source: grantSource,
    beneficiary,
    profileCapacity: options.capacity ?? 2,
    state: 'confirmed',
    grants: resources.map((resource) => ({
      id: randomUUID(),
      source: grantSource,
      beneficiary,
      resource,
      actions: ['start', 'read'],
      startsAt: options.startsAt ?? '2026-11-01T00:00:00.000Z',
      endsAt: options.endsAt === undefined ? '2027-01-01T00:00:00.000Z' : options.endsAt,
      policyVersion: 'test-v1',
      status: 'active',
    })),
  }
}
function authority(decide: (familyId: string) => Partial<FamilyAuthorityDecision> = () => ({})) {
  const calls: string[] = []
  return {
    calls,
    port: {
      async authorize(request: FamilyAuthorityRequest): Promise<FamilyAuthorityDecision> {
        calls.push(request.familyId)
        return {
          actor: request.actor,
          familyId: request.familyId,
          permission: 'manage_family' as const,
          allowed: true,
          familyVersion: 1,
          checkedAt: now.toISOString(),
          validUntil: new Date(now.getTime() + 2_000).toISOString(),
          ...decide(request.familyId),
        }
      },
    },
  }
}

describe.skipIf(!accessRightsDatabaseUrl)('fontes da família para criar perfil (P1-02)', () => {
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  })

  test('gestão atestada lista só fontes confirmadas e vigentes da própria família, com vagas', async () => {
    const familyId = randomUUID(),
      otherFamily = randomUUID(),
      rights = new DrizzleAccessRightsRepository(connection().db)
    const plan = source(familyId, [journey, library], { capacity: 2 })
    const ticket = source(familyId, [library], { capacity: 1, endsAt: null, kind: 'scholarship' })
    const expired = source(familyId, [journey], { endsAt: '2026-11-15T00:00:00.000Z' })
    await rights.applySource(plan, now)
    await rights.applySource(ticket, now)
    await rights.applySource(expired, now)
    await rights.applySource(source(otherFamily, [journey]), now)
    await rights.allocate(
      {
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source: plan.source,
        profileId: randomUUID(),
      },
      now,
    )
    const auth = authority()
    const service = new FamilyProfileSourcesService(
      auth.port,
      new DrizzleFamilyProfileSourcesReader(connection().db),
      () => now,
    )
    const result = await service.list(actor, familyId)
    expect(auth.calls).toEqual([familyId])
    expect(result.familyId).toBe(familyId)
    const byId = new Map(result.sources.map((item) => [item.source.id, item]))
    expect([...byId.keys()].sort()).toEqual([plan.source.id, ticket.source.id].sort())
    expect(byId.get(plan.source.id)).toMatchObject({
      source: plan.source,
      profileCapacity: 2,
      allocated: 1,
      endsAt: '2027-01-01T00:00:00.000Z',
    })
    expect(byId.get(plan.source.id)?.resources).toHaveLength(2)
    expect(byId.get(ticket.source.id)).toMatchObject({
      profileCapacity: 1,
      allocated: 0,
      endsAt: null,
      resources: [library],
    })
  })

  test('fonte confirmada futura aparece para preparar perfil sem antecipar vigência', async () => {
    const familyId = randomUUID(),
      rights = new DrizzleAccessRightsRepository(connection().db)
    const future = source(familyId, [journey], { startsAt: '2026-12-02T12:00:00.000Z' })
    await rights.applySource(future, now)
    const service = new FamilyProfileSourcesService(
      authority().port,
      new DrizzleFamilyProfileSourcesReader(connection().db),
      () => now,
    )
    const result = await service.list(actor, familyId)
    expect(result.sources.map((item) => item.source)).toEqual([future.source])
    const profileId = randomUUID()
    await rights.allocate(
      { operationId: randomUUID(), allocationId: randomUUID(), source: future.source, profileId },
      now,
    )
    const selection = { profileId, resource: journey, action: 'read' as const }
    const evidence = await rights.evidence(selection)
    expect(licenseCoverage(selection, evidence, now).state).not.toBe('covered')
    expect(licenseCoverage(selection, evidence, new Date('2026-12-02T12:00:00.000Z')).state).toBe(
      'covered',
    )
  }, 30_000)

  test('paginação percorre todas as fontes elegíveis e preserva kind quando UUID coincide', async () => {
    const familyId = randomUUID(),
      rights = new DrizzleAccessRightsRepository(connection().db)
    const first = source(familyId, [journey]),
      second = source(familyId, [library], { kind: 'scholarship', id: first.source.id })
    await rights.applySource(first, now)
    await rights.applySource(second, now)
    expect(second.source.id).toBe(first.source.id)
    const service = new FamilyProfileSourcesService(
      authority().port,
      new DrizzleFamilyProfileSourcesReader(connection().db),
      () => now,
    )
    const page1 = await service.list(actor, familyId, { limit: 1 })
    expect(page1.sources.map((item) => item.source)).toEqual([first.source])
    expect(page1.page.nextCursor).toBe(`purchase:${first.source.id}`)
    const page2 = await service.list(actor, familyId, { limit: 1, cursor: page1.page.nextCursor })
    expect(page2.sources.map((item) => item.source)).toEqual([second.source])
    expect(page2.page.nextCursor).toBeNull()
    const end = await service.list(actor, familyId, {
      limit: 1,
      cursor: `scholarship:${second.source.id}`,
    })
    expect(end.sources).toHaveLength(0)
    expect(end.page.nextCursor).toBeNull()
  }, 30_000)

  test('cem fontes vencidas não escondem a compra elegível posterior', async () => {
    const familyId = randomUUID(),
      rights = new DrizzleAccessRightsRepository(connection().db)
    for (let i = 0; i < 100; i++)
      await rights.applySource(
        source(familyId, [journey], { endsAt: '2026-11-15T00:00:00.000Z' }),
        now,
      )
    const current = source(familyId, [journey], { kind: 'scholarship' })
    await rights.applySource(current, now)
    const service = new FamilyProfileSourcesService(
      authority().port,
      new DrizzleFamilyProfileSourcesReader(connection().db),
      () => now,
    )
    expect((await service.list(actor, familyId)).sources.map((item) => item.source)).toEqual([
      current.source,
    ])
  }, 30_000)

  test('decisão futura, relógio recuado e vencimento depois do commit não devolvem fontes', async () => {
    const familyId = randomUUID(),
      reader = new DrizzleFamilyProfileSourcesReader(connection().db)
    const fail = (promise: Promise<unknown>) =>
      promise.then(
        () => null,
        (error) => error.code,
      )
    const future = new FamilyProfileSourcesService(
      authority(() => ({
        checkedAt: new Date(now.getTime() + 60_000).toISOString(),
        validUntil: new Date(now.getTime() + 62_000).toISOString(),
      })).port,
      reader,
      () => now,
    )
    expect(await fail(future.list(actor, familyId))).toBe('PARENT_AUTHORITY_UNAVAILABLE')
    let calls = 0
    const backward = new FamilyProfileSourcesService(
      authority().port,
      reader,
      () => new Date(now.getTime() - (calls++ === 0 ? 0 : 1)),
    )
    expect(await fail(backward.list(actor, familyId))).toBe('PARENT_AUTHORITY_UNAVAILABLE')
    let time = now.getTime()
    const afterCommit: FamilyProfileSourcesReader = {
      async list(...args) {
        const result = await reader.list(...args)
        time += 2_001
        return result
      },
    }
    const expired = new FamilyProfileSourcesService(
      authority().port,
      afterCommit,
      () => new Date(time),
    )
    expect(await fail(expired.list(actor, familyId))).toBe('PARENT_AUTHORITY_UNAVAILABLE')
  }, 30_000)

  test('negativa, decisão de outra família e janela vencida não leem nem devolvem fontes', async () => {
    const familyId = randomUUID(),
      rights = new DrizzleAccessRightsRepository(connection().db)
    await rights.applySource(source(familyId, [journey]), now)
    const reader = new DrizzleFamilyProfileSourcesReader(connection().db)
    const denied = new FamilyProfileSourcesService(
      authority(() => ({ allowed: false, familyVersion: null })).port,
      reader,
      () => now,
    )
    expect(
      await denied.list(actor, familyId).then(
        () => null,
        (cause) => cause.code,
      ),
    ).toBe('ACCESS_DENIED')
    const swapped = new FamilyProfileSourcesService(
      authority(() => ({ familyId: randomUUID() })).port,
      reader,
      () => now,
    )
    expect(
      await swapped.list(actor, familyId).then(
        () => null,
        (cause) => cause.code,
      ),
    ).toBe('PARENT_AUTHORITY_UNAVAILABLE')
    let time = now.getTime()
    const late = new FamilyProfileSourcesService(authority().port, reader, () => {
      const at = new Date(time)
      time += 1_500
      return at
    })
    expect(
      await late.list(actor, familyId).then(
        () => null,
        (cause) => cause.code,
      ),
    ).toBe('PARENT_AUTHORITY_UNAVAILABLE')
    const missing = new FamilyProfileSourcesService(undefined, reader, () => now)
    expect(
      await missing.list(actor, familyId).then(
        () => null,
        (cause) => cause.code,
      ),
    ).toBe('PARENT_AUTHORITY_UNAVAILABLE')
  })
})
