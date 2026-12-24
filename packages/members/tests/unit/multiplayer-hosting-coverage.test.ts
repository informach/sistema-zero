import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import { ProfileScopedAccessService } from '../../src/application/access-check/profile-scoped-access.service'
import type { GrantEvidence } from '../../src/domain/access-rights/access-facts'
import { InMemoryEntitlementRepository } from '../fakes/in-memory'
import { grantCommunity } from '../helpers'

// Revisão da 5.1 (Multiplayer): o fim do direito de hospedar é o fim da UNIÃO das fontes que dão o
// Estúdio Completo. Nem a janela curta da leitura do perfil (~2 s) nem o vencimento de outra compra
// da conta podem fechar a sala.

const DAY = 86_400_000
const base = Date.parse('2026-12-11T12:00:00Z')
const controls = { forChild: async () => DEFAULT_PARENT_CONTROLS }

function studioGrant(
  profileId: string,
  endsAt: number | null,
  startsAt: number = base - DAY,
): GrantEvidence {
  const id = randomUUID(),
    sourceId = randomUUID()
  return {
    source: { kind: 'manual', id: sourceId, version: 1, state: 'confirmed' },
    allocation: null,
    grant: {
      id,
      source: { kind: 'manual', id: sourceId, version: 1 },
      beneficiary: { kind: 'profile', profileId },
      resource: { kind: 'free_tool', tool: 'studio' },
      actions: ['start'],
      startsAt: new Date(startsAt).toISOString(),
      endsAt: endsAt === null ? null : new Date(endsAt).toISOString(),
      status: 'active',
      policyVersion: 'test-v1',
    },
  }
}

function scopedService(evidence: GrantEvidence[]) {
  const scope = new ProfileScopedAccessService({
    clock: () => new Date(base),
    origin: {
      read: async (profileId) => ({
        profileId,
        model: 'profile_allocation',
        checkedAt: new Date(base).toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
      }),
    },
    inventory: { profileEvidence: async () => evidence },
    courses: { findCourseBySlug: async () => null },
  })
  return new AccessCheckService(
    { listActiveByUser: async () => [] },
    () => new Date(base),
    controls,
    scope,
  )
}

test('perfil do modelo novo: o fim é o da licença mais longa, não a janela da leitura', async () => {
  const profile = randomUUID()
  const service = scopedService([
    studioGrant(profile, base + 10 * DAY),
    studioGrant(profile, base + 40 * DAY),
  ])
  const read = await service.executeQualified(randomUUID(), ['estudio-completo'], profile)
  expect(read.access.communities).toEqual(['estudio-completo'])
  // A janela da leitura continua curta (é dela, não do direito)...
  expect(read.nextChangeAt?.getTime()).toBe(base + 2000)
  // ...e o fim do direito é o da união.
  expect(read.coverage['estudio-completo']?.getTime()).toBe(base + 40 * DAY)
})

test('perfil do modelo novo: uma licença sem fim deixa a união sem fim', async () => {
  const profile = randomUUID()
  const service = scopedService([studioGrant(profile, base + 10 * DAY), studioGrant(profile, null)])
  const read = await service.executeQualified(randomUUID(), ['estudio-completo'], profile)
  expect(read.coverage['estudio-completo']).toBeNull()
})

test('perfil do modelo novo: a renovação que começa no fim da atual continua a cobertura', async () => {
  const profile = randomUUID()
  // Revisão da 5.2: renovação antecipada (a licença nova começa onde a antiga termina).
  const chained = scopedService([
    studioGrant(profile, base + 10 * DAY),
    studioGrant(profile, base + 40 * DAY, base + 10 * DAY),
    studioGrant(profile, base + 70 * DAY, base + 40 * DAY),
  ])
  const read = await chained.executeQualified(randomUUID(), ['estudio-completo'], profile)
  expect(read.coverage['estudio-completo']?.getTime()).toBe(base + 70 * DAY)
  // Com um buraco entre as duas, a cobertura acaba no fim da atual.
  const gap = scopedService([
    studioGrant(profile, base + 10 * DAY),
    studioGrant(profile, base + 40 * DAY, base + 11 * DAY),
  ])
  const apart = await gap.executeQualified(randomUUID(), ['estudio-completo'], profile)
  expect(apart.coverage['estudio-completo']?.getTime()).toBe(base + 10 * DAY)
})

test('perfil do modelo novo: a alocação mais curta que a licença é o fim', async () => {
  const profile = randomUUID(),
    family = randomUUID()
  const evidence = studioGrant(profile, null)
  const allocated: GrantEvidence = {
    ...evidence,
    grant: { ...evidence.grant, beneficiary: { kind: 'family', familyId: family } },
    allocation: {
      grantId: evidence.grant.id,
      profileId: profile,
      owner: { kind: 'family', familyId: family },
      state: 'active',
      startsAt: new Date(base - DAY).toISOString(),
      endsAt: new Date(base + 5 * DAY).toISOString(),
      version: 1,
    },
  }
  const read = await scopedService([allocated]).executeQualified(
    randomUUID(),
    ['estudio-completo'],
    profile,
  )
  expect(read.access.communities).toEqual(['estudio-completo'])
  expect(read.coverage['estudio-completo']?.getTime()).toBe(base + 5 * DAY)
})

