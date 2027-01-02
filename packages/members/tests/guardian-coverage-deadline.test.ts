import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessGrant, ResourceRef } from '@sistemazero/core/access-rights'
import { createLogger } from '@sistemazero/core/logging'
import { GuardianCoverageService } from '../src/application/access-rights/guardian-coverage.service'

const resource: ResourceRef = { kind: 'arquipelago', worldRef: 'vagalume' }
const start = Date.parse('2026-12-01T12:00:00.000Z')

function setup(delays: number[], ends: (number | null)[] = []) {
  let now = start
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    ids: string[] = delays.map(() => randomUUID()),
    source = { kind: 'purchase' as const, id: randomUUID(), version: 1 },
    grant = (profileId: string): AccessGrant => ({
      id: randomUUID(),
      beneficiary: { kind: 'profile', profileId },
      source,
      resource,
      actions: ['read'],
      startsAt: new Date(start - 1000).toISOString(),
      endsAt:
        ends[ids.indexOf(profileId)] == null
          ? null
          : new Date(start + (ends[ids.indexOf(profileId)] ?? 0)).toISOString(),
      status: 'active',
      policyVersion: 'lease-test-v1',
    }),
    service = new GuardianCoverageService({
      guardian: {
        authorize: async (request) => ({
          ...request,
          allowed: true,
          authorizationVersion: 1,
          validUntil: new Date(now + 2000).toISOString(),
        }),
      },
      rights: {
        evidence: async (selection) => {
          now += delays[ids.indexOf(selection.profileId)] ?? 0
          return [
            {
              grant: grant(selection.profileId),
              allocation: null,
              source: { ...source, state: 'confirmed' },
            },
          ]
        },
      },
      clock: () => new Date(now),
      logger: createLogger({ level: 'error' }),
    })
  const id = (index: number) => {
    const value = ids[index]
    if (!value) throw new Error('Perfil de teste ausente')
    return value
  }
  return { actor, ids, id, service }
}

test('cobertura não revela concessões depois de vencer o prazo parental durante a leitura', async () => {
  const f = setup([2000])
  expect(
    await f.service.coverage({ actor: f.actor, profileIds: f.ids, resource, action: 'read' }),
  ).toEqual({ profiles: [{ profileId: f.id(0), state: 'unavailable' }] })
})

test('fim do lote revalida os prazos dos perfis anteriores sem apagar a resposta atual válida', async () => {
  const f = setup([1500, 1000])
  const result = await f.service.coverage({
    actor: f.actor,
    profileIds: f.ids,
    resource,
    action: 'read',
  })
  expect(result.profiles[0]).toEqual({ profileId: f.id(0), state: 'unavailable' })
  expect(result.profiles[1]).toMatchObject({
    profileId: f.id(1),
    state: 'covered',
    validUntil: new Date(start + 3500).toISOString(),
  })
})

test('prazo de cobertura é limitado pela autorização parental mesmo com licença sem término', async () => {
  const f = setup([500])
  const result = await f.service.coverage({
    actor: f.actor,
    profileIds: f.ids,
    resource,
    action: 'read',
  })
  expect(result.profiles[0]).toMatchObject({
    state: 'covered',
    validUntil: new Date(start + 2000).toISOString(),
  })
})

test('fim do lote também recusa a licença que venceu antes da autorização parental', async () => {
  const f = setup([500, 1000], [1000, null])
  const result = await f.service.coverage({
    actor: f.actor,
    profileIds: f.ids,
    resource,
    action: 'read',
  })
  expect(result.profiles[0]).toEqual({ profileId: f.id(0), state: 'unavailable' })
  expect(result.profiles[1]).toMatchObject({ profileId: f.id(1), state: 'covered' })
})

test('a página confere 20 licenças mas só consulta a guarda uma vez por leva de quatro', async () => {
  const f = setup([0, 0])
  const actor = f.actor
  const profileIds = [f.id(0)]
  let auth = 0
  let checks = 0
  let down = false
  const service = new GuardianCoverageService({
    guardian: {
      authorize: async (request) => {
        auth++
        if (down) throw new Error('indisponível')
        return {
          ...request,
          allowed: true,
          authorizationVersion: 1,
          validUntil: new Date(start + 2000).toISOString(),
        }
      },
    },
    rights: {
      evidence: async () => {
        checks++
        return []
      },
    },
    clock: () => new Date(start),
    logger: createLogger({ level: 'error' }),
  })
  const page = service.forLibraryPage()
  const read = (id = profileIds, who = actor, source = page) =>
    source.coverage({
      actor: who,
      profileIds: id,
      action: 'start',
      resource: { kind: 'activity_library', libraryId: randomUUID(), catalogAudience: 'family' },
    })
  for (let i = 0; i < 5; i++) {
    const results = await Promise.all(Array.from({ length: 4 }, () => read()))
    expect(results.every((r) => r.profiles[0]?.state === 'not_covered')).toBe(true)
  }
  expect(auth).toBe(5)
  expect(checks).toBe(20)
  await Promise.all([
    read(),
    read([f.id(1)]),
    read(profileIds, { ...actor, sessionId: randomUUID() }),
    read(profileIds, actor, service.forLibraryPage()),
  ])
  expect(auth).toBe(9)
  down = true
  expect(
    (await Promise.all([read(), read()])).every((r) => r.profiles[0]?.state === 'unavailable'),
  ).toBe(true)
  expect(auth).toBe(10)
  expect(checks).toBe(24)
  down = false
  expect((await read()).profiles[0]?.state).toBe('not_covered')
  expect(auth).toBe(11)
})

test('biblioteca da Família aceita a mesma oferta Kids só com a origem do perfil atestada e vigente', async () => {
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    profileId = randomUUID(),
    owner = randomUUID(),
    id = randomUUID()
  const input = {
    actor,
    profileIds: [profileId],
    resource: {
      kind: 'activity_library' as const,
      libraryId: randomUUID(),
      catalogAudience: 'family' as const,
    },
    action: 'read' as const,
  }
  let origin = true,
    offered = true
  const service = new GuardianCoverageService({
    guardian: {
      authorize: async (request) => ({
        actor: request.actor,
        permission: request.permission,
        profileId: request.profileId,
        allowed: true,
        authorizationVersion: 1,
        validUntil: new Date(start + 2000).toISOString(),
        ...(origin && request.activityFamily ? { activityFamilyAccountId: owner } : {}),
      }),
    },
    rights: { evidence: async () => [] },
    communityOffer: async (account) => {
      expect(account).toBe(owner)
      return offered ? { id, expiresAt: new Date(start + 500) } : null
    },
    clock: () => new Date(start),
    logger: createLogger({ level: 'error' }),
  })
  const read = async () => (await service.coverage(input, { viaDigitalCatalog: true })).profiles[0]
  expect((await service.coverage(input)).profiles[0]?.state).toBe('not_covered')
  expect(await read()).toMatchObject({
    state: 'covered',
    validUntil: new Date(start + 500).toISOString(),
    viaDigitalCatalog: true,
  })
  origin = false
  expect((await read())?.state).toBe('not_covered')
  origin = true
  offered = false
  expect((await read())?.state).toBe('not_covered')
})
