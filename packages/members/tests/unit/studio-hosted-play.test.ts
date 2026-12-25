import { describe, expect, test } from 'bun:test'
import { HostedPlayDecisionSchema } from '@sistemazero/core/multiplayer/hosted-play'
import { Elysia } from 'elysia'
import {
  HostedPlayService,
  HostedPlayUnavailableError,
} from '../../src/application/studio/hosted-play.service'
import type { GrantEvidence } from '../../src/domain/access-rights/access-facts'
import type { EntitlementState } from '../../src/domain/entitlement/entitlement.aggregate'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import {
  HOSTED_PLAY_PATH,
  studioHostedPlayRoutes,
} from '../../src/interfaces/http/routes/studio-hosted-play.routes'
import { silentLogger } from '../fakes/in-memory'

const playId = '11111111-1111-4111-8111-111111111111'
const child = '22222222-2222-4222-8222-222222222222'
const family = '33333333-3333-4333-8333-333333333333'
const adult = '44444444-4444-4444-8444-444444444444'
const revision = 'a'.repeat(64)
const NOW = new Date('2027-06-01T12:00:00.000Z')

function entitlement(over: Partial<EntitlementState> = {}): { toSnapshot(): EntitlementState } {
  const state: EntitlementState = {
    id: crypto.randomUUID(),
    version: 1,
    userId: family,
    productId: 'p',
    productKind: 'course',
    accessType: 'course',
    courseRef: 'estudio-completo',
    offerId: null,
    snapshot: {
      offerId: 'o',
      offerSlug: 'o',
      productId: 'p',
      sku: 's',
      name: 'n',
      kind: 'course',
      accessType: 'course',
      courseRef: 'estudio-completo',
      fulfillment: null,
      resolvedAt: '2025-01-01T00:00:00.000Z',
    },
    status: 'active',
    sourceKind: 'payment',
    sourceId: 'pay',
    subscriptionId: null,
    grantedAt: new Date('2025-01-01T00:00:00.000Z'),
    expiresAt: null,
    revokedAt: null,
    idempotencyKey: crypto.randomUUID(),
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    updatedAt: new Date('2025-01-01T00:00:00.000Z'),
    ...over,
  }
  return { toSnapshot: () => ({ ...state }) }
}

function setup(
  options: {
    visible?: boolean
    authorId?: string
    authorAccountId?: string | null
    hubDown?: boolean
    registry?: { userId: string; accountId: string }[] | 'down'
    entitlements?: { toSnapshot(): EntitlementState }[]
    evidence?: GrantEvidence[]
    rule?: 'enforced' | 'observed'
    /** MP-11: as famílias do adulto agora (Auth) e os períodos do pacote de cada uma. */
    adultFamilies?: readonly string[] | 'down'
    familyPackage?: { startsAt: string; endsAt: string | null }[]
  } = {},
) {
  const calls = {
    hub: 0,
    entitlements: [] as string[],
    evidence: [] as string[],
    families: [] as string[],
    packages: [] as string[][],
  }
  const service = new HostedPlayService({
    hub: {
      async checkPlay() {
        calls.hub++
        if (options.hubDown) return null
        return options.visible === false
          ? { visible: false, authorId: null, authorAccountId: null }
          : {
              visible: true,
              authorId: options.authorId ?? child,
              authorAccountId: options.authorAccountId ?? null,
            }
      },
    },
    kidsRegistry: {
      async owners() {
        if (options.registry === 'down') throw new Error('registro fora')
        return options.registry ?? [{ userId: child, accountId: family }]
      },
    },
    entitlements: {
      async listByUserId(userId) {
        calls.entitlements.push(userId)
        return options.entitlements ?? []
      },
    },
    profileEvidence: async (profileId) => {
      calls.evidence.push(profileId)
      return options.evidence ?? []
    },
    adultFamilyPackage: {
      async familiesOf(accountId) {
        calls.families.push(accountId)
        if (options.adultFamilies === 'down') throw new Error('Auth fora')
        return options.adultFamilies ?? []
      },
      async intervals(familyIds) {
        calls.packages.push([...familyIds])
        return (options.familyPackage ?? []).map((period, n) => ({
          ...period,
          sourceId: `family-package:${n}`,
          sourceVersion: 1,
          benefits: { singlePlayer: true, multiplayer: false },
        }))
      },
    },
    clock: () => NOW,
    rule: options.rule ?? 'enforced',
  })
  return { service, calls }
}

