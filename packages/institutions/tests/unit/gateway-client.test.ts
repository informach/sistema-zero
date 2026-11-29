import { describe, expect, test } from 'bun:test'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import {
  createInstitutionsGatewayClient,
  createNullInstitutionsGateway,
} from '../../src/infrastructure/gateways/gateway.client'

const SECRET = 'segredo-hmac-de-teste-institutions'
const USER = '22222222-2222-4222-8222-222222222222'
const INSTITUTION = '33333333-3333-4333-8333-333333333333'

interface Captured {
  url: string
  headers: Record<string, string>
  body: string
}

function cliente(
  responder: (init: RequestInit) => Promise<Response> = async () =>
    Response.json({}, { status: 201 }),
) {
  const pedidos: Captured[] = []
  const client = createInstitutionsGatewayClient({
    baseUrl: 'http://api-gateway.local:8080/',
    hmacSecret: SECRET,
    timeoutMs: 50,
    fetchImpl: (async (url: string, init: RequestInit) => {
      pedidos.push({
        url,
        headers: init.headers as Record<string, string>,
        body: String(init.body),
      })
      return responder(init)
    }) as unknown as typeof fetch,
  })
  return { client, pedidos }
}

/** A assinatura confere como a borda confere: método, caminho, chave e corpo. */
function assinaturaValida(pedido: Captured, idempotencyKey?: string): boolean {
  const path = new URL(pedido.url).pathname
  return verifyHmacSignature({
    secret: SECRET,
    body: canonicalHmacMessage({ method: 'POST', path, idempotencyKey, body: pedido.body }),
    signatureHeader: pedido.headers['x-signature'],
    nowSeconds: Math.floor(Date.now() / 1000),
    toleranceSeconds: 300,
  }).valid
}

describe('protocolo de identidade versionado pela borda', () => {
  const command = {
    sourceRef: `invitation:${INSTITUTION}:${USER}`,
    version: 1,
    state: 'prepared' as const,
    scope: {
      subjectId: USER,
      subjectKind: 'account' as const,
      institutionId: INSTITUTION,
      institutionKind: 'escola' as const,
      role: 'professor' as const,
      grade: null,
    },
  }

  test('envia fonte, versão e preparo no corpo assinado, sem criar acesso antecipado', async () => {
    const { client, pedidos } = cliente(async () =>
      Response.json({
        sourceRef: command.sourceRef,
        version: 1,
        state: 'prepared',
        linkId: USER,
        active: false,
      }),
    )
    expect((await client.applyIdentitySource(command)).status).toBe(200)
    expect(pedidos[0]?.url).toBe(
      'http://api-gateway.local:8080/auth/internal/institution-link-sources/apply',
    )
    expect(JSON.parse(pedidos[0]!.body)).toEqual(command)
    expect(pedidos[0]?.headers['x-consumer-id']).toBe('institutions')
    expect(assinaturaValida(pedidos[0]!)).toBe(true)
  })

  test('tombstone usa a mesma origem e leva a versão maior na assinatura', async () => {
    const { client, pedidos } = cliente()
    await client.applyIdentitySource({ ...command, version: 3, state: 'ended' })
    expect(JSON.parse(pedidos[0]!.body)).toMatchObject({
      sourceRef: command.sourceRef,
      version: 3,
      state: 'ended',
    })
    expect(assinaturaValida(pedidos[0]!)).toBe(true)
  })

  test('rede e timeout viram falha explícita, sem lançar e perder a fila', async () => {
    const rede = cliente(async () => {
      throw new TypeError('connection refused')
    })
    expect((await rede.client.applyIdentitySource(command)).status).toBe(502)
    const lento = cliente(
      (init) =>
        new Promise<Response>((_, reject) => {
          init.signal?.addEventListener('abort', () => reject(init.signal?.reason))
        }),
    )
    expect((await lento.client.applyIdentitySource(command)).status).toBe(504)
    expect((await createNullInstitutionsGateway().applyIdentitySource(command)).status).toBe(502)
  })

  test('perfil do aluno mantém referência estável e ano no escopo', async () => {
    const { client, pedidos } = cliente()
    const student = {
      ...command,
      sourceRef: `enrollment:${INSTITUTION}:${USER}`,
      scope: {
        ...command.scope,
        subjectKind: 'profile' as const,
        role: 'aluno' as const,
        grade: 'ef4' as const,
      },
    }
    await client.applyIdentitySource(student)
    expect(JSON.parse(pedidos[0]!.body)).toEqual(student)
    expect(assinaturaValida(pedidos[0]!)).toBe(true)
  })

  test('perfil e propriedade seguem assinados como institutions', async () => {
    const { client, pedidos } = cliente()
    await client.profileOwnership({ accountId: USER, profileId: INSTITUTION })
    await client.createChildProfile({
      requestId: INSTITUTION,
      accountId: USER,
      name: 'Theo Lima',
      birthDate: '2017-04-10',
    })
    expect(new URL(pedidos[0]!.url).pathname).toBe('/auth/internal/profiles/ownership')
    expect(new URL(pedidos[1]!.url).pathname).toBe('/auth/internal/profiles')
    expect(assinaturaValida(pedidos[0]!)).toBe(true)
    expect(assinaturaValida(pedidos[1]!)).toBe(true)
  })

  test('e-mail mantém chave de idempotência dentro da assinatura', async () => {
    const { client, pedidos } = cliente()
    await client.sendEmail(
      {
        templateKey: 'institutions-staff-invite',
        recipient: { name: 'Paula', email: 'p@x.com' },
        variables: { instituicao: 'Escola', papel: 'Gestão', link: 'https://x/convite' },
      },
      'invite:abc:123',
    )
    expect(new URL(pedidos[0]!.url).pathname).toBe('/messaging/send')
    expect(assinaturaValida(pedidos[0]!, 'invite:abc:123')).toBe(true)
    expect(assinaturaValida(pedidos[0]!)).toBe(false)
  })
})

