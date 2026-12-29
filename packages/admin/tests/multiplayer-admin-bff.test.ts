import { describe, expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))

const { multiplayerAdminRouteAllowed, multiplayerAdminUpstream } = await import(
  '../src/lib/multiplayer-admin-route-policy'
)
const { createMultiplayerAdminHandler, familyLabel } = await import(
  '../src/server/multiplayer-admin'
)

const ROOM = '5f1c2a90-1111-4222-8333-944455566677'
const REPORT = '9c0e1c52-6f1a-4d7e-9a0c-1f2e3d4c5b6a'
const ANA = '11111111-1111-4111-8111-111111111111'
const LEO = '22222222-2222-4222-8222-222222222222'
const SOUZA = '33333333-3333-4333-8333-333333333333'
const MARTA = '44444444-4444-4444-8444-444444444444'
const CORUJA = '55555555-5555-4555-8555-555555555555'
const PRADO = '66666666-6666-4666-8666-666666666666'

describe('MP-48: o proxy do Admin só passa as operações cadastradas', () => {
  test('a lista do plano', () => {
    expect(multiplayerAdminRouteAllowed('POST', ['internal', 'grant-entitlement'])).toBe(false)
    expect(multiplayerAdminRouteAllowed('POST', ['rooms', ROOM, 'close'])).toBe(true)
    expect(multiplayerAdminRouteAllowed('POST', ['rooms', 'r1', 'close'])).toBe(false)
    expect(multiplayerAdminRouteAllowed('GET', ['rooms', ROOM, 'close'])).toBe(false)
    expect(multiplayerAdminRouteAllowed('POST', ['reports', REPORT, 'decision'])).toBe(true)
    expect(multiplayerAdminRouteAllowed('DELETE', ['reports', REPORT])).toBe(false)
    expect(multiplayerAdminRouteAllowed('GET', ['usage'])).toBe(true)
    expect(multiplayerAdminRouteAllowed('GET', ['usage', 'extra'])).toBe(false)
    expect(multiplayerAdminRouteAllowed('GET', ['capacity'])).toBe(true)
    expect(multiplayerAdminRouteAllowed('POST', ['capacity'])).toBe(false)
    expect(multiplayerAdminRouteAllowed('GET', ['..', 'internal'])).toBe(false)
  })

  test('só as chaves de busca de cada lista, com valor curto e limpo', () => {
    const search = new URLSearchParams({
      state: 'playing',
      engine: 'game-2d',
      code: '5f1c',
      sql: 'drop',
      cursor: "x'--",
    })
    // A busca livre (`q`) e o código não passam direto: o BFF os traduz para o serviço.
    expect(multiplayerAdminUpstream('GET', ['rooms'], search)?.query).toEqual({
      state: 'playing',
      engine: 'game-2d',
    })
    expect(
      multiplayerAdminUpstream(
        'GET',
        ['reports'],
        new URLSearchParams({ status: 'all', state: 'x' }),
      )?.query,
    ).toEqual({ status: 'all' })
  })

  test('a família pelo sobrenome da conta', () => {
    expect(familyLabel({ firstName: 'Marta', lastName: 'Souza' })).toBe('Família Souza')
    expect(familyLabel({ firstName: 'Marta', lastName: ' ' })).toBe('Família de Marta')
  })
})

type Call = { path: string; method?: string; body?: unknown; query?: unknown }