test('conta antiga: outra compra vencendo amanhã não vira o fim do Estúdio', async () => {
  const entitlements = new InMemoryEntitlementRepository()
  const account = randomUUID()
  const now = new Date(base - DAY)
  grantCommunity(entitlements, {
    userId: account,
    communityKey: 'estudio-completo',
    now,
    expiresAt: null,
  })
  grantCommunity(entitlements, {
    userId: account,
    communityKey: 'outra-comunidade',
    now,
    expiresAt: new Date(base + DAY),
  })
  const service = new AccessCheckService(entitlements, () => new Date(base), controls)
  const read = await service.executeQualified(account, ['estudio-completo'])
  expect(read.nextChangeAt?.getTime()).toBe(base + DAY)
  expect(read.coverage['estudio-completo']).toBeNull()
})

test('conta antiga: duas fontes do Estúdio sobrepostas valem até a mais longa', async () => {
  const entitlements = new InMemoryEntitlementRepository()
  const account = randomUUID()
  const now = new Date(base - DAY)
  for (const days of [3, 90])
    grantCommunity(entitlements, {
      userId: account,
      communityKey: 'estudio-completo',
      now,
      expiresAt: new Date(base + days * DAY),
    })
  const service = new AccessCheckService(entitlements, () => new Date(base), controls)
  const read = await service.executeQualified(account, ['estudio-completo'])
  expect(read.nextChangeAt?.getTime()).toBe(base + 3 * DAY)
  expect(read.coverage['estudio-completo']?.getTime()).toBe(base + 90 * DAY)
  // Ref não concedida não tem fim nenhum (nem "sem fim").
  expect(Object.hasOwn(read.coverage, 'pinta')).toBe(false)
})

test('MP-56: compra só para os pais (curso da Escola de Pais) não dá o Estúdio nem sala', async () => {
  const entitlements = new InMemoryEntitlementRepository()
  const account = randomUUID()
  grantCommunity(entitlements, {
    userId: account,
    communityKey: 'escola-de-pais',
    now: new Date(base - DAY),
    expiresAt: new Date(base + 300 * DAY),
  })
  const service = new AccessCheckService(entitlements, () => new Date(base), controls)
  const read = await service.executeQualified(account, ['estudio-completo'])
  // Sem fonte do Estúdio Completo, a regra do editor nega e a sala não abre (`editor_rights`).
  expect(Object.hasOwn(read.coverage, 'estudio-completo')).toBe(false)
  // Com a fonte da família e a dos pais juntas, só a do Estúdio conta para o fim do direito.
  grantCommunity(entitlements, {
    userId: account,
    communityKey: 'estudio-completo',
    now: new Date(base - DAY),
    expiresAt: new Date(base + 30 * DAY),
  })
  const both = await service.executeQualified(account, ['estudio-completo'])
  expect(both.coverage['estudio-completo']?.getTime()).toBe(base + 30 * DAY)
})

test('adulto só com o pacote da Família: o fim é o do pacote, não a janela da prova (~2 s)', async () => {
  const account = randomUUID()
  const familyId = randomUUID()
  const packageEnd = base + 30 * DAY
  const service = new AccessCheckService(
    { listActiveByUser: async () => [] },
    () => new Date(base),
    controls,
    undefined,
    {
      authority: {
        async adultCommunityScope(accountId: string) {
          return {
            op: 'adult_community_scope' as const,
            accountId,
            familyIds: [familyId],
            checkedAt: new Date(base).toISOString(),
            validUntil: new Date(base + 2000).toISOString(),
          }
        },
      },
      reader: {
        async read(window, work) {
          window.assertCurrent()
          return work({
            access: {
              executeQualified: async () => {
                throw new Error('consulta inesperada')
              },
            },
            controls: {
              forChild: async () => {
                throw new Error('perfil inesperado')
              },
            },
            async adultCommunityUntil(ids: string[]) {
              expect(ids).toEqual([familyId])
              return packageEnd
            },
          })
        },
      },
    },
  )
  const ref = 'adult-estudio-completo'
  const read = await service.executeQualified(account, [ref], undefined, { adultTools: true })
  expect(read.access.communities).toEqual([ref])
  // A resposta vale até a prova da família; a cobertura (o fim da sala) é o do pacote.
  expect(read.nextChangeAt?.getTime()).toBe(base + 2000)
  expect(read.coverage[ref]?.getTime()).toBe(packageEnd)
})