describe('lote 16: a cortesia no members e a checagem do vínculo', () => {
  const COURTESY = '66666666-6666-4666-8666-666666666666'
  const SOURCE = `institution:${INSTITUTION}:cortesia:${COURTESY}:2026-12`
  const DELIVERY = `institution-courtesy:${COURTESY}:2026-12`

  test('libera o mês no grant-manual com o x-delivery-id dentro da assinatura', async () => {
    const { client, pedidos } = cliente(async () => Response.json({ ok: true, granted: 9 }))
    const res = await client.grantCourtesy({
      accountId: USER,
      sourceId: SOURCE,
      expiresAt: '2027-01-03T03:00:00.000Z',
      deliveryId: DELIVERY,
    })
    expect(res.status).toBe(200)
    const [pedido] = pedidos
    expect(new URL(pedido?.url ?? '').pathname).toBe('/members/webhooks/grant-manual')
    expect(pedido?.headers['x-delivery-id']).toBe(DELIVERY)
    expect(pedido?.headers['x-consumer-id']).toBe('institutions')
    expect(JSON.parse(pedido?.body ?? '{}')).toEqual({
      mode: 'offer',
      userId: USER,
      offerRef: 'plano-familia-codigo-mensal',
      expiresAt: '2027-01-03T03:00:00.000Z',
      sourceId: SOURCE,
    })
    const confere = (deliveryId?: string) =>
      verifyHmacSignature({
        secret: SECRET,
        body: canonicalHmacMessage({
          method: 'POST',
          path: '/members/webhooks/grant-manual',
          deliveryId,
          body: pedido?.body ?? '',
        }),
        signatureHeader: pedido?.headers['x-signature'],
        nowSeconds: Math.floor(Date.now() / 1000),
        toleranceSeconds: 300,
      }).valid
    expect(confere(DELIVERY)).toBe(true)
    // Trocar o x-delivery-id quebraria a assinatura (o dedupe do members é coberto por ela).
    expect(confere()).toBe(false)
    expect(confere('outro')).toBe(false)
  })

  test('pergunta os pagantes pelo código ao members', async () => {
    const { client, pedidos } = cliente(async () => Response.json({ payers: [USER] }))
    const res = await client.codePlanPayers([USER, COURTESY])
    expect(res.body).toEqual({ payers: [USER] })
    const [pedido] = pedidos
    expect(new URL(pedido?.url ?? '').pathname).toBe('/members/internal/families/code-plan-payers')
    expect(JSON.parse(pedido?.body ?? '{}')).toEqual({ accountIds: [USER, COURTESY] })
    expect(pedido && assinaturaValida(pedido)).toBe(true)
  })

  test('a checagem do vínculo é um GET assinado sem a query no caminho', async () => {
    const metodos: string[] = []
    const { client, pedidos } = cliente(async (init) => {
      metodos.push(String(init.method))
      return Response.json({ active: true, links: [] })
    })
    await client.checkStaffLink({ userId: USER, institutionId: INSTITUTION, role: 'coordenacao' })
    const [pedido] = pedidos
    const url = new URL(pedido?.url ?? '')
    expect(metodos).toEqual(['GET'])
    expect(url.pathname).toBe('/auth/internal/institution-links/check')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      subjectId: USER,
      institutionId: INSTITUTION,
      role: 'coordenacao',
      subjectKind: 'account',
    })
    const assinatura = (path: string) =>
      verifyHmacSignature({
        secret: SECRET,
        body: canonicalHmacMessage({ method: 'GET', path, body: '' }),
        signatureHeader: pedido?.headers['x-signature'],
        nowSeconds: Math.floor(Date.now() / 1000),
        toleranceSeconds: 300,
      }).valid
    expect(assinatura('/auth/internal/institution-links/check')).toBe(true)
    expect(assinatura(`${url.pathname}${url.search}`)).toBe(false)
  })

  test('o cliente nulo responde 502 nos três', async () => {
    const nulo = createNullInstitutionsGateway()
    const grant = await nulo.grantCourtesy({
      accountId: USER,
      sourceId: SOURCE,
      expiresAt: '2027-01-03T03:00:00.000Z',
      deliveryId: DELIVERY,
    })
    expect(grant.status).toBe(502)
    expect((await nulo.codePlanPayers([USER])).status).toBe(502)
    const check = await nulo.checkStaffLink({
      userId: USER,
      institutionId: INSTITUTION,
      role: 'gestao',
    })
    expect(check.status).toBe(502)
  })
})

