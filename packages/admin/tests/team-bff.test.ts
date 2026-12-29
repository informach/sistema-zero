import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * Equipe e filas no Admin (melhoria do admin, Lote 3): o BFF confere a chave da fila e os ids
 * antes do Gateway, remonta cada resposta pelo contrato do core e junta as contas da equipe dos
 * três papéis, sem lista pela metade.
 */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
const calls: { path: string; method: string; body: unknown; query: unknown }[] = []
let replies: Array<{ status: number; body: unknown }> = []
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (
    path: string,
    opts: { method?: string; body?: unknown; query?: unknown } = {},
  ) => {
    calls.push({ path, method: opts.method ?? 'GET', body: opts.body, query: opts.query })
    return replies.shift() ?? { status: 200, body: {} }
  },
}))
afterAll(() => mock.module('../src/server/gateway', () => originalGateway))

const queues = await import('../src/app/api/team/queues/route')
const queue = await import('../src/app/api/team/queues/[key]/route')
const absence = await import('../src/app/api/team/absences/[id]/route')
const candidates = await import('../src/app/api/team/candidates/route')
const lookup = await import('../src/app/api/team/assignments/lookup/route')
const settings = await import('../src/app/api/team/settings/route')
const hours = await import('../src/app/api/team/hours/route')
const hoursWeek = await import('../src/app/api/team/hours/[week]/route')
const ownHours = await import('../src/app/api/team/hours/mine/route')
const ownHoursWeek = await import('../src/app/api/team/hours/mine/[week]/route')

const JULIO = { userId: '22222222-2222-4222-8222-222222222222', name: 'Júlio' }
const AT = '2026-03-03T13:00:00.000Z'
const recados = {
  key: 'recados',
  label: 'Recados',
  owner: JULIO,
  substitute: null,
  deadlineHours: 48,
  updatedBy: JULIO,
  updatedAt: AT,
}

function put(body: unknown) {
  return new Request('http://admin.test/x', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

beforeEach(() => {
  calls.length = 0
  replies = []
})

describe('filas', () => {
  test('a lista passa quando segue o contrato e vira 502 com campo a mais', async () => {
    replies = [{ status: 200, body: { queues: [recados] } }]
    const ok = await queues.GET()
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect((await ok.json()).queues[0].owner).toEqual(JULIO)

    replies = [{ status: 200, body: { queues: [{ ...recados, email: 'julio@x.com' }] } }]
    const off = await queues.GET()
    expect(off.status).toBe(502)
    expect((await off.json()).error.code).toBe('UPSTREAM_CONTRACT')
  })

  test('fila desconhecida nem chega ao gateway', async () => {
    const res = await queue.PUT(put({}), { params: Promise.resolve({ key: 'outra' }) })
    expect(res.status).toBe(404)
    expect(calls).toEqual([])
  })

  test('salvar uma fila repassa o corpo e o erro do Helpdesk vem normalizado', async () => {
    replies = [
      {
        status: 403,
        body: { error: { code: 'FORBIDDEN', message: 'Só a administração configura as filas.' } },
      },
    ]
    const res = await queue.PUT(put({ owner: JULIO, substitute: null, deadlineHours: 24 }), {
      params: Promise.resolve({ key: 'ajuda' }),
    })
    expect(res.status).toBe(403)
    expect(calls[0]).toMatchObject({ path: '/helpdesk/team/queues/ajuda', method: 'PUT' })
    expect((await res.json()).error.message).toBe('Só a administração configura as filas.')
  })
})

describe('cotação do dólar', () => {
  test('lê e salva pelo contrato; campo a mais vira 502', async () => {
    calls.length = 0
    replies = [
      { status: 200, body: { usdBrlRateCents: 540, updatedBy: JULIO, updatedAt: AT } },
      { status: 200, body: { usdBrlRateCents: 540, updatedBy: JULIO, updatedAt: AT, extra: 1 } },
    ]
    expect((await settings.GET()).status).toBe(200)
    const saved = await settings.PUT(
      new Request('http://admin.test/api/team/settings', {
        method: 'PUT',
        body: JSON.stringify({ usdBrlRateCents: 540 }),
      }),
    )
    expect(saved.status).toBe(502)
    expect(calls.map((call) => [call.path, call.method, call.body])).toEqual([
      ['/helpdesk/team/settings', 'GET', undefined],
      ['/helpdesk/team/settings', 'PUT', { usdBrlRateCents: 540 }],
    ])
  })
})

describe('horas da equipe', () => {
  test('a projeção pessoal não transporta a equipe e não aceita dados coletivos do upstream', async () => {
    const own = {
      weekStart: '2026-11-30',
      mine: [{ front: 'conteudo', hours: 10 }],
      canLog: true,
      submitted: true,
      plannedHours: 8,
      reserveHours: 2,
    }
    replies = [{ status: 200, body: own }]
    const response = await ownHours.GET(new Request('http://admin.test/api/team/hours/mine'))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(own)
    expect(calls.at(-1)?.path).toBe('/helpdesk/team/hours/mine')
    replies = [
      { status: 200, body: { ...own, entries: [{ person: JULIO, front: 'caixa', hours: 30 }] } },
    ]
    const invalid = await ownHoursWeek.PUT(put({ entries: [] }), {
      params: Promise.resolve({ week: '2026-11-30' }),
    })
    expect(invalid.status).toBe(502)
  })
  test('lê pela semana pedida, salva só numa segunda-feira e confere o contrato', async () => {
    calls.length = 0
    const view = {
      weekStart: '2026-11-30',
      weeks: [{ weekStart: '2026-11-30', hours: 18.5, recorded: true, planned: 56 }],
      entries: [],
      mine: [],
      canLog: true,
      reinforcement: 'ok',
    }
    replies = [
      { status: 200, body: view },
      { status: 200, body: view },
    ]
    expect(
      (await hours.GET(new Request('http://admin.test/api/team/hours?semana=2026-11-30'))).status,
    ).toBe(200)
    const saved = await hoursWeek.PUT(
      new Request('http://admin.test/api/team/hours/2026-11-30', {
        method: 'PUT',
        body: JSON.stringify({ entries: [{ front: 'caixa', hours: 2 }] }),
      }),
      { params: Promise.resolve({ week: '2026-11-30' }) },
    )
    expect(saved.status).toBe(200)
    expect(calls.map((call) => [call.path, call.method, call.query ?? null])).toEqual([
      ['/helpdesk/team/hours', 'GET', { week: '2026-11-30' }],
      ['/helpdesk/team/hours/2026-11-30', 'PUT', null],
    ])
    calls.length = 0
    const tuesday = await hoursWeek.PUT(
      new Request('http://admin.test/api/team/hours/2026-12-01', { method: 'PUT', body: '{}' }),
      { params: Promise.resolve({ week: '2026-12-01' }) },
    )
    expect(tuesday.status).toBe(404)
    expect(calls).toEqual([])
  })
})

describe('ausências e passagens', () => {
  test('id que não é UUID não chega ao gateway', async () => {
    const res = await absence.DELETE(new Request('http://admin.test/x', { method: 'DELETE' }), {
      params: Promise.resolve({ id: '../outra' }),
    })
    expect(res.status).toBe(404)
    expect(calls).toEqual([])
  })

  test('a consulta de passagens confere o contrato', async () => {
    replies = [
      {
        status: 200,
        body: {
          assignments: [
            {
              itemKey: 'projetos:studio:b:a',
              queue: 'projetos',
              assignee: JULIO,
              assignedBy: JULIO,
              assignedAt: AT,
            },
          ],
        },
      },
    ]
    const res = await lookup.POST(
      new Request('http://admin.test/x', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ itemKeys: ['projetos:studio:b:a'] }),
      }),
    )
    expect(res.status).toBe(200)
    expect(calls[0]?.body).toEqual({ itemKeys: ['projetos:studio:b:a'] })
  })
})