const request = (over: Record<string, unknown> = {}) => ({
  version: 1,
  playId,
  audience: 'kids',
  revision,
  surface: 'play',
  ...over,
})

describe('MP-26: casos negativos primeiro', () => {
  test('Hub fora do ar não vira "pode jogar"', async () => {
    const { service } = setup({ hubDown: true })
    await expect(service.decide(request())).rejects.toBeInstanceOf(HostedPlayUnavailableError)
  })

  test('registro dos perfis fora do ar também não', async () => {
    const { service } = setup({ registry: 'down' })
    await expect(service.decide(request())).rejects.toBeInstanceOf(HostedPlayUnavailableError)
  })

  test('jogo fora do Mural: indisponível, sem dono, sem capacidade', async () => {
    const { service, calls } = setup({ visible: false })
    const decision = await service.decide(request())
    expect(decision).toMatchObject({
      allowed: false,
      displayState: 'unavailable',
      binding: null,
      artifactAccess: null,
    })
    expect(calls.entitlements).toEqual([])
  })

  test('passou de T + 12 meses: guardado, sem capacidade de artefato', async () => {
    const { service } = setup({
      entitlements: [entitlement({ expiresAt: new Date('2026-05-01T00:00:00.000Z') })],
    })
    const decision = HostedPlayDecisionSchema.parse(await service.decide(request()))
    expect(decision.allowed).toBe(false)
    expect(decision.displayState).toBe('dormant')
    expect(decision.artifactAccess).toBeNull()
    expect(decision.execution).toMatchObject({
      state: 'dormant',
      rule: 'enforced',
      rightsEnd: '2026-05-01T00:00:00.000Z',
      singlePlayerEnd: '2027-05-01T00:00:00.000Z',
    })
    expect(decision.binding).toMatchObject({ accountId: family, ownership: 'verified' })
  })

  test('matrícula revogada vale só até a revogação', async () => {
    const { service } = setup({
      entitlements: [
        entitlement({
          status: 'revoked',
          expiresAt: new Date('2030-01-01T00:00:00.000Z'),
          revokedAt: new Date('2026-04-01T00:00:00.000Z'),
          updatedAt: new Date('2026-04-01T00:00:00.000Z'),
        }),
      ],
    })
    const decision = await service.decide(request())
    expect(decision.displayState).toBe('dormant')
    expect(decision.execution?.rightsEnd).toBe('2026-04-01T00:00:00.000Z')
  })

  test('assinatura vencida sem fim calculado acaba quando foi marcada vencida', async () => {
    const { service } = setup({
      entitlements: [
        entitlement({ status: 'expired', updatedAt: new Date('2026-03-01T00:00:00.000Z') }),
      ],
    })
    expect((await service.decide(request())).displayState).toBe('dormant')
  })

  test('matrícula pendente não conta como fonte', async () => {
    const { service } = setup({ entitlements: [entitlement({ status: 'pending' })] })
    const decision = await service.decide(request())
    expect(decision.allowed).toBe(true)
    expect(decision.execution?.state).toBe('ambiguous')
  })

  test('conta do post diferente do registro: dono não comprovado, sem prazo inventado', async () => {
    const { service, calls } = setup({
      authorAccountId: adult,
      entitlements: [entitlement({ expiresAt: new Date('2025-02-01T00:00:00.000Z') })],
    })
    const decision = await service.decide(request())
    expect(decision.allowed).toBe(true)
    expect(decision.binding).toMatchObject({ ownership: 'unresolved' })
    expect(decision.execution).toMatchObject({
      state: 'ambiguous',
      rightsEnd: null,
      singlePlayerEnd: null,
    })
    // Sem dono comprovado, nenhuma fonte de ninguém é lida.
    expect(calls.entitlements).toEqual([])
  })

  test('perfil fora do registro: ambíguo', async () => {
    const { service } = setup({ registry: [] })
    expect((await service.decide(request())).execution?.state).toBe('ambiguous')
  })
})