function setup(
  role = 'admin',
  reply?: (path: string) => { status: number; body: unknown },
  extra: {
    findPeople?: (q: string) => Promise<{ ids: string[]; truncated: boolean } | { error: string }>
    testAccounts?: () => Promise<{ ids: string[] } | { error: string }>
  } = {},
) {
  const calls: Call[] = []
  const searches: string[] = []
  const handler = createMultiplayerAdminHandler({
    findPeople:
      extra.findPeople ??
      (async (q) => {
        searches.push(q)
        return { ids: [ANA, SOUZA], truncated: false }
      }),
    testAccounts: extra.testAccounts ?? (async () => ({ ids: [PRADO] })),
    session: async () => (role ? { status: 'active', role } : null),
    gatewayFetch: async (path, opts) => {
      calls.push({ path, method: opts.method, body: opts.body, query: opts.query })
      return reply ? reply(path) : { status: 200, body: {} }
    },
    profiles: async () => ({
      status: 200,
      body: {
        profiles: [
          { id: ANA, accountUserId: SOUZA, name: 'Ana', publicProfileEnabled: false },
          { id: LEO, accountUserId: SOUZA, name: 'Leo', publicProfileEnabled: false },
          { id: CORUJA, accountUserId: PRADO, name: 'Bia', publicProfileEnabled: false },
        ],
      },
    }),
    users: async () => ({
      status: 200,
      body: {
        users: [
          { id: SOUZA, firstName: 'Paula', lastName: 'Souza', role: 'customer' },
          { id: PRADO, firstName: 'Marta', lastName: 'Prado', role: 'customer' },
          { id: MARTA, firstName: 'Júlio', lastName: 'Lima', role: 'admin' },
        ].map((user) => ({
          ...user,
          email: '',
          status: 'active',
          phone: null,
          signupSource: null,
          passwordSet: true,
          version: 1,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        })),
      },
    }),
  })
  const call = (method: string, path: string, body?: unknown) =>
    handler(
      new Request(`https://admin.test/api/admin/multiplayer/${encodeURI(path)}`, {
        method,
        ...(body === undefined
          ? {}
          : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
      }),
      { params: Promise.resolve({ path: path.split('?')[0]?.split('/') ?? [] }) },
    )
  return { calls, call, searches }
}

const report = {
  id: REPORT,
  reason: 'unexpected-player',
  status: 'open',
  createdAt: '2026-12-23T18:31:00.000Z',
  closedAt: null,
  decision: null,
  reporter: { profileId: LEO, slot: 2 },
  room: {
    roomId: ROOM,
    code: '5f1c2a90',
    engineId: 'game-2d',
    projectId: 'coleta',
    title: 'Coleta na floresta',
    author: { profileId: ANA, accountId: SOUZA, audience: 'kids' },
    open: true,
    state: 'playing',
    openedAt: '2026-12-23T18:10:00.000Z',
    closedAt: null,
    participants: [
      {
        slot: 3,
        profileId: CORUJA,
        accountId: PRADO,
        audience: 'kids',
        label: 'Coruja Verde 7',
        author: false,
        host: false,
        present: true,
        entry: { via: 'guardian', guardianAccountId: PRADO },
      },
    ],
  },
}

describe('MP-48: o BFF do Admin de Multiplayer', () => {
  test('sem papel da equipe, nada chega à borda; a equipe sem administração só lê', async () => {
    for (const role of ['', 'professor', 'customer']) {
      const s = setup(role)
      const read = await s.call('GET', 'rooms')
      expect(read.status).toBe(role ? 403 : 401)
      expect(s.calls).toEqual([])
    }
    const staff = setup('staff')
    expect((await staff.call('POST', `rooms/${ROOM}/close`, { reason: 'Motivo.' })).status).toBe(
      403,
    )
    expect(
      (
        await staff.call('POST', `reports/${REPORT}/decision`, {
          decision: 'resolve',
          reason: 'Motivo.',
        })
      ).status,
    ).toBe(403)
    expect(staff.calls).toEqual([])
  })

  test('encerrar sem motivo, ou com identidade no corpo, não chega à borda', async () => {
    const s = setup('admin')
    for (const body of [{}, { reason: '  ' }, { reason: 'Motivo.', accountId: ANA }])
      expect((await s.call('POST', `rooms/${ROOM}/close`, body)).status).toBe(400)
    expect((await s.call('POST', `internal/grant`, { reason: 'Motivo.' })).status).toBe(404)
    expect(s.calls).toEqual([])
  })

  test('encerrar com motivo segue à borda pelo caminho cadastrado', async () => {
    const s = setup('admin', () => ({ status: 200, body: { closed: true, alreadyClosed: false } }))
    const response = await s.call('POST', `rooms/${ROOM}/close`, {
      reason: ' Denúncia confirmada. ',
    })
    expect(response.status).toBe(200)
    expect(s.calls).toEqual([
      {
        path: `/multiplayer/v1/admin/rooms/${ROOM}/close`,
        method: 'POST',
        body: { reason: 'Denúncia confirmada.' },
        query: {},
      },
    ])
  })

  test('as denúncias saem com os nomes reais e a família de cada um', async () => {
    const s = setup('staff', () => ({
      status: 200,
      body: { reports: [report], openCount: 1, nextCursor: null },
    }))
    const response = await s.call('GET', 'reports')
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      people: Record<string, { name: string; family: string; team: boolean }>
    }
    expect(body.people[ANA]).toEqual({ name: 'Ana', family: 'Família Souza', team: false })
    expect(body.people[LEO]).toEqual({ name: 'Leo', family: 'Família Souza', team: false })
    expect(body.people[CORUJA]).toEqual({ name: 'Bia', family: 'Família Prado', team: false })
    expect(body.people[PRADO]).toEqual({
      name: 'Marta Prado',
      family: 'Família Prado',
      team: false,
    })
  })

  test('recusa do serviço sai escrita para a equipe; resposta fora do contrato, 502', async () => {
    const refused = setup('admin', () => ({
      status: 404,
      body: { error: { code: 'INVITE_INVALID' } },
    }))
    const gone = await refused.call('POST', `rooms/${ROOM}/close`, { reason: 'Motivo.' })
    expect(gone.status).toBe(404)
    expect(await gone.json()).toEqual({
      error: { code: 'INVITE_INVALID', message: 'Esta sala ou esta denúncia não existe mais.' },
    })
    const odd = setup('admin', () => ({ status: 200, body: { rooms: 'x' } }))
    expect((await odd.call('GET', 'rooms')).status).toBe(502)
  })
})