describe('contas da equipe para o cadastro', () => {
  const user = (id: string, firstName: string, role: string) => ({
    id,
    email: `${firstName.toLowerCase()}@sistemazero.com.br`,
    firstName,
    lastName: '',
    role,
    status: 'active',
  })

  test('junta equipe e professor para cadastro, em ordem de nome', async () => {
    replies = [
      { status: 200, body: { items: [user('a1', 'Vivianne', 'superadmin')], total: 1 } },
      { status: 200, body: { items: [user('a2', 'Helena', 'admin')], total: 1 } },
      { status: 200, body: { items: [user('a3', 'Júlio', 'staff')], total: 1 } },
      { status: 200, body: { items: [user('a4', 'Vivi', 'professor')], total: 1 } },
    ]
    const res = await candidates.GET()
    expect(res.status).toBe(200)
    expect((await res.json()).candidates.map((c: { name: string }) => c.name)).toEqual([
      'Helena',
      'Júlio',
      'Vivi',
      'Vivianne',
    ])
    expect(calls.map((call) => (call.query as { role: string }).role)).toEqual([
      'superadmin',
      'admin',
      'staff',
      'professor',
    ])
    expect(calls.every((call) => (call.query as { status: string }).status === 'active')).toBe(true)
  })

  test('lê página por página até o total do Auth', async () => {
    const many = Array.from({ length: 100 }, (_, i) => user(`s${i}`, `Pessoa${i}`, 'staff'))
    replies = [
      { status: 200, body: { items: [], total: 0 } },
      { status: 200, body: { items: [], total: 0 } },
      { status: 200, body: { items: many, total: 101 } },
      { status: 200, body: { items: [], total: 0 } },
      { status: 200, body: { items: [user('s100', 'Última', 'staff')], total: 101 } },
    ]
    const res = await candidates.GET()
    expect(res.status).toBe(200)
    expect((await res.json()).candidates.length).toBe(101)
    const staffCalls = calls.filter((call) => (call.query as { role: string }).role === 'staff')
    expect(staffCalls.map((call) => (call.query as { offset: number }).offset)).toEqual([0, 100])
  })

  test('uma lista que falha derruba a resposta, sem oferecer a lista pela metade', async () => {
    replies = [
      { status: 200, body: { items: [user('a1', 'Vivianne', 'superadmin')], total: 1 } },
      { status: 503, body: { error: { code: 'UNAVAILABLE', message: 'Auth fora.' } } },
      { status: 200, body: { items: [], total: 0 } },
      { status: 200, body: { items: [], total: 0 } },
    ]
    const res = await candidates.GET()
    expect(res.status).toBe(503)
  })
})
