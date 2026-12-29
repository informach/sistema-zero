import { describe, expect, test } from 'bun:test'
import { HOSTING_DECISIONS_TOKEN_HEADER } from '@sistemazero/core/multiplayer/hosting-decision'
import {
  HOSTING_RIGHTS_OPEN_DAYS,
  HOSTING_RIGHTS_PATH,
  HOSTING_RIGHTS_SAVE_DAYS,
  HostingRightsResponseSchema,
} from '@sistemazero/core/multiplayer/hosting-rights'
import { Elysia } from 'elysia'
import {
  HostedPlayService,
  HostedPlayUnavailableError,
} from '../../src/application/studio/hosted-play.service'
import { HostingRightsService } from '../../src/application/studio/hosting-rights.service'
import type { GrantEvidence } from '../../src/domain/access-rights/access-facts'
import { TRIAL_POLICY } from '../../src/domain/access-rights/family-trial'
import {
  STUDIO_CONSULT_CONTINUITY_MS,
  STUDIO_EDIT_CONTINUITY_MS,
} from '../../src/domain/creations/studio-work-continuity'
import type { EntitlementState } from '../../src/domain/entitlement/entitlement.aggregate'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { multiplayerHostingRoutes } from '../../src/interfaces/http/routes/multiplayer-hosting.routes'

/**
 * MP-47/48 (28/12/2026): o direito de abrir salas resolvido pelo Members para quem cuida (o cartão
 * das salas da criança no Família e o Admin): o prazo, a origem e, depois do fim, as carências.
 */

const CHILD = '22222222-2222-4222-8222-222222222222'
const FAMILY = '33333333-3333-4333-8333-333333333333'
const ADULT = '44444444-4444-4444-8444-444444444444'
const NOW = new Date('2027-06-01T12:00:00.000Z')
const DAY = 86_400_000
const TOKEN = 'mp47-hosting-rights-token-'.padEnd(48, 'r')

function entitlement(over: Partial<EntitlementState> = {}): { toSnapshot(): EntitlementState } {
  const state: EntitlementState = {
    id: crypto.randomUUID(),
    version: 1,
    userId: FAMILY,
    productId: 'p',
    productKind: 'course',
    accessType: 'community',
    courseRef: 'estudio-completo',
    offerId: null,
    snapshot: {
      offerId: 'o',
      offerSlug: 'o',
      productId: 'p',
      sku: 's',
      name: 'n',
      kind: 'course',
      accessType: 'community',
      courseRef: 'estudio-completo',
      fulfillment: null,
      resolvedAt: '2025-01-01T00:00:00.000Z',
    },
    status: 'active',
    sourceKind: 'subscription',
    sourceId: 'sub',
    subscriptionId: null,
    grantedAt: new Date('2027-01-01T00:00:00.000Z'),
    expiresAt: null,
    revokedAt: null,
    idempotencyKey: crypto.randomUUID(),
    createdAt: new Date('2027-01-01T00:00:00.000Z'),
    updatedAt: new Date('2027-01-01T00:00:00.000Z'),
    ...over,
  }
  return { toSnapshot: () => ({ ...state }) }
}

function grant(
  source: 'purchase' | 'institution_link' | 'scholarship' | 'manual' | 'legacy',
  endsAt: string | null,
  over: { policyVersion?: string | number } = {},
): GrantEvidence {
  return {
    grant: {
      id: crypto.randomUUID(),
      beneficiary: { kind: 'profile', profileId: CHILD },
      source: { kind: source, id: crypto.randomUUID(), version: 1 },
      resource: { kind: 'free_tool', tool: 'studio' },
      actions: ['start', 'edit'],
      startsAt: '2027-01-01T00:00:00.000Z',
      endsAt,
      policyVersion: over.policyVersion ?? 1,
      status: 'active',
    },
    allocation: null,
    source: { kind: source, id: crypto.randomUUID(), version: 1, state: 'confirmed' },
  } as unknown as GrantEvidence
}

