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
    expect(multiplayerAdminUpstream('GET', ['rooms'], search)?.query).toEqual({
      state: 'playing',
      engine: 'game-2d',
      code: '5f1c',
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

function setup(role = 'admin', reply?: (path: string) => { status: number; body: unknown }) {
  const calls: Call[] = []
  const handler = createMultiplayerAdminHandler({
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
      new Request(`https://admin.test/api/admin/multiplayer/${path}`, {
        method,
        ...(body === undefined
          ? {}
          : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
      }),
      { params: Promise.resolve({ path: path.split('?')[0]?.split('/') ?? [] }) },
    )
  return { calls, call }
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