describe('MP-26: jogo no ar', () => {
  test('fonte vigente: capacidade curta e presa à revisão exata', async () => {
    const { service } = setup({ entitlements: [entitlement()] })
    const decision = await service.decide(request())
    expect(decision).toMatchObject({ allowed: true, displayState: 'playable' })
    expect(decision.execution?.state).toBe('covered')
    expect(decision.artifactAccess?.revision).toBe(revision)
    const expires = decision.artifactAccess?.expiresAt ?? 0
    expect(expires - NOW.getTime()).toBeLessThanOrEqual(30_000)
    expect(expires).toBeLessThanOrEqual(Date.parse(decision.execution?.recheckAt ?? ''))
  })

  test('primeiro retrato sem revisão: joga, mas sem capacidade de artefato', async () => {
    const { service } = setup({ entitlements: [entitlement()] })
    const decision = await service.decide(request({ revision: null }))
    expect(decision.allowed).toBe(true)
    expect(decision.artifactAccess).toBeNull()
  })

  test('na cauda dos 12 meses o jogo continua', async () => {
    const { service } = setup({
      entitlements: [entitlement({ expiresAt: new Date('2027-01-01T00:00:00.000Z') })],
    })
    const decision = await service.decide(request())
    expect(decision.allowed).toBe(true)
    expect(decision.execution).toMatchObject({
      state: 'tail',
      singlePlayerEnd: '2028-01-01T00:00:00.000Z',
    })
  })

  test('renovar acorda o mesmo jogo, no mesmo endereço', async () => {
    const { service } = setup({
      entitlements: [
        entitlement({ expiresAt: new Date('2025-06-01T00:00:00.000Z') }),
        entitlement({
          grantedAt: new Date('2027-05-30T00:00:00.000Z'),
          expiresAt: new Date('2028-05-30T00:00:00.000Z'),
        }),
      ],
    })
    const decision = await service.decide(request())
    expect(decision.allowed).toBe(true)
    expect(decision.binding).toMatchObject({ playId, revision })
    expect(decision.execution?.state).toBe('covered')
  })

  test('licença confirmada do perfil (modelo novo) cobre a criança', async () => {
    const grantId = crypto.randomUUID()
    const evidence = {
      grant: {
        id: grantId,
        beneficiary: { kind: 'profile', profileId: child },
        source: { kind: 'manual', id: crypto.randomUUID() },
        resource: { kind: 'free_tool', tool: 'studio' },
        actions: ['start', 'edit'],
        startsAt: '2027-01-01T00:00:00.000Z',
        endsAt: '2027-12-01T00:00:00.000Z',
        policyVersion: 1,
        status: 'active',
      },
      allocation: null,
      source: { kind: 'manual', id: crypto.randomUUID(), state: 'confirmed' },
    } as unknown as GrantEvidence
    const { service, calls } = setup({ evidence: [evidence] })
    const decision = await service.decide(request())
    expect(calls.evidence).toEqual([child])
    expect(decision.execution).toMatchObject({
      state: 'covered',
      rightsEnd: '2027-12-01T00:00:00.000Z',
    })
    const unconfirmed = setup({
      evidence: [
        { ...evidence, source: { ...evidence.source, state: 'unknown' } } as GrantEvidence,
      ],
    })
    expect((await unconfirmed.service.decide(request())).execution?.state).toBe('ambiguous')
  })

  test('regra observada (fora da staging): o jogo segue aberto e a resposta diz o que aconteceria', async () => {
    const { service } = setup({
      rule: 'observed',
      entitlements: [entitlement({ expiresAt: new Date('2026-05-01T00:00:00.000Z') })],
    })
    const decision = await service.decide(request())
    expect(decision.allowed).toBe(true)
    expect(decision.execution).toMatchObject({ state: 'dormant', rule: 'observed' })
  })

  test('adulto: o perfil é a própria conta; post antigo sem conta guardada continua comprovado', async () => {
    const { service, calls } = setup({
      authorId: adult,
      entitlements: [entitlement({ userId: adult, courseRef: 'adult-estudio-completo' })],
    })
    const decision = await service.decide(request({ audience: 'adult' }))
    expect(decision.binding).toMatchObject({ accountId: adult, ownership: 'verified' })
    expect(calls.entitlements).toEqual([adult])
    expect(calls.evidence).toEqual([])
  })
})