describe('lote 17: a sincronização do mural no hub', () => {
  const PROFILE = '77777777-7777-4777-8777-777777777777'
  const input = {
    kind: 'clinica' as const,
    name: 'Clínica Girassol',
    status: 'em_uso' as const,
    muralOn: true,
    participants: [PROFILE],
    version: 1_795_958_809_506,
  }

  test('é um PUT assinado como institutions, com o estado inteiro no corpo', async () => {
    const metodos: string[] = []
    const { client, pedidos } = cliente(async (init) => {
      metodos.push(String(init.method))
      return Response.json({ applied: true, spaceSlug: `mural-${INSTITUTION}` })
    })
    const res = await client.syncInstitutionWall(INSTITUTION, input)
    expect(res).toEqual({ status: 200, body: { applied: true, spaceSlug: `mural-${INSTITUTION}` } })
    const [pedido] = pedidos
    expect(metodos).toEqual(['PUT'])
    expect(new URL(pedido?.url ?? '').pathname).toBe(
      `/hub/internal/institution-walls/${INSTITUTION}`,
    )
    expect(pedido?.headers['x-consumer-id']).toBe('institutions')
    expect(JSON.parse(pedido?.body ?? '{}')).toEqual(input)
    const confere = (method: string) =>
      verifyHmacSignature({
        secret: SECRET,
        body: canonicalHmacMessage({
          method,
          path: `/hub/internal/institution-walls/${INSTITUTION}`,
          body: pedido?.body ?? '',
        }),
        signatureHeader: pedido?.headers['x-signature'],
        nowSeconds: Math.floor(Date.now() / 1000),
        toleranceSeconds: 300,
      }).valid
    expect(confere('PUT')).toBe(true)
    // O método entra na assinatura: o mesmo corpo num POST não confere.
    expect(confere('POST')).toBe(false)
  })

  test('a rede fora vira 502 e o cliente nulo responde 502', async () => {
    const { client } = cliente(async () => {
      throw new TypeError('rede fora')
    })
    expect((await client.syncInstitutionWall(INSTITUTION, input)).status).toBe(502)
    const nulo = createNullInstitutionsGateway()
    expect((await nulo.syncInstitutionWall(INSTITUTION, input)).status).toBe(502)
  })
})