describe('MP-48: busca por nome e uso sem as contas de teste, no servidor', () => {
  const emptyRooms = () => ({ status: 200, body: { rooms: [], total: 0, nextCursor: null } })

  test('a busca acha as pessoas no Auth e o serviço filtra por elas, pelo nome do jogo e pelo código', async () => {
    const s = setup('staff', emptyRooms)
    const response = await s.call('GET', 'rooms?q=Família Souza&state=playing')
    expect(response.status).toBe(200)
    expect(s.searches).toEqual(['Família Souza'])
    expect(s.calls[0]?.query).toEqual({
      state: 'playing',
      title: 'Família Souza',
      people: `${ANA},${SOUZA}`,
    })
    const code = setup('staff', emptyRooms)
    await code.call('GET', 'rooms?q=5F1C')
    expect(code.calls[0]?.query).toMatchObject({ code: '5f1c', title: '5F1C' })
  })

  test('busca longa demais ou Auth fora do ar: nada chega ao serviço', async () => {
    const long = setup('staff', emptyRooms)
    expect((await long.call('GET', `rooms?q=${'a'.repeat(61)}`)).status).toBe(400)
    expect(long.calls).toEqual([])
    const down = setup('staff', emptyRooms, { findPeople: async () => ({ error: 'fora' }) })
    expect((await down.call('GET', 'reports?q=Ana')).status).toBe(503)
    expect(down.calls).toEqual([])
  })

  test('o uso leva as contas de teste; sem conferir a lista, o uso não sai', async () => {
    const s = setup('staff', () => ({ status: 200, body: {} }))
    await s.call('GET', 'usage')
    expect(s.calls[0]?.query).toEqual({ excludeAccountIds: PRADO })
    const down = setup('staff', emptyRooms, { testAccounts: async () => ({ error: 'fora' }) })
    expect((await down.call('GET', 'usage')).status).toBe(503)
    expect(down.calls).toEqual([])
  })
})