describe('MP-10 (Passo 2): autoria pelo sujeito tipado', () => {
  test('post adulto com o id de um perfil infantil não vira dono (nenhuma fonte é lida)', async () => {
    const { service, calls } = setup({
      authorId: child,
      entitlements: [entitlement({ userId: child, courseRef: 'adult-estudio-completo' })],
    })
    const decision = await service.decide(request({ audience: 'adult' }))
    expect(decision.binding).toMatchObject({ authorId: child, ownership: 'unresolved' })
    expect(decision.execution).toMatchObject({ state: 'ambiguous', rightsEnd: null })
    expect(calls.entitlements).toEqual([])
    expect(
      (await service.publicationAuthor({ publicationId: playId, audience: 'adult' })).accountId,
    ).toBeNull()
  })

  test('o registro fora do ar também não comprova o post adulto', async () => {
    const { service } = setup({ authorId: adult, registry: 'down' })
    await expect(service.decide(request({ audience: 'adult' }))).rejects.toBeInstanceOf(
      HostedPlayUnavailableError,
    )
  })

  test('criança que muda de família conserva a autoria; a cobertura é a da família de agora', async () => {
    // O post guarda a conta que criou o perfil (instantâneo imutável, a mesma do registro). A
    // família nova cobre a criança pela vaga do pacote dela (alocação ao perfil).
    const newFamily = crypto.randomUUID()
    const seat = {
      grant: {
        id: crypto.randomUUID(),
        beneficiary: { kind: 'family', familyId: newFamily },
        source: { kind: 'purchase', id: crypto.randomUUID(), version: 1 },
        resource: { kind: 'free_tool', tool: 'studio' },
        actions: ['start', 'edit'],
        startsAt: '2027-05-01T00:00:00.000Z',
        endsAt: '2027-07-01T00:00:00.000Z',
        policyVersion: 'purchase',
        status: 'active',
      },
      allocation: {
        startsAt: '2027-05-10T00:00:00.000Z',
        endsAt: null,
        version: 2,
      },
      source: { kind: 'purchase', id: crypto.randomUUID(), state: 'confirmed' },
    } as unknown as GrantEvidence
    const { service, calls } = setup({ authorAccountId: family, evidence: [seat] })
    const decision = await service.decide(request())
    expect(decision.binding).toMatchObject({
      authorId: child,
      accountId: family,
      ownership: 'verified',
    })
    expect(decision.execution).toMatchObject({
      state: 'covered',
      rightsEnd: '2027-07-01T00:00:00.000Z',
    })
    expect(calls.evidence).toEqual([child])
  })
})

