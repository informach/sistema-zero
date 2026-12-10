import { describe, expect, test } from 'bun:test'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import {
  createInstitutionsGatewayClient,
  createNullInstitutionsGateway,
  MEMBERS_READ_TIMEOUT_MS,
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

  test('a propriedade do perfil segue assinada como institutions (E1: criar o perfil saiu)', async () => {
    const { client, pedidos } = cliente()
    await client.profileOwnership({ accountId: USER, profileId: INSTITUTION })
    expect(new URL(pedidos[0]!.url).pathname).toBe('/auth/internal/profiles/ownership')
    expect(assinaturaValida(pedidos[0]!)).toBe(true)
    expect('createChildProfile' in client).toBe(false)
  })

  test('revisão do lote F: a guarda de quem acompanha vai ao Auth assinada, só com o pedido do core', async () => {
    const { client, pedidos } = cliente()
    const sessionId = '55555555-5555-4555-8555-555555555555'
    await client.guardianAuthorization({
      actor: { userId: USER, sessionId },
      profileId: INSTITUTION,
      permission: 'read_progress',
    })
    expect(new URL(pedidos[0]!.url).pathname).toBe('/auth/internal/guardian-authorization')
    expect(JSON.parse(pedidos[0]!.body)).toEqual({
      actor: { userId: USER, sessionId },
      profileId: INSTITUTION,
      permission: 'read_progress',
    })
    expect(assinaturaValida(pedidos[0]!)).toBe(true)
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

describe('lote 16: a checagem do vínculo (E1: a cortesia e os pagantes saíram)', () => {
  test('o cliente não fala mais com o grant-manual nem com os pagantes', () => {
    const { client } = cliente()
    for (const name of ['grantCourtesy', 'codePlanPayers', 'profileAges', 'journeyLevels'])
      expect(name in client).toBe(false)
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

  test('o cliente nulo responde 502 na checagem', async () => {
    const nulo = createNullInstitutionsGateway()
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

describe('E4: o conteúdo da atividade da escola e as tentativas no members', () => {
  const INSTITUTION = '77777777-7777-4777-8777-777777777777'
  const LESSON = '55555555-5555-4555-8555-555555555555'
  const ACTIVITY = '88888888-8888-4888-8888-888888888888'
  const PROFILE = '66666666-6666-4666-8666-666666666666'

  function confere(pedido: Captured | undefined, body: string): boolean {
    return verifyHmacSignature({
      secret: SECRET,
      body: canonicalHmacMessage({
        method: 'POST',
        path: new URL(pedido?.url ?? '').pathname,
        body,
      }),
      signatureHeader: pedido?.headers['x-signature'],
      nowSeconds: Math.floor(Date.now() / 1000),
      toleranceSeconds: 300,
    }).valid
  }

  test('a leitura do conteúdo e das tentativas são POST assinados como institutions, só com o fio', async () => {
    const { client, pedidos } = cliente(async () => Response.json({ content: null }))
    await client.resolveSchoolContent({ kind: 'jornada_aula', lessonId: LESSON })
    await client.resolveSchoolContent({ kind: 'biblioteca_atividade', activityId: ACTIVITY })
    await client.schoolAttempts({
      institutionId: INSTITUTION,
      assignmentId: ACTIVITY,
      profileIds: [PROFILE],
    })
    expect(pedidos.map((p) => new URL(p.url).pathname)).toEqual([
      '/members/internal/school-content/resolve',
      '/members/internal/school-content/resolve',
      '/members/internal/school-content/attempts',
    ])
    expect(pedidos.map((p) => JSON.parse(p.body ?? '{}'))).toEqual([
      { kind: 'jornada_aula', lessonId: LESSON },
      { kind: 'biblioteca_atividade', activityId: ACTIVITY },
      { institutionId: INSTITUTION, assignmentId: ACTIVITY, profileIds: [PROFILE] },
    ])
    for (const pedido of pedidos) {
      expect(pedido.headers['x-consumer-id']).toBe('institutions')
      expect(confere(pedido, pedido.body ?? '')).toBe(true)
    }
  })

  test('a rede fora vira 502 e o cliente nulo responde 502 nas duas', async () => {
    const { client } = cliente(async () => {
      throw new TypeError('rede fora')
    })
    expect(
      (await client.resolveSchoolContent({ kind: 'jornada_aula', lessonId: LESSON })).status,
    ).toBe(502)
    const nulo = createNullInstitutionsGateway()
    expect(
      (await nulo.resolveSchoolContent({ kind: 'jornada_aula', lessonId: LESSON })).status,
    ).toBe(502)
    expect(
      (
        await nulo.schoolAttempts({
          institutionId: INSTITUTION,
          assignmentId: ACTIVITY,
          profileIds: [PROFILE],
        })
      ).status,
    ).toBe(502)
  })

  test('revisão: as leituras do Members têm o prazo delas, abaixo dos 10 s da borda e acima do S2S', async () => {
    expect(MEMBERS_READ_TIMEOUT_MS).toBeLessThan(10_000)
    expect(MEMBERS_READ_TIMEOUT_MS).toBeGreaterThan(5_000)
    // O Members responde em 150 ms: o prazo geral (50 ms) cortaria; o das leituras (400 ms) espera.
    const lento = (init: RequestInit) =>
      new Promise<Response>((resolve, reject) => {
        const timer = setTimeout(() => resolve(Response.json({ ok: true })), 150)
        init.signal?.addEventListener('abort', () => {
          clearTimeout(timer)
          reject(init.signal?.reason)
        })
      })
    const client = createInstitutionsGatewayClient({
      baseUrl: 'http://api-gateway.local:8080/',
      hmacSecret: SECRET,
      timeoutMs: 50,
      membersReadTimeoutMs: 400,
      fetchImpl: (async (_url: string, init: RequestInit) =>
        lento(init)) as unknown as typeof fetch,
    })
    expect(
      (await client.resolveSchoolContent({ kind: 'jornada_aula', lessonId: LESSON })).status,
    ).toBe(200)
    expect(
      (
        await client.schoolAttempts({
          institutionId: INSTITUTION,
          assignmentId: ACTIVITY,
          profileIds: [PROFILE],
        })
      ).status,
    ).toBe(200)
    expect(
      (
        await client.lessonEvidence({
          institutionId: INSTITUTION,
          lessonIds: [LESSON],
          profileIds: [PROFILE],
          until: '2026-09-03T03:00:00.000Z',
        })
      ).status,
    ).toBe(200)
    // As outras chamadas seguem com o prazo geral.
    expect((await client.lessonSets()).status).toBe(504)
    // Passou do prazo das leituras: 504, sem lançar.
    const curto = createInstitutionsGatewayClient({
      baseUrl: 'http://api-gateway.local:8080/',
      hmacSecret: SECRET,
      timeoutMs: 5_000,
      membersReadTimeoutMs: 50,
      fetchImpl: (async (_url: string, init: RequestInit) =>
        lento(init)) as unknown as typeof fetch,
    })
    expect(
      (await curto.resolveSchoolContent({ kind: 'jornada_aula', lessonId: LESSON })).status,
    ).toBe(504)
  })
})

describe('E5: o acesso do aluno da escola no Auth', () => {
  const REGISTRATION = '44444444-4444-4444-8444-444444444444'
  test('cada pedido é um POST assinado como institutions, no caminho interno do Auth, só com o fio', async () => {
    const { client, pedidos } = cliente(async () => Response.json({ ok: true }))
    await client.ensureLearnerProfile({
      requestId: REGISTRATION,
      institutionId: INSTITUTION,
      registrationId: REGISTRATION,
      fullName: 'Theo Almeida Costa',
      birthDate: '2016-03-14',
    })
    await client.resolveSchoolProfiles({ profileId: USER, institutionId: INSTITUTION })
    await client.resolveSchoolProfiles({
      institutionId: INSTITUTION,
      registrationIds: [REGISTRATION],
    })
    await client.issueSchoolTickets({
      institutionId: INSTITUTION,
      institutionName: 'Escola',
      issuedBy: USER,
      items: [
        {
          registrationId: REGISTRATION,
          className: '5º B',
          fullName: 'Theo',
          birthDate: '2016-03-14',
        },
      ],
    })
    await client.issueSchoolBadges({
      institutionId: INSTITUTION,
      institutionName: 'Escola',
      issuedBy: USER,
      validThrough: '2027-12-15',
      items: [{ registrationId: REGISTRATION, className: '5º B', fullName: 'Theo' }],
    })
    await client.revokeSchoolLearner({ institutionId: INSTITUTION, registrationId: REGISTRATION })
    await client.createSchoolDeviceCode({
      institutionId: INSTITUTION,
      institutionName: 'Escola',
      createdBy: USER,
      label: 'Tablet 07',
      location: null,
    })
    await client.listSchoolDevices(INSTITUTION)
    await client.revokeSchoolDevice({ institutionId: INSTITUTION, deviceId: USER, revokedBy: USER })
    expect(pedidos.map((p) => new URL(p.url).pathname)).toEqual([
      '/auth/internal/school/profiles',
      '/auth/internal/school/profiles/resolve',
      '/auth/internal/school/profiles/resolve',
      '/auth/internal/school/tickets',
      '/auth/internal/school/badges',
      '/auth/internal/school/learners/revoke',
      '/auth/internal/school/device-codes',
      '/auth/internal/school/devices/list',
      '/auth/internal/school/devices/revoke',
    ])
    for (const pedido of pedidos) {
      expect(pedido.headers['x-consumer-id']).toBe('institutions')
      expect(assinaturaValida(pedido)).toBe(true)
    }
    expect(JSON.parse(pedidos[1]?.body ?? '')).toEqual({
      profileId: USER,
      institutionId: INSTITUTION,
    })
    expect(JSON.parse(pedidos[7]?.body ?? '')).toEqual({ institutionId: INSTITUTION })
  })

  test('o cliente nulo responde 502 em todas', async () => {
    const nulo = createNullInstitutionsGateway()
    expect((await nulo.listSchoolDevices(INSTITUTION)).status).toBe(502)
    expect(
      (await nulo.revokeSchoolLearner({ institutionId: INSTITUTION, registrationId: REGISTRATION }))
        .status,
    ).toBe(502)
  })
})

describe('E6: as vagas e as licenças da escola no Members', () => {
  const PROFILE = '77777777-7777-4777-8777-777777777777'
  const CONTRACT = '88888888-8888-4888-8888-888888888888'

  test('o contrato, as vagas e a Jornada do professor vão em PUT assinados como institutions', async () => {
    const metodos: string[] = []
    const { client, pedidos } = cliente(async (init) => {
      metodos.push(String(init.method))
      return Response.json({ ok: true })
    })
    await client.putSchoolContract({
      institutionId: INSTITUTION,
      contractId: CONTRACT,
      state: 'in_force',
      seats: 30,
      startsOn: '2027-02-01',
      endsOn: null,
      library: true,
    })
    await client.putSchoolSeats({
      institutionId: INSTITUTION,
      contractId: CONTRACT,
      seats: [{ profileId: PROFILE, library: false }],
      releases: [],
    })
    await client.putSchoolStaff({ institutionId: INSTITUTION, userId: USER, active: true })
    expect(metodos).toEqual(['PUT', 'PUT', 'PUT'])
    expect(pedidos.map((p) => new URL(p.url).pathname)).toEqual([
      `/members/internal/school-access/contracts/${CONTRACT}`,
      '/members/internal/school-access/seats',
      '/members/internal/school-access/staff',
    ])
    for (const pedido of pedidos) {
      expect(pedido.headers['x-consumer-id']).toBe('institutions')
      expect(
        verifyHmacSignature({
          secret: SECRET,
          body: canonicalHmacMessage({
            method: 'PUT',
            path: new URL(pedido.url).pathname,
            body: pedido.body ?? '',
          }),
          signatureHeader: pedido.headers['x-signature'],
          nowSeconds: Math.floor(Date.now() / 1000),
          toleranceSeconds: 300,
        }).valid,
      ).toBe(true)
    }
    expect(JSON.parse(pedidos[1]?.body ?? '{}')).toEqual({
      institutionId: INSTITUTION,
      contractId: CONTRACT,
      seats: [{ profileId: PROFILE, library: false }],
      releases: [],
    })
    const nulo = createNullInstitutionsGateway()
    expect(
      (await nulo.putSchoolStaff({ institutionId: INSTITUTION, userId: USER, active: false }))
        .status,
    ).toBe(502)
  })
})

describe('C4: o mural da escola pela borda (o hub e o Members)', () => {
  const POST_ID = '44444444-4444-4444-8444-444444444444'
  const PROFILE = '55555555-5555-4555-8555-555555555555'
  const LESSON = '66666666-6666-4666-8666-666666666666'
  const BLOCK = '77777777-7777-4777-8777-777777777777'
  const FP = `v2:${'a'.repeat(64)}`

  test('cada operação vai ao seu caminho exato, assinada pelo consumidor institutions', async () => {
    const { client, pedidos } = cliente(async () => Response.json({}, { status: 200 }))
    await client.submitSchoolWall({
      institutionId: INSTITUTION,
      profileId: PROFILE,
      classId: USER,
      lessonId: LESSON,
      blockId: BLOCK,
      revision: 2,
      contentFingerprint: FP,
      title: 'O farol que pisca',
      requestId: POST_ID,
    })
    await client.querySchoolWall({
      institutionId: INSTITUTION,
      authors: [PROFILE],
      statuses: ['aprovado'],
      limit: 24,
    })
    await client.countSchoolWall({
      institutionId: INSTITUTION,
      authors: [PROFILE],
      statuses: ['esperando'],
    })
    await client.decideSchoolWall({
      institutionId: INSTITUTION,
      postId: POST_ID,
      authors: [PROFILE],
      decision: 'aprovar',
      revision: 2,
      contentFingerprint: FP,
      reason: null,
      actor: { accountId: USER, role: 'professor' },
    })
    await client.withdrawSchoolWall({
      institutionId: INSTITUTION,
      postId: POST_ID,
      profileId: PROFILE,
    })
    await client.schoolWallSources({
      items: [{ profileId: PROFILE, lessonId: LESSON, blockId: BLOCK }],
    })
    await client.schoolWallDownload({
      profileId: PROFILE,
      lessonId: LESSON,
      blockId: BLOCK,
      revision: 2,
      contentFingerprint: FP,
    })
    expect(pedidos.map((p) => new URL(p.url).pathname)).toEqual([
      '/hub/internal/school-wall/submit',
      '/hub/internal/school-wall/query',
      '/hub/internal/school-wall/count',
      '/hub/internal/school-wall/decide',
      '/hub/internal/school-wall/withdraw',
      '/members/internal/school-wall/sources',
      '/members/internal/school-wall/download',
    ])
    for (const pedido of pedidos) {
      expect(pedido.headers['x-consumer-id']).toBe('institutions')
      expect(assinaturaValida(pedido)).toBe(true)
    }
    expect(JSON.parse(pedidos[2]?.body ?? '{}')).toEqual({
      institutionId: INSTITUTION,
      authors: [PROFILE],
      statuses: ['esperando'],
    })
    expect(JSON.parse(pedidos[3]?.body ?? '{}')).toMatchObject({
      decision: 'aprovar',
      actor: { accountId: USER, role: 'professor' },
    })
    const nulo = createNullInstitutionsGateway()
    expect(
      (await nulo.countSchoolWall({ institutionId: INSTITUTION, authors: [], statuses: [] }))
        .status,
    ).toBe(502)
    expect(
      (
        await nulo.querySchoolWall({
          institutionId: INSTITUTION,
          authors: [],
          statuses: ['aprovado'],
          limit: 1,
        })
      ).status,
    ).toBe(502)
  })
})

describe('Trilhas por faixa (G1b): o ranking da turma no Members', () => {
  const ANA = '66666666-6666-4666-8666-666666666661'
  const BIA = '66666666-6666-4666-8666-666666666662'

  test('é um POST assinado como institutions, só com os perfis, no caminho interno exato', async () => {
    const { client, pedidos } = cliente(async () =>
      Response.json({ monthKey: 'm:2027-03', entries: [] }),
    )
    const result = await client.classRanking({ profileIds: [ANA, BIA] })
    expect(result).toEqual({ status: 200, body: { monthKey: 'm:2027-03', entries: [] } })
    expect(new URL(pedidos[0]?.url ?? '').pathname).toBe('/members/internal/class-ranking')
    expect(JSON.parse(pedidos[0]?.body ?? '{}')).toEqual({ profileIds: [ANA, BIA] })
    expect(pedidos[0]?.headers['x-consumer-id']).toBe('institutions')
    expect(pedidos[0] ? assinaturaValida(pedidos[0]) : false).toBe(true)
    // No tablet vai quem vê.
    await client.classRanking({ profileIds: [ANA, BIA], viewerProfileId: BIA })
    expect(JSON.parse(pedidos[1]?.body ?? '{}')).toEqual({
      profileIds: [ANA, BIA],
      viewerProfileId: BIA,
    })
  })

  test('a rede fora vira 502 e o cliente nulo responde 502', async () => {
    const { client } = cliente(async () => {
      throw new TypeError('rede fora')
    })
    expect((await client.classRanking({ profileIds: [ANA] })).status).toBe(502)
    expect((await createNullInstitutionsGateway().classRanking({ profileIds: [ANA] })).status).toBe(
      502,
    )
  })
})