describe('lote 18: os conjuntos e as evidências no members', () => {
  const SET = '44444444-4444-4444-8444-444444444444'
  const LESSON = '55555555-5555-4555-8555-555555555555'
  const PROFILE = '66666666-6666-4666-8666-666666666666'

  function confere(pedido: Captured | undefined, method: string, body: string): boolean {
    return verifyHmacSignature({
      secret: SECRET,
      body: canonicalHmacMessage({ method, path: new URL(pedido?.url ?? '').pathname, body }),
      signatureHeader: pedido?.headers['x-signature'],
      nowSeconds: Math.floor(Date.now() / 1000),
      toleranceSeconds: 300,
    }).valid
  }

  test('a lista e o conjunto são GET assinados como institutions, com o corpo vazio', async () => {
    const metodos: string[] = []
    const { client, pedidos } = cliente(async (init) => {
      metodos.push(String(init.method))
      return Response.json({ sets: [] })
    })
    expect(await client.lessonSets()).toEqual({ status: 200, body: { sets: [] } })
    await client.lessonSet(SET)
    expect(metodos).toEqual(['GET', 'GET'])
    expect(pedidos.map((p) => new URL(p.url).pathname)).toEqual([
      '/members/internal/lesson-sets',
      `/members/internal/lesson-sets/${SET}`,
    ])
    for (const pedido of pedidos) {
      expect(pedido.headers['x-consumer-id']).toBe('institutions')
      expect(new URL(pedido.url).search).toBe('')
      expect(confere(pedido, 'GET', '')).toBe(true)
    }
  })

  test('as evidências são um POST assinado com o corpo inteiro (o corte incluso)', async () => {
    const { client, pedidos } = cliente(async () =>
      Response.json({ until: '2026-09-03T03:00:00.000Z', lessons: [], profiles: [] }),
    )
    const input = {
      institutionId: INSTITUTION,
      lessonIds: [LESSON],
      profileIds: [PROFILE],
      until: '2026-09-03T03:00:00.000Z',
    }
    const res = await client.lessonEvidence(input)
    expect(res.status).toBe(200)
    const [pedido] = pedidos
    expect(new URL(pedido?.url ?? '').pathname).toBe('/members/internal/lesson-evidence')
    expect(JSON.parse(pedido?.body ?? '{}')).toEqual(input)
    expect(confere(pedido, 'POST', pedido?.body ?? '')).toBe(true)
  })

  test('a rede fora vira 502 e o cliente nulo responde 502 nas três', async () => {
    const { client } = cliente(async () => {
      throw new TypeError('rede fora')
    })
    expect((await client.lessonSets()).status).toBe(502)
    const nulo = createNullInstitutionsGateway()
    expect((await nulo.lessonSets()).status).toBe(502)
    expect((await nulo.lessonSet(SET)).status).toBe(502)
    const evidence = await nulo.lessonEvidence({
      institutionId: INSTITUTION,
      lessonIds: [LESSON],
      profileIds: [PROFILE],
      until: '2026-09-03T03:00:00.000Z',
    })
    expect(evidence.status).toBe(502)
  })
})

describe('lote 19: as idades, os postos e os campos novos das evidências', () => {
  const LESSON = '55555555-5555-4555-8555-555555555555'
  const PROFILE = '66666666-6666-4666-8666-666666666666'

  test('as idades no auth e os postos no members: POST assinados como institutions', async () => {
    const { client, pedidos } = cliente(async () => Response.json({ ok: true }))
    expect((await client.profileAges([PROFILE])).status).toBe(200)
    expect((await client.journeyLevels([PROFILE])).status).toBe(200)
    expect(pedidos.map((p) => new URL(p.url).pathname)).toEqual([
      '/auth/internal/profiles/ages',
      '/members/internal/journey-levels',
    ])
    for (const pedido of pedidos) {
      expect(JSON.parse(pedido.body)).toEqual({ profileIds: [PROFILE] })
      expect(pedido.headers['x-consumer-id']).toBe('institutions')
      expect(assinaturaValida(pedido)).toBe(true)
    }
  })

  test('as evidências levam `timelineSince` e `skillsSince` só quando vêm', async () => {
    const { client, pedidos } = cliente(async () => Response.json({}))
    const base = {
      institutionId: INSTITUTION,
      lessonIds: [LESSON],
      profileIds: [PROFILE],
      until: '2026-11-25T15:00:00.000Z',
    }
    await client.lessonEvidence(base)
    await client.lessonEvidence({
      ...base,
      timelineSince: '2026-11-23T03:00:00.000Z',
      skillsSince: '2026-11-01T03:00:00.000Z',
    })
    // Sem os campos, o corpo é o do lote 18, chave por chave.
    expect(Object.keys(JSON.parse(pedidos[0]?.body ?? '{}')).sort()).toEqual([
      'institutionId',
      'lessonIds',
      'profileIds',
      'until',
    ])
    expect(JSON.parse(pedidos[1]?.body ?? '{}')).toEqual({
      ...base,
      timelineSince: '2026-11-23T03:00:00.000Z',
      skillsSince: '2026-11-01T03:00:00.000Z',
    })
    for (const pedido of pedidos) expect(assinaturaValida(pedido)).toBe(true)
  })

  test('a rede fora vira 502 e o cliente nulo responde 502 nas duas', async () => {
    const { client } = cliente(async () => {
      throw new TypeError('rede fora')
    })
    expect((await client.profileAges([PROFILE])).status).toBe(502)
    const nulo = createNullInstitutionsGateway()
    expect((await nulo.profileAges([PROFILE])).status).toBe(502)
    expect((await nulo.journeyLevels([PROFILE])).status).toBe(502)
  })
})