function setup(
  options: {
    registry?: { userId: string; accountId: string | null }[] | 'down'
    entitlements?: { toSnapshot(): EntitlementState }[]
    evidence?: GrantEvidence[] | 'down'
    familyPackage?: { startsAt: string; endsAt: string | null }[]
    now?: Date
    /** MP-47 (29/12): os nomes guardados (`source_id` → primeiro nome) ou o banco fora. */
    inviters?: Record<string, string> | 'down'
  } = {},
) {
  const namesAsked: { userId: string; sourceIds: readonly string[] }[] = []
  const now = options.now ?? NOW
  const asked: string[] = []
  const hostedPlay = new HostedPlayService({
    hub: { checkPlay: async () => null },
    kidsRegistry: { owners: async () => [] },
    entitlements: {
      async listByUserId(userId) {
        asked.push(userId)
        return options.entitlements ?? []
      },
    },
    profileEvidence: async () => {
      if (options.evidence === 'down') throw new Error('licenças fora')
      return options.evidence ?? []
    },
    adultFamilyPackage: {
      familiesOf: async () => ['f'],
      intervals: async () =>
        (options.familyPackage ?? []).map((period, n) => ({
          ...period,
          sourceId: `family-package:${n}`,
          sourceVersion: 1,
          benefits: { singlePlayer: true, multiplayer: false },
        })),
    },
    clock: () => now,
    rule: 'enforced',
  })
  const service = new HostingRightsService({
    hostedPlay,
    kidsRegistry: {
      async owners() {
        if (options.registry === 'down') throw new Error('registro fora')
        return options.registry ?? [{ userId: CHILD, accountId: FAMILY }]
      },
    },
    inviters: {
      async firstNamesOf(userId, sourceIds) {
        namesAsked.push({ userId, sourceIds })
        if (options.inviters === 'down') throw new Error('banco fora')
        const names = options.inviters ?? {}
        return new Map(
          sourceIds.flatMap((id) => (names[id] ? [[id, names[id]] as [string, string]] : [])),
        )
      },
    },
    clock: () => now,
  })
  return { service, asked, namesAsked }
}

const kids = { audience: 'kids', profileId: CHILD }

