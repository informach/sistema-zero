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

describe('cliente da borda (consumidor institutions)', () => {
  test('grava o vínculo ativo da conta no auth, assinado como institutions', async () => {
    const { client, pedidos } = cliente()
    const res = await client.saveStaffLink({
      userId: USER,
      institutionId: INSTITUTION,
      institutionKind: 'escola',
      role: 'professor',
    })
    expect(res.status).toBe(201)
    const [pedido] = pedidos
    expect(pedido?.url).toBe('http://api-gateway.local:8080/auth/internal/institution-links')
    expect(pedido?.headers['x-consumer-id']).toBe('institutions')
    expect(JSON.parse(pedido?.body ?? '{}')).toEqual({
      subjectId: USER,
      subjectKind: 'account',
      institutionId: INSTITUTION,
      institutionKind: 'escola',
      role: 'professor',
      status: 'active',
    })
    expect(pedido && assinaturaValida(pedido)).toBe(true)
  })

  test('encerra o vínculo pelo id e manda o e-mail com a chave de idempotência', async () => {
    const { client, pedidos } = cliente()
    await client.endLink('aaaaaaaa-0000-4000-8000-000000000001')
    await client.sendEmail(
      {
        templateKey: 'institutions-staff-invite',
        recipient: { name: 'p@x.com', email: 'p@x.com' },
        variables: { instituicao: 'Escola', papel: 'Gestão', link: 'https://x/convite' },
      },
      'institutions-staff-invite:abc:123',
    )
    const [fim, email] = pedidos
    expect(new URL(fim?.url ?? '').pathname).toBe(
      '/auth/internal/institution-links/aaaaaaaa-0000-4000-8000-000000000001/end',
    )
    expect(fim && assinaturaValida(fim)).toBe(true)
    expect(new URL(email?.url ?? '').pathname).toBe('/messaging/send')
    expect(email?.headers['idempotency-key']).toBe('institutions-staff-invite:abc:123')
    expect(JSON.parse(email?.body ?? '{}')).toMatchObject({
      channel: 'email',
      templateKey: 'institutions-staff-invite',
    })
    expect(email && assinaturaValida(email, 'institutions-staff-invite:abc:123')).toBe(true)
    // Sem a chave na assinatura, a borda recusaria.
    expect(email && assinaturaValida(email)).toBe(false)
  })

  test('rede e tempo esgotado não lançam: viram 502 e 504', async () => {
    const rede = cliente(async () => {
      throw new TypeError('connection refused')
    })
    expect((await rede.client.endLink(USER)).status).toBe(502)
    // O fetch de verdade rejeita com o motivo do abort quando o tempo do cliente acaba.
    const lento = cliente(
      (init) =>
        new Promise<Response>((_, reject) => {
          init.signal?.addEventListener('abort', () => reject(init.signal?.reason))
        }),
    )
    expect((await lento.client.endLink(USER)).status).toBe(504)
  })

  test('o cliente nulo responde 502 em tudo', async () => {
    const nulo = createNullInstitutionsGateway()
    expect((await nulo.endLink(USER)).status).toBe(502)
    expect(
      (
        await nulo.saveStaffLink({
          userId: USER,
          institutionId: INSTITUTION,
          institutionKind: 'clinica',
          role: 'profissional',
        })
      ).status,
    ).toBe(502)
  })
})

describe('lote 14: perfis e o vínculo do aluno pela borda', () => {
  const PROFILE = '44444444-4444-4444-8444-444444444444'
  const ENROLLMENT = '55555555-5555-4555-8555-555555555555'

  test('confere o dono do perfil e cria o perfil da criança, assinados como institutions', async () => {
    const { client, pedidos } = cliente()
    await client.profileOwnership({ accountId: USER, profileId: PROFILE })
    await client.createChildProfile({
      requestId: ENROLLMENT,
      accountId: USER,
      name: 'Theo Lima',
      birthDate: '2017-04-10',
    })
    const [dono, perfil] = pedidos
    expect(new URL(dono?.url ?? '').pathname).toBe('/auth/internal/profiles/ownership')
    expect(JSON.parse(dono?.body ?? '{}')).toEqual({ accountId: USER, profileId: PROFILE })
    expect(dono && assinaturaValida(dono)).toBe(true)
    expect(new URL(perfil?.url ?? '').pathname).toBe('/auth/internal/profiles')
    expect(JSON.parse(perfil?.body ?? '{}')).toEqual({
      requestId: ENROLLMENT,
      accountId: USER,
      name: 'Theo Lima',
      birthDate: '2017-04-10',
    })
    expect(perfil?.headers['x-consumer-id']).toBe('institutions')
    expect(perfil && assinaturaValida(perfil)).toBe(true)
  })

  test('o vínculo do aluno: sujeito perfil, papel aluno, ano só quando vem', async () => {
    const { client, pedidos } = cliente()
    await client.saveStudentLink({
      profileId: PROFILE,
      institutionId: INSTITUTION,
      institutionKind: 'escola',
      grade: 'ef4',
    })
    await client.saveStudentLink({
      profileId: PROFILE,
      institutionId: INSTITUTION,
      institutionKind: 'clinica',
      grade: null,
    })
    const [escola, clinica] = pedidos
    expect(new URL(escola?.url ?? '').pathname).toBe('/auth/internal/institution-links')
    expect(JSON.parse(escola?.body ?? '{}')).toEqual({
      subjectId: PROFILE,
      subjectKind: 'profile',
      institutionId: INSTITUTION,
      institutionKind: 'escola',
      role: 'aluno',
      status: 'active',
      grade: 'ef4',
    })
    expect(JSON.parse(clinica?.body ?? '{}')).not.toHaveProperty('grade')
    expect(clinica && assinaturaValida(clinica)).toBe(true)
  })

  test('rede fora vira 502 e o cliente nulo responde 502 nos três', async () => {
    const rede = cliente(async () => {
      throw new TypeError('connection refused')
    })
    const dono = await rede.client.profileOwnership({ accountId: USER, profileId: PROFILE })
    expect(dono.status).toBe(502)
    const nulo = createNullInstitutionsGateway()
    expect((await nulo.profileOwnership({ accountId: USER, profileId: PROFILE })).status).toBe(502)
    const perfil = await nulo.createChildProfile({
      requestId: ENROLLMENT,
      accountId: USER,
      name: 'Theo',
      birthDate: null,
    })
    expect(perfil.status).toBe(502)
    const vinculo = await nulo.saveStudentLink({
      profileId: PROFILE,
      institutionId: INSTITUTION,
      institutionKind: 'parceira',
      grade: null,
    })
    expect(vinculo.status).toBe(502)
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