describe('MP-54: a capacidade e o custo pelo BFF', () => {
  const capacity = {
    activeRooms: 21,
    basis: 'provisional',
    certifiedRooms: null,
    openRooms: 4,
    utilization: 0.1905,
    level: 'normal',
    nodes: [{ code: 'abcdef01', state: 'ready', rooms: 4, slots: 32, self: true }],
    nodesKnown: true,
    refusalsLast24h: [],
    cost: {
      month: '2026-12',
      since: '2026-12-24T10:00:00.000Z',
      measured: {
        cpuSeconds: 120,
        memoryGbSeconds: 3600,
        egressBytes: 1000,
        journalBytes: 10,
        journalWrites: 1,
        logBytes: 5,
      },
      roomHours: 1.5,
      components: [{ component: 'memory', usd: 0.0139, brl: 0.0784 }],
      totalBrl: 0.08,
      projectedMonthBrl: 2.4,
      budgetBrl: 100,
      budgetUse: 0.0008,
      budgetLevel: 'normal',
      tariffs: {
        checkedOn: '2026-12-24',
        usdBrl: 5.6568,
        sources: ['https://docs.railway.com/reference/pricing/plans'],
      },
    },
    generatedAt: '2026-12-24T12:00:00.000Z',
  }

  test('lê sem consulta e sem tirar contas de teste (capacidade é física)', async () => {
    const s = setup('staff', () => ({ status: 200, body: capacity }))
    const response = await s.call('GET', 'capacity')
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(capacity)
    expect(s.calls).toEqual([
      { path: '/multiplayer/v1/admin/capacity', method: 'GET', body: undefined, query: {} },
    ])
  })

  test('resposta fora do contrato não chega à tela; quem não é da equipe nem chega ao serviço', async () => {
    const bad = setup('staff', () => ({
      status: 200,
      body: { ...capacity, nodes: [{ ...capacity.nodes[0], code: ROOM }] },
    }))
    expect((await bad.call('GET', 'capacity')).status).toBe(502)
    const customer = setup('customer', () => ({ status: 200, body: capacity }))
    expect((await customer.call('GET', 'capacity')).status).toBe(403)
    expect(customer.calls).toEqual([])
  })
})