describe('MP-11 (Passo 2): T por escopo da publicação', () => {
  test('matrícula de outro curso da conta não entra no T do jogo do Estúdio', async () => {
    const { service } = setup({
      entitlements: [
        entitlement({ courseRef: 'curso-de-matematica' }),
        entitlement({ accessType: 'all_kids_courses', courseRef: null }),
      ],
    })
    expect((await service.decide(request())).execution?.state).toBe('ambiguous')
  })

  test('a licença de outra coisa do perfil (biblioteca, curso) não entra no T', async () => {
    const other = {
      grant: {
        id: crypto.randomUUID(),
        beneficiary: { kind: 'profile', profileId: child },
        source: { kind: 'manual', id: crypto.randomUUID(), version: 1 },
        resource: { kind: 'course', courseId: crypto.randomUUID() },
        actions: ['read', 'start'],
        startsAt: '2027-01-01T00:00:00.000Z',
        endsAt: '2030-01-01T00:00:00.000Z',
        policyVersion: 'manual',
        status: 'active',
      },
      allocation: null,
      source: { kind: 'manual', id: crypto.randomUUID(), state: 'confirmed' },
    } as unknown as GrantEvidence
    const { service } = setup({ evidence: [other] })
    expect((await service.decide(request())).execution?.state).toBe('ambiguous')
  })

  test('a matrícula do Estúdio da criança no adulto não cobre o jogo adulto (e vice-versa)', async () => {
    const adultPlay = setup({
      authorId: adult,
      entitlements: [entitlement({ userId: adult, courseRef: 'estudio-completo' })],
    })
    expect((await adultPlay.service.decide(request({ audience: 'adult' }))).execution?.state).toBe(
      'ambiguous',
    )
    const kidsPlay = setup({ entitlements: [entitlement({ courseRef: 'adult-estudio-completo' })] })
    expect((await kidsPlay.service.decide(request())).execution?.state).toBe('ambiguous')
  })

  test('adulto coberto só pelo pacote da Família: o pacote entra no T', async () => {
    const familyId = crypto.randomUUID()
    const { service, calls } = setup({
      authorId: adult,
      adultFamilies: [familyId],
      familyPackage: [{ startsAt: '2027-01-01T00:00:00.000Z', endsAt: '2027-08-01T00:00:00.000Z' }],
    })
    const decision = await service.decide(request({ audience: 'adult' }))
    expect(decision.execution).toMatchObject({
      state: 'covered',
      rightsEnd: '2027-08-01T00:00:00.000Z',
    })
    expect(calls.families).toEqual([adult])
    expect(calls.packages).toEqual([[familyId]])
  })

  test('pacote da Família encerrado: o jogo adulto segue até T + 12 meses e adormece depois', async () => {
    const familyId = crypto.randomUUID()
    const tail = setup({
      authorId: adult,
      adultFamilies: [familyId],
      familyPackage: [{ startsAt: '2026-01-01T00:00:00.000Z', endsAt: '2027-02-01T00:00:00.000Z' }],
    })
    expect((await tail.service.decide(request({ audience: 'adult' }))).execution).toMatchObject({
      state: 'tail',
      rightsEnd: '2027-02-01T00:00:00.000Z',
      singlePlayerEnd: '2028-02-01T00:00:00.000Z',
    })
    const dormant = setup({
      authorId: adult,
      adultFamilies: [familyId],
      familyPackage: [{ startsAt: '2025-01-01T00:00:00.000Z', endsAt: '2026-05-01T00:00:00.000Z' }],
    })
    expect((await dormant.service.decide(request({ audience: 'adult' }))).displayState).toBe(
      'dormant',
    )
  })

  test('o Auth fora do ar ao ler as famílias do adulto não vira "sem fonte"', async () => {
    const { service } = setup({ authorId: adult, adultFamilies: 'down' })
    await expect(service.decide(request({ audience: 'adult' }))).rejects.toBeInstanceOf(
      HostedPlayUnavailableError,
    )
  })

  test('a criança não lê o pacote do adulto (a vaga dela vem da alocação ao perfil)', async () => {
    const { service, calls } = setup({ entitlements: [entitlement()] })
    await service.decide(request())
    expect(calls.families).toEqual([])
  })
})

