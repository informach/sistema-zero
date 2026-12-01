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
  const profileIdAt = (index: number) => {
    const id = ids[index]
    if (!id) throw new Error(`Perfil de teste ausente no índice ${index}`)
    return id
  }
  return { actor, ids, service, profileIdAt }
}

test('cobertura não revela concessões depois de vencer o prazo parental durante a leitura', async () => {
  const f = setup([2000])
  expect(
    await f.service.coverage({ actor: f.actor, profileIds: f.ids, resource, action: 'read' }),
  ).toEqual({ profiles: [{ profileId: f.profileIdAt(0), state: 'unavailable' }] })
})

test('fim do lote revalida os prazos dos perfis anteriores sem apagar a resposta atual válida', async () => {
  const f = setup([1500, 1000])
  const result = await f.service.coverage({
    actor: f.actor,
    profileIds: f.ids,
    resource,
    action: 'read',
  })
  expect(result.profiles[0]).toEqual({ profileId: f.profileIdAt(0), state: 'unavailable' })
  expect(result.profiles[1]).toMatchObject({
    profileId: f.profileIdAt(1),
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
  expect(result.profiles[0]).toEqual({ profileId: f.profileIdAt(0), state: 'unavailable' })
  expect(result.profiles[1]).toMatchObject({ profileId: f.profileIdAt(1), state: 'covered' })
})