describe('MP-48 (28/12): encerradas, direito de quem abriu e a fila das publicações', () => {
  const POST_ID = '7f8ca8ea-78e5-4e45-9f0d-4c235e82f125'
  const PLAY = '0b6f3c1d-2e4a-4b5c-8d9e-0f1a2b3c4d5e'
  const publicationRoom = {
    roomId: ROOM,
    code: '5f1c2a90',
    engineId: 'game-2d',
    projectId: null,
    title: null,
    author: { profileId: ANA, accountId: SOUZA, audience: 'kids' },
    hostProfileId: ANA,
    players: 2,
    capacity: 4,
    state: 'playing',
    openedAt: '2026-12-28T12:00:00.000Z',
    openReports: 0,
    origin: { kind: 'publication', publicationId: PLAY, revision: 'r'.repeat(64) },
    closedAt: null,
    closeReason: null,
  }
  const rights = {
    roomId: ROOM,
    code: '5f1c2a90',
    author: { profileId: ANA, accountId: SOUZA, audience: 'kids' },
    open: true,
    recorded: {
      accessEnd: '2027-03-31T03:00:00.000Z',
      recheckAt: '2026-12-28T12:05:00.000Z',
      policyVersion: 2,
      rightsEpoch: 0,
      origin: 'publication',
      space: 'public',
      school: false,
    },
    current: { state: 'covered', accessEnd: '2027-03-31T03:00:00.000Z', sources: ['family-plan'] },
    currentSkipped: null,
  }

  test('a lista cadastrada ganhou só o direito (leitura) e a fila com as duas ações do Hub', () => {
    expect(multiplayerAdminUpstream('GET', ['rooms', ROOM, 'rights'])).toEqual({
      kind: 'room-rights',
      path: `/multiplayer/v1/admin/rooms/${ROOM}/rights`,
      query: {},
      write: false,
    })
    expect(multiplayerAdminRouteAllowed('POST', ['rooms', ROOM, 'rights'])).toBe(false)
    expect(multiplayerAdminRouteAllowed('GET', ['rooms', 'r1', 'rights'])).toBe(false)
    expect(
      multiplayerAdminUpstream(
        'GET',
        ['publications'],
        new URLSearchParams({ status: 'closed', origin: 'saved-project', engine: 'game-2d' }),
      ),
    ).toEqual({
      kind: 'publications',
      path: '/multiplayer/v1/admin/rooms',
      // A origem da fila é sempre a publicação, mesmo que a página peça outra.
      query: { status: 'closed', engine: 'game-2d', origin: 'publication' },
      write: false,
    })
    expect(multiplayerAdminUpstream('POST', ['publications', POST_ID, 'approve'])?.path).toBe(
      `/hub/admin/threads/${POST_ID}/approve`,
    )
    expect(multiplayerAdminUpstream('POST', ['publications', POST_ID, 'withdraw'])?.path).toBe(
      `/hub/admin/threads/${POST_ID}/hide`,
    )
    for (const action of ['delete', 'reject', 'pin', 'hide'])
      expect(multiplayerAdminRouteAllowed('POST', ['publications', POST_ID, action])).toBe(false)
    expect(multiplayerAdminRouteAllowed('GET', ['publications', POST_ID, 'approve'])).toBe(false)
    expect(
      multiplayerAdminUpstream('GET', ['rooms'], new URLSearchParams({ status: 'closed' }))?.query,
    ).toEqual({ status: 'closed' })
  })

  test('a fila lê as salas das publicações e o estado de cada post no Hub', async () => {
    const s = setup('staff', (path) =>
      path === '/hub/admin/showcase-plays'
        ? {
            status: 200,
            body: {
              plays: [
                {
                  playId: PLAY,
                  threadId: POST_ID,
                  status: 'visible',
                  audience: 'kids',
                  createdAt: '2026-12-20T12:00:00.000Z',
                },
                // Post de outro jogo não entra na fila.
                {
                  playId: REPORT,
                  threadId: REPORT,
                  status: 'pending',
                  audience: 'kids',
                  createdAt: '2026-12-20T12:00:00.000Z',
                },
              ],
            },
          }
        : { status: 200, body: { rooms: [publicationRoom], total: 1, nextCursor: null } },
    )
    const response = await s.call('GET', 'publications')
    expect(response.status).toBe(200)
    expect(s.calls.map((call) => [call.path, call.query])).toEqual([
      ['/multiplayer/v1/admin/rooms', { origin: 'publication' }],
      ['/hub/admin/showcase-plays', { playIds: PLAY }],
    ])
    const body = (await response.json()) as { plays: { threadId: string }[] | null }
    expect(body.plays?.map((play) => play.threadId)).toEqual([POST_ID])
  })

  test('sem o Hub, a fila sai com as salas e sem o estado do Mural', async () => {
    const s = setup('staff', (path) =>
      path === '/hub/admin/showcase-plays'
        ? { status: 503, body: {} }
        : { status: 200, body: { rooms: [publicationRoom], total: 1, nextCursor: null } },
    )
    const response = await s.call('GET', 'publications')
    expect(response.status).toBe(200)
    expect(((await response.json()) as { plays: unknown }).plays).toBeNull()
  })

  test('aprovar e retirar pedem a moderação e o motivo; seguem ao Hub com o motivo', async () => {
    const staff = setup('staff')
    expect(
      (await staff.call('POST', `publications/${POST_ID}/withdraw`, { reason: 'Motivo.' })).status,
    ).toBe(403)
    expect(staff.calls).toEqual([])
    const admin = setup('admin', () => ({ status: 200, body: { ok: true } }))
    for (const body of [{}, { reason: ' ' }, { reason: 'Motivo.', threadId: POST_ID }])
      expect((await admin.call('POST', `publications/${POST_ID}/withdraw`, body)).status).toBe(400)
    expect(admin.calls).toEqual([])
    const operationId = '3b1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d'
    const done = await admin.call('POST', `publications/${POST_ID}/withdraw`, {
      reason: ' Jogo com conteúdo impróprio. ',
      operationId,
    })
    expect(done.status).toBe(200)
    expect(admin.calls).toEqual([
      {
        path: `/hub/admin/threads/${POST_ID}/hide`,
        method: 'POST',
        body: { reason: 'Jogo com conteúdo impróprio.', operationId },
        query: {},
      },
    ])
    const approve = setup('admin', () => ({ status: 200, body: { ok: true } }))
    await approve.call('POST', `publications/${POST_ID}/approve`, { reason: 'Revisado.' })
    expect(approve.calls[0]?.path).toBe(`/hub/admin/threads/${POST_ID}/approve`)
  })

  test('o direito de quem abriu sai conferido e com o nome de quem abriu', async () => {
    const s = setup('staff', () => ({ status: 200, body: rights }))
    const response = await s.call('GET', `rooms/${ROOM}/rights`)
    expect(response.status).toBe(200)
    const body = (await response.json()) as { people: Record<string, { name: string }> }
    expect(body.people[ANA]?.name).toBe('Ana')
    const odd = setup('staff', () => ({
      status: 200,
      body: { ...rights, current: { state: 'covered', accessEnd: null, sources: ['compra'] } },
    }))
    expect((await odd.call('GET', `rooms/${ROOM}/rights`)).status).toBe(502)
  })
})