describe('MP-27: o autor da publicação para a sala', () => {
  test('visível e comprovado', async () => {
    const { service } = setup()
    expect(await service.publicationAuthor({ publicationId: playId, audience: 'kids' })).toEqual({
      visible: true,
      authorId: child,
      accountId: family,
    })
  })
  test('dono não comprovado vai sem conta (a sala não abre)', async () => {
    const { service } = setup({ authorAccountId: adult })
    expect(
      (await service.publicationAuthor({ publicationId: playId, audience: 'kids' })).accountId,
    ).toBeNull()
  })
  test('fora do Mural', async () => {
    const { service } = setup({ visible: false })
    expect(await service.publicationAuthor({ publicationId: playId, audience: 'kids' })).toEqual({
      visible: false,
      authorId: null,
      accountId: null,
    })
  })
})

describe('rota HTTP', () => {
  test('só o member-shell com o token interno; corpo estrito; indisponível vira 503', async () => {
    const { service } = setup({ entitlements: [entitlement()] })
    const app = (svc?: HostedPlayService) =>
      new Elysia()
        .onError(({ code, error, set }) => {
          const response = buildErrorResponse({ code, error, logger: silentLogger })
          set.status = response.status
          return response.body
        })
        .use(studioHostedPlayRoutes({ service: svc, internalToken: 'internal-test-token' }))
    const call = (
      body: unknown,
      headers: Record<string, string>,
      svc: HostedPlayService | null = service,
    ) =>
      app(svc ?? undefined).handle(
        new Request(`http://localhost${HOSTED_PLAY_PATH}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body: JSON.stringify(body),
        }),
      )
    const trusted = { 'x-internal-token': 'internal-test-token', 'x-consumer-id': 'member-shell' }
    const refused: Record<string, string>[] = [
      {},
      { 'x-auth-user-id': child },
      { ...trusted, 'x-internal-token': 'errado' },
      { ...trusted, 'x-consumer-id': 'hub' },
    ]
    for (const headers of refused) expect((await call(request(), headers)).status).toBe(401)
    const ok = await call(request(), trusted)
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(HostedPlayDecisionSchema.parse(await ok.json()).allowed).toBe(true)
    expect((await call(request({ extra: true }), trusted)).status).toBe(400)
    // Sem o serviço configurado: indisponível, nunca "pode jogar".
    expect((await call(request(), trusted, null)).status).toBe(503)
    const down = setup({ hubDown: true }).service
    expect((await call(request(), trusted, down)).status).toBe(503)
  })
})

describe('rota privada do autor da publicação (MP-27)', () => {
  test('só com o token do Multiplayer, sem identidade de fora; sem o serviço, 404', async () => {
    const { multiplayerHostingRoutes } = await import(
      '../../src/interfaces/http/routes/multiplayer-hosting.routes'
    )
    const { PUBLICATION_AUTHOR_PATH } = await import('@sistemazero/core/multiplayer/hosted-play')
    const { service } = setup()
    const app = (withAuthor: boolean) =>
      new Elysia()
        .onError(({ code, error, set }) => {
          const response = buildErrorResponse({ code, error, logger: silentLogger })
          set.status = response.status
          return response.body
        })
        .use(
          multiplayerHostingRoutes({
            service: { decide: async () => ({ allowed: false, reason: 'session' }) },
            token: 'mp-token',
            ...(withAuthor ? { publicationAuthor: service } : {}),
          }),
        )
    const call = (headers: Record<string, string>, withAuthor = true, body: unknown = null) =>
      app(withAuthor).handle(
        new Request(`http://localhost${PUBLICATION_AUTHOR_PATH}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body: JSON.stringify(body ?? { publicationId: playId, audience: 'kids' }),
        }),
      )
    const token = { 'x-multiplayer-hosting-token': 'mp-token' }
    expect((await call({})).status).toBe(401)
    expect((await call({ ...token, 'x-auth-user-id': child })).status).toBe(401)
    const ok = await call(token)
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ visible: true, authorId: child, accountId: family })
    expect((await call(token, false)).status).toBe(404)
    expect(
      (await call(token, true, { publicationId: playId, audience: 'kids', x: 1 })).status,
    ).toBe(400)
  })
})
