import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { KidsPeerAccessService } from '../../src/application/profiles/kids-peer-access.service'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

function fixture() {
  let time = Date.parse('2026-12-10T12:00:00Z')
  const own = randomUUID(),
    peer = randomUUID(),
    creator = randomUUID(),
    authorizer = randomUUID(),
    family = randomUUID()
  const bands = new Map<string, AgeBand | null>([
    [own, 'construtor'],
    [peer, 'realizador'],
  ])
  let publicEnabled = true,
    today = '2026-12-10',
    unavailable = false
  const context = currentLearningActorFixture({
    kind: 'learner_profile',
    profileId: own,
    creatorAccountSnapshotId: creator,
    authorizerAccountId: authorizer,
    familyId: family,
    financialOriginAccountId: null,
    clock: () => new Date(time),
    authCreatedAtUTC6: '2026-01-01T00:00:00.123456Z',
  })
  const service = new KidsPeerAccessService({
    actors: { resolve: async () => context },
    ages: {
      read: async (ids) =>
        unavailable
          ? null
          : { today, bands: ids.map((id) => ({ profileId: id, band: bands.get(id) ?? null })) },
    },
    identities: {
      getProfileIdentities: async (ids) =>
        new Map(ids.map((id) => [id, { firstName: 'Criador', public: publicEnabled }])),
    },
  })
  return {
    own,
    peer,
    context,
    service,
    bands,
    setPublic: (value: boolean) => {
      publicEnabled = value
    },
    setDay: (day: string) => {
      today = day
    },
    unavailable: () => {
      unavailable = true
    },
    expire: () => {
      time += 2001
    },
  }
}
test('pares adultos e menores são separados; mudança da faixa não muda identidade', async () => {
  const f = fixture()
  expect(await f.service.allowed(f.context.actor, [f.own, f.peer])).toEqual([f.own])
  f.bands.set(f.peer, 'visionario')
  expect(await f.service.allowed(f.context.actor, [f.peer])).toEqual([f.peer])
  f.bands.set(f.own, 'realizador')
  expect(await f.service.allowed(f.context.actor, [f.peer])).toEqual([])
  f.bands.set(f.peer, 'realizador')
  expect(await f.service.allowed(f.context.actor, [f.peer])).toEqual([f.peer])
  expect(f.context.identity.kind).toBe('learner_profile')
  f.setPublic(false)
  expect(await f.service.allowed(f.context.actor, [f.peer])).toEqual([])
})
test('Faísca, Explorador e idade ausente não abrem perfis de colegas', async () => {
  const f = fixture()
  for (const band of ['faisca', 'explorador', null] as const) {
    f.bands.set(f.own, band)
    f.bands.set(f.peer, band)
    expect(await f.service.allowed(f.context.actor, [f.peer])).toEqual([])
  }
})
test('fonte incompleta, dia antigo e janela expirada não viram uma autorização', async () => {
  for (const change of ['unavailable', 'old-day', 'expired'] as const) {
    const f = fixture()
    if (change === 'unavailable') f.unavailable()
    if (change === 'old-day') f.setDay('2026-12-09')
    if (change === 'expired') f.expire()
    await expect(f.service.allowed(f.context.actor, [f.peer])).rejects.toThrow()
  }
})

test('janela atual também limita a leitura de dados autorizados', async () => {
  const f = fixture()
  f.bands.set(f.peer, 'construtor')
  await expect(
    f.service.read(f.context.actor, [f.peer], async () => {
      f.expire()
      return 'dados'
    }),
  ).rejects.toThrow()
})