describe('MP-47: o direito da criança, resolvido pelo Members', () => {
  test('as carências são as da continuidade do projeto (T + 30 salvar, T + 90 abrir)', () => {
    expect(STUDIO_EDIT_CONTINUITY_MS).toBe(HOSTING_RIGHTS_SAVE_DAYS * DAY)
    expect(STUDIO_CONSULT_CONTINUITY_MS).toBe(HOSTING_RIGHTS_OPEN_DAYS * DAY)
  })

  test('pelo plano da família, com o fim da vaga paga; sem fim, sem prazo', async () => {
    const paid = setup({ evidence: [grant('purchase', '2027-09-01T00:00:00.000Z')] })
    const answer = HostingRightsResponseSchema.parse(await paid.service.answer(kids))
    expect(answer).toEqual({
      audience: 'kids',
      profileId: CHILD,
      rights: { state: 'covered', accessEnd: '2027-09-01T00:00:00.000Z', sources: ['family-plan'] },
    })
    // A conta lida é a do registro (a família), nunca a de quem pergunta.
    expect(paid.asked).toEqual([FAMILY])
    const subscription = setup({ entitlements: [entitlement()] })
    expect((await subscription.service.answer(kids)).rights).toEqual({
      state: 'covered',
      accessEnd: null,
      sources: ['family-plan'],
    })
  })

  test('depois do fim: T, salvar até T + 30 e abrir até T + 90, com a fonte que acabou', async () => {
    const end = '2027-05-20T00:00:00.000Z'
    const { service } = setup({ evidence: [grant('purchase', end)] })
    expect((await service.answer(kids)).rights).toEqual({
      state: 'ended',
      endedAt: end,
      saveUntil: new Date(Date.parse(end) + 30 * DAY).toISOString(),
      openUntil: new Date(Date.parse(end) + 90 * DAY).toISOString(),
      sources: ['family-plan'],
    })
  })

  test('a origem de cada fonte: escola, convite, bolsa, equipe e a experiência do plano', async () => {
    const end = '2027-09-01T00:00:00.000Z'
    const sources = async (input: Parameters<typeof setup>[0]) => {
      const rights = (await setup(input).service.answer(kids)).rights
      return rights.state === 'covered' ? rights.sources : rights
    }
    expect(await sources({ evidence: [grant('institution_link', end)] })).toEqual(['school'])
    expect(await sources({ evidence: [grant('scholarship', end)] })).toEqual(['scholarship'])
    expect(await sources({ evidence: [grant('manual', end)] })).toEqual(['team'])
    expect(
      await sources({ evidence: [grant('manual', end, { policyVersion: TRIAL_POLICY })] }),
    ).toEqual(['family-plan'])
    expect(await sources({ evidence: [grant('legacy', end)] })).toEqual(['family-plan'])
    expect(
      await sources({
        entitlements: [entitlement({ sourceKind: 'manual', sourceId: 'scholarship:abc' })],
      }),
    ).toEqual(['invite'])
    expect(
      await sources({ entitlements: [entitlement({ sourceKind: 'manual', sourceId: 'manual' })] }),
    ).toEqual(['team'])
    // Duas fontes valendo agora: as duas, sem repetir.
    expect(
      await sources({
        entitlements: [entitlement(), entitlement()],
        evidence: [grant('institution_link', end)],
      }),
    ).toEqual(['family-plan', 'school'])
  })

  test('outra matéria da conta não é fonte; sem fonte nenhuma, nenhum prazo inventado', async () => {
    const other = setup({
      entitlements: [entitlement({ courseRef: 'matematica', accessType: 'course' })],
    })
    expect((await other.service.answer(kids)).rights).toEqual({ state: 'none' })
    const unregistered = setup({ registry: [] })
    expect((await unregistered.service.answer(kids)).rights).toEqual({ state: 'none' })
    expect(unregistered.asked).toEqual([])
  })

  test('registro ou licenças fora do ar: indisponível, nunca "sem fonte"', async () => {
    expect(
      await setup({ registry: 'down' })
        .service.answer(kids)
        .then(
          () => null,
          (error: unknown) => error,
        ),
    ).toBeInstanceOf(HostedPlayUnavailableError)
    expect(
      await setup({ evidence: 'down' })
        .service.answer(kids)
        .then(
          () => null,
          (error: unknown) => error,
        ),
    ).toBeInstanceOf(HostedPlayUnavailableError)
  })

  test('adulto: a própria conta e o pacote da família; um perfil infantil não vira conta adulta', async () => {
    const adult = setup({
      registry: [],
      familyPackage: [{ startsAt: '2027-01-01T00:00:00.000Z', endsAt: '2027-08-01T00:00:00.000Z' }],
    })
    expect((await adult.service.answer({ audience: 'adult', profileId: ADULT })).rights).toEqual({
      state: 'covered',
      accessEnd: '2027-08-01T00:00:00.000Z',
      sources: ['family-plan'],
    })
    expect(adult.asked).toEqual([ADULT])
    const child = setup({ entitlements: [entitlement()] })
    expect((await child.service.answer({ audience: 'adult', profileId: CHILD })).rights).toEqual({
      state: 'none',
    })
  })
})

describe('MP-47 (29/12): o primeiro nome de quem convidou', () => {
  const convite = (id: string, over: Partial<EntitlementState> = {}) =>
    entitlement({ sourceKind: 'manual', sourceId: `scholarship:${id}`, ...over })

  test('o convite que vale agora leva o nome guardado com a concessão', async () => {
    const { service, namesAsked } = setup({
      entitlements: [convite('r1', { expiresAt: new Date('2027-09-01T00:00:00.000Z') })],
      inviters: { 'scholarship:r1': 'Pedro' },
    })
    const answer = HostingRightsResponseSchema.parse(await service.answer(kids))
    expect(answer.rights).toEqual({
      state: 'covered',
      accessEnd: '2027-09-01T00:00:00.000Z',
      sources: ['invite'],
      inviterFirstName: 'Pedro',
    })
    // O nome é lido da conta que recebeu o presente (a família), pela origem do convite.
    expect(namesAsked).toEqual([{ userId: FAMILY, sourceIds: ['scholarship:r1'] }])
  })

  test('depois do fim, o nome do convite que acabou em T', async () => {
    const end = new Date('2027-05-20T00:00:00.000Z')
    const { service } = setup({
      entitlements: [convite('r1', { expiresAt: end })],
      inviters: { 'scholarship:r1': 'Ana' },
    })
    expect((await service.answer(kids)).rights).toEqual({
      state: 'ended',
      endedAt: end.toISOString(),
      saveUntil: new Date(end.getTime() + 30 * DAY).toISOString(),
      openUntil: new Date(end.getTime() + 90 * DAY).toISOString(),
      sources: ['invite'],
      inviterFirstName: 'Ana',
    })
  })

  test('concessão antiga sem nome, nome fora da régua ou sem convite: sem nome', async () => {
    const semNome = setup({ entitlements: [convite('r1')] })
    expect((await semNome.service.answer(kids)).rights).toEqual({
      state: 'covered',
      accessEnd: null,
      sources: ['invite'],
    })
    for (const ruim of ['', '   ', 'Pe\u0000dro', '\u202ePedro']) {
      const { service } = setup({
        entitlements: [convite('r1')],
        inviters: { 'scholarship:r1': ruim },
      })
      const rights = HostingRightsResponseSchema.parse(await service.answer(kids)).rights
      expect(rights.state === 'covered' && rights.inviterFirstName === undefined).toBe(true)
    }
    // Sem a fonte do convite, o nome nem é procurado.
    const plano = setup({ entitlements: [entitlement()], inviters: { 'scholarship:r1': 'Pedro' } })
    expect((await plano.service.answer(kids)).rights).toEqual({
      state: 'covered',
      accessEnd: null,
      sources: ['family-plan'],
    })
    expect(plano.namesAsked).toEqual([])
  })

  test('com dois convites, o do que vai mais longe; o que já acabou não conta', async () => {
    const { service } = setup({
      entitlements: [
        convite('velho', { expiresAt: new Date('2027-03-01T00:00:00.000Z') }),
        convite('curto', { expiresAt: new Date('2027-07-01T00:00:00.000Z') }),
        convite('longo', { expiresAt: new Date('2027-12-01T00:00:00.000Z') }),
      ],
      inviters: {
        'scholarship:velho': 'Rui',
        'scholarship:curto': 'Bia',
        'scholarship:longo': 'Leo',
      },
    })
    const rights = (await service.answer(kids)).rights
    expect(rights.state === 'covered' && rights.inviterFirstName).toBe('Leo')
  })

  test('os nomes fora do ar: indisponível, como as outras leituras', async () => {
    expect(
      await setup({ entitlements: [convite('r1')], inviters: 'down' })
        .service.answer(kids)
        .then(
          () => null,
          (error: unknown) => error,
        ),
    ).toBeInstanceOf(HostedPlayUnavailableError)
  })
})

describe('MP-47/48: a rota privada do direito', () => {
  function app(rights?: HostingRightsService) {
    return new Elysia()
      .onError(({ code, error, set }) => {
        const response = buildErrorResponse({
          code,
          error,
          logger: { debug() {}, info() {}, warn() {}, error() {} },
        })
        set.status = response.status
        return response.body
      })
      .use(
        multiplayerHostingRoutes({
          token: TOKEN,
          service: { decide: async () => ({ allowed: false, reason: 'session' }) },
          ...(rights ? { rights } : {}),
        }),
      )
  }
  const ask = (
    target: ReturnType<typeof app>,
    body: unknown,
    headers: Record<string, string> = {},
  ) =>
    target.handle(
      new Request(`http://members.test${HOSTING_RIGHTS_PATH}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          [HOSTING_DECISIONS_TOKEN_HEADER]: TOKEN,
          ...headers,
        },
        body: JSON.stringify(body),
      }),
    )

  test('com o token, o pedido conferido volta com o direito; fora do contrato, 400', async () => {
    const { service } = setup({ entitlements: [entitlement()] })
    const target = app(service)
    const ok = await ask(target, kids)
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(HostingRightsResponseSchema.parse(await ok.json()).rights.state).toBe('covered')
    expect((await ask(target, { audience: 'guest', profileId: CHILD })).status).toBe(400)
    expect((await ask(target, { ...kids, accountId: FAMILY })).status).toBe(400)
  })

  test('sem token, com identidade de fora, ou sem o serviço composto: nada é lido', async () => {
    const { service, asked } = setup({ entitlements: [entitlement()] })
    const target = app(service)
    expect((await ask(target, kids, { [HOSTING_DECISIONS_TOKEN_HEADER]: 'errado' })).status).toBe(
      401,
    )
    expect((await ask(target, kids, { 'x-auth-user-id': FAMILY })).status).toBe(401)
    expect(asked).toEqual([])
    expect((await ask(app(), kids)).status).toBe(404)
  })
})
