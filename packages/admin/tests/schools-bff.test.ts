import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import type {
  InstitutionPersonView,
  SchoolAdminClassView,
  SchoolAdminView,
  SchoolChargeView,
} from '@sistemazero/core/institutions'
import { SCHOOL_PRICE_BANDS, schoolMonthlyPrice } from '@sistemazero/core/school-pricing'

/**
 * Escolas no Admin (Sistema Zero Escola, lote G): o BFF repassa ao gateway só os campos do
 * contrato das rotas da equipe, recusa id fora do formato sem ir ao gateway, junta a lista com o
 * resumo de cada escola e devolve os erros do serviço no envelope que a tela lê. Mais as réguas
 * puras da tela.
 */

mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
type Call = { path: string; method: string; body: unknown; query: unknown }
const calls: Call[] = []
let handler: (call: Call) => { status: number; body: unknown } = () => ({
  status: 200,
  body: { ok: true },
})
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (
    path: string,
    opts: { method?: string; body?: unknown; query?: unknown } = {},
  ) => {
    const call = { path, method: opts.method ?? 'GET', body: opts.body, query: opts.query }
    calls.push(call)
    return handler(call)
  },
}))
afterAll(() => mock.module('../src/server/gateway', () => originalGateway))

const list = await import('../src/app/api/admin/schools/route')
const one = await import('../src/app/api/admin/schools/[id]/route')
const people = await import('../src/app/api/admin/schools/[id]/people/route')
const invitations = await import('../src/app/api/admin/schools/[id]/invitations/route')
const resend = await import(
  '../src/app/api/admin/schools/[id]/invitations/[invitationId]/resend/route'
)
const revoke = await import(
  '../src/app/api/admin/schools/[id]/invitations/[invitationId]/revoke/route'
)
const contracts = await import('../src/app/api/admin/schools/[id]/contracts/route')
const contract = await import('../src/app/api/admin/schools/[id]/contracts/[contractId]/route')
const activate = await import(
  '../src/app/api/admin/schools/[id]/contracts/[contractId]/activate/route'
)
const notice = await import('../src/app/api/admin/schools/[id]/contracts/[contractId]/notice/route')
const end = await import('../src/app/api/admin/schools/[id]/contracts/[contractId]/end/route')
const modules = await import(
  '../src/app/api/admin/schools/[id]/contracts/[contractId]/modules/route'
)
const charges = await import(
  '../src/app/api/admin/schools/[id]/contracts/[contractId]/charges/route'
)
const steps = await import('../src/app/api/admin/schools/[id]/contracts/[contractId]/steps/route')
const charge = await import('../src/app/api/admin/schools/[id]/charges/[chargeId]/route')
const paid = await import('../src/app/api/admin/schools/[id]/charges/[chargeId]/paid/route')
const cancel = await import('../src/app/api/admin/schools/[id]/charges/[chargeId]/cancel/route')
const step = await import('../src/app/api/admin/schools/[id]/steps/[stepId]/route')
const lib = await import('../src/lib/schools')

const ID = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const SUB = '9d2a4f6e-1b3c-4d5e-8f7a-6b5c4d3e2f1a'
const BASE = '/institutions/admin/institutions'

function req(path: string, method = 'GET', body?: unknown) {
  return new Request(`https://admin.test${path}`, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const sub = <K extends string>(key: K, id: string, value: string) => ({
  params: Promise.resolve({ id, [key]: value } as { id: string } & Record<K, string>),
})

function institution(id: string, name: string) {
  return {
    id,
    kind: 'escola',
    name,
    slug: name.toLowerCase().replace(/\W+/g, '-'),
    contractModes: ['grade'],
    status: 'em_uso',
    document: null,
    unitName: 'Unidade Centro',
    createdAt: '2026-12-01T12:00:00.000Z',
    updatedAt: '2026-12-01T12:00:00.000Z',
  }
}

function chargeView(over: Partial<SchoolChargeView>): SchoolChargeView {
  return {
    id: 'c1',
    contractId: 'k1',
    kind: 'mensal',
    month: '2030-03',
    seats: 88,
    amountCents: schoolMonthlyPrice(88).totalCents,
    dueOn: '2030-03-10',
    status: 'aberta',
    pixText: null,
    invoiceStorageKey: null,
    paidAt: null,
    createdBy: 'u1',
    createdAt: '2026-12-01T12:00:00.000Z',
    updatedAt: '2026-12-01T12:00:00.000Z',
    ...over,
  }
}

function schoolView(over: Partial<SchoolAdminView> = {}): SchoolAdminView {
  return {
    unitName: 'Unidade Centro',
    contracts: [
      {
        id: 'k1',
        status: 'ativo',
        seats: 88,
        maxTeachers: 4,
        priceBands: [...SCHOOL_PRICE_BANDS],
        monthly: schoolMonthlyPrice(88),
        implantationCents: 149_000,
        startsOn: '2030-02-01',
        endsOn: '2030-12-31',
        noticeOn: null,
        modules: [],
        createdBy: 'u1',
        createdAt: '2026-12-01T12:00:00.000Z',
        updatedAt: '2026-12-01T12:00:00.000Z',
      },
    ],
    charges: [chargeView({}), chargeView({ id: 'c2', status: 'paga', month: '2030-02' })],
    steps: [],
    seatsUsed: 12,
    teachers: { active: 3, invited: 0 },
    classes: [],
    ...over,
  }
}

beforeEach(() => {
  calls.length = 0
  handler = () => ({ status: 200, body: { ok: true } })
})

describe('BFF das escolas: a lista', () => {
  // Revisão do G: a lista lia o bloco `/school` de cada escola da página (até 21 pedidos no mesmo
  // teto de 120 leituras por minuto da equipe). Agora o resumo vem na lista do serviço: UM pedido.
  const RESUMO = {
    contractStatus: 'ativo',
    seats: 88,
    seatsUsed: 12,
    openCharges: 1,
    openChargesCents: schoolMonthlyPrice(88).totalCents,
    overdueCharges: 0,
  }

  test('lê só as escolas com o resumo que o serviço calculou, num pedido só; sem resumo vira "não carregou"', async () => {
    const A = '11111111-1111-4111-8111-111111111111'
    const B = '22222222-2222-4222-8222-222222222222'
    handler = (call) =>
      call.path === BASE
        ? {
            status: 200,
            body: {
              items: [
                { ...institution(A, 'Escola Ipê'), school: RESUMO },
                institution(B, 'Colégio Jacarandá'),
              ],
            },
          }
        : { status: 200, body: { school: schoolView() } }
    const res = await list.GET(req('/api/admin/schools'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      items: { institution: Record<string, unknown>; summary: unknown }[]
      total: number
      page: number
    }
    expect(calls.map((c) => [c.path, c.query])).toEqual([[BASE, { kind: 'escola' }]])
    expect([body.total, body.page]).toEqual([2, 1])
    expect(body.items.map((item) => [item.institution.id, item.summary])).toEqual([
      [A, RESUMO],
      [B, null],
    ])
    // O resumo não fica repetido dentro do cadastro.
    expect('school' in (body.items[0]?.institution ?? {})).toBe(false)
  })

  test('20 por página: cada página é um pedido só à borda; página torta vira 1', async () => {
    const items = Array.from({ length: 23 }, (_, i) => ({
      ...institution(`00000000-0000-4000-8000-${String(i).padStart(12, '0')}`, `Escola ${i}`),
      school: RESUMO,
    }))
    handler = (call) =>
      call.path === BASE
        ? { status: 200, body: { items } }
        : { status: 200, body: { school: schoolView() } }
    const res = await list.GET(req('/api/admin/schools?page=2'))
    const body = (await res.json()) as {
      items: { institution: { name: string }; summary: unknown }[]
      page: number
      pageSize: number
    }
    expect([body.items.length, body.page, body.pageSize]).toEqual([3, 2, 20])
    expect(body.items.map((item) => item.institution.name)).toEqual([
      'Escola 20',
      'Escola 21',
      'Escola 22',
    ])
    expect(calls).toHaveLength(1)
    calls.length = 0
    const primeira = (await (await list.GET(req('/api/admin/schools'))).json()) as {
      items: unknown[]
    }
    expect([primeira.items.length, calls.length]).toEqual([20, 1])
    calls.length = 0
    const torta = (await (await list.GET(req('/api/admin/schools?page=abc'))).json()) as {
      page: number
    }
    expect(torta.page).toBe(1)
  })

  test('a lista que falha chega com o código; corpo estranho vira genérico', async () => {
    handler = () => ({ status: 403, body: { error: { code: 'FORBIDDEN', message: 'Sem papel.' } } })
    const res = await list.GET(req('/api/admin/schools'))
    expect([res.status, await res.json()]).toEqual([
      403,
      { error: { code: 'FORBIDDEN', message: 'Sem papel.' } },
    ])
    handler = () => ({ status: 502, body: '<html>bad gateway</html>' })
    const bad = await list.GET(req('/api/admin/schools'))
    expect(((await bad.json()) as { error: { code: string } }).error.code).toBe('UPSTREAM_ERROR')
  })
})

describe('BFF das escolas: criar e ler', () => {
  test('criar manda só escola e grade, e grava a unidade pelo PATCH', async () => {
    handler = (call) =>
      call.method === 'POST'
        ? { status: 201, body: { institution: institution(ID, 'Escola Ipê') } }
        : { status: 200, body: { institution: { ...institution(ID, 'Escola Ipê') } } }
    const res = await list.POST(
      req('/api/admin/schools', 'POST', {
        name: 'Escola Ipê',
        unitName: ' Unidade Centro ',
        document: null,
        kind: 'clinica',
        contractModes: ['codigo'],
        createdBy: 'forjado',
      }),
    )
    expect(res.status).toBe(201)
    expect(calls.map((c) => [c.method, c.path, c.body])).toEqual([
      [
        'POST',
        BASE,
        { kind: 'escola', name: 'Escola Ipê', contractModes: ['grade'], document: null },
      ],
      ['PATCH', `${BASE}/${ID}`, { unitName: 'Unidade Centro' }],
    ])
  })

  test('a escola nasce e a unidade não entra: 201 com o recado da unidade', async () => {
    handler = (call) =>
      call.method === 'POST'
        ? { status: 201, body: { institution: institution(ID, 'Escola Ipê') } }
        : {
            status: 400,
            body: { error: { code: 'INSTITUTION_INVALID', message: 'Nome curto.' } },
          }
    const res = await list.POST(req('/x', 'POST', { name: 'Escola Ipê', unitName: 'U' }))
    expect(res.status).toBe(201)
    expect(((await res.json()) as { unitNameError: unknown }).unitNameError).toEqual({
      code: 'INSTITUTION_INVALID',
      message: 'Nome curto.',
    })
    calls.length = 0
    handler = () => ({ status: 201, body: { institution: institution(ID, 'Escola Ipê') } })
    await list.POST(req('/x', 'POST', { name: 'Escola Ipê', unitName: '   ' }))
    expect(calls.map((c) => c.method)).toEqual(['POST'])
  })

  test('a escola nasce e o PATCH da unidade cai (rede ou tempo): 201 com o recado, nunca 500', async () => {
    handler = (call) => {
      if (call.method === 'POST')
        return { status: 201, body: { institution: institution(ID, 'Escola Ipê') } }
      throw new DOMException('The operation timed out.', 'TimeoutError')
    }
    const res = await list.POST(
      req('/x', 'POST', { name: 'Escola Ipê', unitName: 'Unidade Centro' }),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as {
      institution: { id: string }
      unitNameError: { code: string; message: string }
    }
    expect([body.institution.id, body.unitNameError]).toEqual([
      ID,
      { code: 'UPSTREAM_ERROR', message: 'O serviço não respondeu a tempo.' },
    ])
    expect(calls.map((c) => c.method)).toEqual(['POST', 'PATCH'])
  })

  test('o detalhe junta o cadastro e o bloco da escola; o erro de um dos dois chega como veio', async () => {
    handler = (call) =>
      call.path.endsWith('/school')
        ? { status: 200, body: { school: schoolView() } }
        : { status: 200, body: { institution: institution(ID, 'Escola Ipê') } }
    const res = await one.GET(req('/x'), ctx(ID))
    const body = (await res.json()) as {
      institution: { id: string }
      school: { seatsUsed: number }
    }
    expect([body.institution.id, body.school.seatsUsed]).toEqual([ID, 12])
    expect(calls.map((c) => c.path).sort()).toEqual([`${BASE}/${ID}`, `${BASE}/${ID}/school`])
    handler = (call) =>
      call.path.endsWith('/school')
        ? { status: 400, body: { error: { code: 'SCHOOL_INVALID', message: 'Só de escola.' } } }
        : { status: 200, body: { institution: institution(ID, 'Clínica') } }
    const falhou = await one.GET(req('/x'), ctx(ID))
    expect([falhou.status, await falhou.json()]).toEqual([
      400,
      { error: { code: 'SCHOOL_INVALID', message: 'Só de escola.' } },
    ])
  })

  test('mudar a escola leva só nome, unidade e situação', async () => {
    await one.PATCH(
      req('/x', 'PATCH', { name: 'Escola Ipê', unitName: '', status: 'pausada', kind: 'x' }),
      ctx(ID),
    )
    expect(calls.map((c) => [c.method, c.path, c.body])).toEqual([
      ['PATCH', `${BASE}/${ID}`, { name: 'Escola Ipê', unitName: '', status: 'pausada' }],
    ])
  })
})

describe('BFF das escolas: gestão, contrato, cobranças e implantação', () => {
  test('o convite é sempre da gestão; reenviar e cancelar vão aos caminhos da equipe', async () => {
    await people.GET(req('/x'), ctx(ID))
    await invitations.POST(
      req('/x', 'POST', { email: 'renata@ipe.edu.br', role: 'professor', status: 'active' }),
      ctx(ID),
    )
    await resend.POST(req('/x', 'POST'), sub('invitationId', ID, SUB))
    await revoke.POST(req('/x', 'POST'), sub('invitationId', ID, SUB))
    expect(calls.map((c) => [c.method, c.path, c.body])).toEqual([
      ['GET', `${BASE}/${ID}/people`, undefined],
      ['POST', `${BASE}/${ID}/invitations`, { email: 'renata@ipe.edu.br', role: 'gestao' }],
      ['POST', `${BASE}/${ID}/invitations/${SUB}/resend`, undefined],
      ['POST', `${BASE}/${ID}/invitations/${SUB}/revoke`, undefined],
    ])
  })

  test('o contrato leva só os campos do contrato; ativar, aviso, encerrar e descartar', async () => {
    const campos = {
      seats: 88,
      maxTeachers: 3,
      implantationCents: 149_000,
      startsOn: '2030-02-01',
      endsOn: null,
      status: 'ativo',
      createdBy: 'forjado',
    }
    await contracts.POST(req('/x', 'POST', campos), ctx(ID))
    await contract.PATCH(
      req('/x', 'PATCH', { seats: 90, noticeOn: 'x' }),
      sub('contractId', ID, SUB),
    )
    await contract.DELETE(req('/x', 'DELETE'), sub('contractId', ID, SUB))
    await activate.POST(req('/x', 'POST', { status: 'ativo' }), sub('contractId', ID, SUB))
    await notice.POST(
      req('/x', 'POST', { noticeOn: '2030-06-01', endsOn: 'x' }),
      sub('contractId', ID, SUB),
    )
    await end.POST(req('/x', 'POST'), sub('contractId', ID, SUB))
    const k = `${BASE}/${ID}/contracts`
    expect(calls.map((c) => [c.method, c.path, c.body])).toEqual([
      [
        'POST',
        k,
        {
          seats: 88,
          maxTeachers: 3,
          implantationCents: 149_000,
          startsOn: '2030-02-01',
          endsOn: null,
        },
      ],
      ['PATCH', `${k}/${SUB}`, { seats: 90 }],
      ['DELETE', `${k}/${SUB}`, undefined],
      ['POST', `${k}/${SUB}/activate`, {}],
      ['POST', `${k}/${SUB}/notice`, { noticeOn: '2030-06-01' }],
      ['POST', `${k}/${SUB}/end`, {}],
    ])
  })

  test('as bibliotecas, as cobranças e os passos levam só os campos da regra', async () => {
    await modules.PUT(
      req('/x', 'PUT', {
        modules: [
          { module: 'biblioteca_escolar', allClasses: false, classIds: [SUB], priceCents: 1 },
        ],
        extra: true,
      }),
      sub('contractId', ID, SUB),
    )
    await charges.POST(
      req('/x', 'POST', { kind: 'mensal', month: '2030-03', pixText: 'PIX', amountCents: 1 }),
      sub('contractId', ID, SUB),
    )
    await charge.PATCH(
      req('/x', 'PATCH', { invoiceStorageKey: 'admin/attachments/a.pdf', status: 'paga' }),
      sub('chargeId', ID, SUB),
    )
    await paid.POST(
      req('/x', 'POST', { paidAt: '2030-03-09T10:00:00-03:00', x: 1 }),
      sub('chargeId', ID, SUB),
    )
    await cancel.POST(req('/x', 'POST'), sub('chargeId', ID, SUB))
    await steps.POST(
      req('/x', 'POST', { kind: 'encontro', title: 'Formação', scheduledAt: null, doneAt: 'x' }),
      sub('contractId', ID, SUB),
    )
    await step.PATCH(req('/x', 'PATCH', { done: true, institutionId: 'x' }), sub('stepId', ID, SUB))
    await step.DELETE(req('/x', 'DELETE'), sub('stepId', ID, SUB))
    expect(calls.map((c) => [c.method, c.path, c.body])).toEqual([
      [
        'PUT',
        `${BASE}/${ID}/contracts/${SUB}/modules`,
        { modules: [{ module: 'biblioteca_escolar', allClasses: false, classIds: [SUB] }] },
      ],
      [
        'POST',
        `${BASE}/${ID}/contracts/${SUB}/charges`,
        { kind: 'mensal', month: '2030-03', pixText: 'PIX' },
      ],
      ['PATCH', `${BASE}/${ID}/charges/${SUB}`, { invoiceStorageKey: 'admin/attachments/a.pdf' }],
      ['POST', `${BASE}/${ID}/charges/${SUB}/paid`, { paidAt: '2030-03-09T10:00:00-03:00' }],
      ['POST', `${BASE}/${ID}/charges/${SUB}/cancel`, {}],
      [
        'POST',
        `${BASE}/${ID}/contracts/${SUB}/steps`,
        { kind: 'encontro', title: 'Formação', scheduledAt: null },
      ],
      ['PATCH', `${BASE}/${ID}/steps/${SUB}`, { done: true }],
      ['DELETE', `${BASE}/${ID}/steps/${SUB}`, undefined],
    ])
  })

  test('a nota é um PDF: a chave que não termina em .pdf para no BFF com 400; apagar passa', async () => {
    for (const key of ['admin/attachments/a.png', 'admin/attachments/a.bin', '../a.pdf']) {
      const res = await charge.PATCH(
        req('/x', 'PATCH', { invoiceStorageKey: key }),
        sub('chargeId', ID, SUB),
      )
      expect(res.status).toBe(400)
      expect(((await res.json()) as { error: { code: string } }).error.code).toBe('SCHOOL_INVALID')
    }
    const png = await charge.PATCH(
      req('/x', 'PATCH', { invoiceStorageKey: 'admin/attachments/a.png' }),
      sub('chargeId', ID, SUB),
    )
    expect(await png.json()).toEqual({
      error: { code: 'SCHOOL_INVALID', message: 'A nota fiscal precisa ser um arquivo PDF.' },
    })
    expect(calls).toHaveLength(0)
    await charge.PATCH(req('/x', 'PATCH', { invoiceStorageKey: null }), sub('chargeId', ID, SUB))
    await charge.PATCH(
      req('/x', 'PATCH', { invoiceStorageKey: ' admin/attachments/a.PDF ' }),
      sub('chargeId', ID, SUB),
    )
    expect(calls.map((c) => c.body)).toEqual([
      { invoiceStorageKey: null },
      { invoiceStorageKey: ' admin/attachments/a.PDF ' },
    ])
  })

  test('id fora do formato para no BFF com 404, sem ir ao gateway', async () => {
    const responses = [
      await one.GET(req('/x'), ctx('../../auth')),
      await people.GET(req('/x'), ctx('abc')),
      await invitations.POST(req('/x', 'POST', {}), ctx('abc')),
      await resend.POST(req('/x', 'POST'), sub('invitationId', ID, 'nao-e-uuid')),
      await contracts.POST(req('/x', 'POST', {}), ctx('abc')),
      await charges.POST(req('/x', 'POST', {}), sub('contractId', ID, 'x')),
      await cancel.POST(req('/x', 'POST'), sub('chargeId', 'abc', SUB)),
      await step.DELETE(req('/x', 'DELETE'), sub('stepId', ID, '../x')),
    ]
    expect(responses.map((r) => r.status)).toEqual([404, 404, 404, 404, 404, 404, 404, 404])
    expect(((await responses[0]?.json()) as { error: { code: string } }).error.code).toBe(
      'INSTITUTION_NOT_FOUND',
    )
    expect(((await responses[5]?.json()) as { error: { code: string } }).error.code).toBe(
      'SCHOOL_NOT_FOUND',
    )
    expect(calls).toHaveLength(0)
  })

  test('o erro do serviço chega com o código e a frase', async () => {
    handler = () => ({
      status: 409,
      body: {
        error: { code: 'SCHOOL_CONFLICT', message: 'Um contrato em rascunho não é cobrado.' },
      },
    })
    const res = await charges.POST(
      req('/x', 'POST', { kind: 'mensal' }),
      sub('contractId', ID, SUB),
    )
    expect([res.status, await res.json()]).toEqual([
      409,
      { error: { code: 'SCHOOL_CONFLICT', message: 'Um contrato em rascunho não é cobrado.' } },
    ])
  })
})

describe('réguas da tela de escolas', () => {
  const TODAY = '2030-03-12'

  test('a situação da cobrança sempre com texto', () => {
    expect(lib.chargeStateText(chargeView({ dueOn: '2030-03-20' }), TODAY)).toBe(
      'Em aberto, vence em 20/03/2030',
    )
    expect(lib.chargeStateText(chargeView({ dueOn: '2030-03-10' }), TODAY)).toBe(
      'Vencida em 10/03/2030',
    )
    expect(
      lib.chargeStateText(
        chargeView({ status: 'paga', paidAt: '2030-02-09T13:00:00.000Z' }),
        TODAY,
      ),
    ).toBe('Paga em 09/02/2030')
    expect(lib.chargeStateText(chargeView({ status: 'cancelada' }), TODAY)).toBe('Cancelada')
    expect(lib.openChargesOf([chargeView({}), chargeView({ status: 'paga' })], TODAY)).toEqual({
      count: 1,
      cents: schoolMonthlyPrice(88).totalCents,
      overdue: 1,
    })
    expect(lib.monthLabel('2030-03')).toBe('Março de 2030')
    expect(lib.bandRangeLabel({ from: 1, to: 20 })).toBe('1ª a 20ª')
    expect(lib.bandRangeLabel({ from: 201, to: null })).toBe('201ª em diante')
  })

  test('a chave da nota sai da referência do upload privado, no formato do serviço', () => {
    expect(lib.invoiceKeyFromReference('r2priv:admin/attachments/9b1c.pdf')).toBe(
      'admin/attachments/9b1c.pdf',
    )
    expect(lib.invoiceKeyFromReference('admin/attachments/9b1c.pdf')).toBeNull()
    expect(lib.invoiceKeyFromReference('r2priv:../segredo.pdf')).toBeNull()
    expect(lib.invoiceKeyFromReference('r2priv:a b.pdf')).toBeNull()
    expect(lib.invoiceKeyFromReference(`r2priv:${'a'.repeat(301)}`)).toBeNull()
    // G (revisão): só PDF. O upload guarda a extensão do nome do arquivo (sem ela, `.bin`).
    expect(lib.invoiceKeyFromReference('r2priv:admin/attachments/9b1c.png')).toBeNull()
    expect(lib.invoiceKeyFromReference('r2priv:admin/attachments/9b1c.bin')).toBeNull()
  })

  test('as vagas, os reais e o instante de São Paulo', () => {
    expect([lib.parseSeats('88'), lib.parseSeats('19'), lib.parseSeats('5001')]).toEqual([
      88,
      null,
      null,
    ])
    expect(lib.parseSeats('8.8')).toBeNull()
    expect([lib.parseReais('1.490,00'), lib.parseReais('1490'), lib.parseReais('R$ 0')]).toEqual([
      149_000, 149_000, 0,
    ])
    expect([lib.parseReais(''), lib.parseReais('abc'), lib.parseReais('1,234')]).toEqual([
      null,
      null,
      null,
    ])
    expect(lib.centsToReaisInput(149_000)).toBe('1490,00')
    expect(lib.localDateTimeToSaoPaulo('2030-01-27T14:00')).toBe('2030-01-27T14:00:00-03:00')
    expect(lib.localDateTimeToSaoPaulo('27/01/2030')).toBeNull()
  })

  test('a Biblioteca Escolar: as turmas cobertas e a frase do G5', () => {
    const turma = (id: string, name: string, students: number): SchoolAdminClassView => ({
      id,
      schoolYearId: 'y1',
      schoolYearLabel: '2030',
      schoolYearStatus: 'ativo',
      name,
      grade: 'ef5',
      status: 'ativa',
      students,
    })
    const turmas = [turma('a', '5º A', 22), turma('b', '5º B', 22), turma('c', '6º A', 20)]
    expect(
      lib.librarySentence(
        { module: 'biblioteca_escolar', allClasses: false, classIds: ['a', 'b'] },
        turmas,
      ),
    ).toBe('44 alunos do 5º A e do 5º B')
    expect(
      lib.librarySentence({ module: 'biblioteca_escolar', allClasses: true, classIds: [] }, turmas),
    ).toBe('Todas as turmas, hoje com 64 alunos')
    expect(
      lib.librarySentence(
        { module: 'biblioteca_escolar', allClasses: false, classIds: [] },
        turmas,
      ),
    ).toBe('Nenhuma turma escolhida ainda')
    expect(lib.joinNames(['4º A', '5º A', '5º B'])).toBe('4º A, 5º A e 5º B')
  })

  test('o contrato que a tela mostra e o que recebe a cobrança', () => {
    const base = schoolView().contracts[0]
    if (!base) throw new Error('seed')
    const rascunho = { ...base, id: 'r', status: 'rascunho' as const }
    const encerrado = { ...base, id: 'e', status: 'encerrado' as const }
    expect(lib.currentContract([rascunho, base])?.id).toBe('k1')
    expect(lib.currentContract([encerrado, rascunho])?.id).toBe('r')
    expect(lib.billableContract([rascunho])).toBeNull()
    expect(lib.billableContract([rascunho, encerrado])?.id).toBe('e')
  })

  test('a situação da pessoa sempre com texto, as ações e os recados dos erros', () => {
    const person = (over: Partial<InstitutionPersonView>): InstitutionPersonView => ({
      invitationId: SUB,
      email: 'renata@ipe.edu.br',
      role: 'gestao',
      status: 'pending',
      userId: null,
      name: null,
      invitedAt: '2026-12-04T12:00:00.000Z',
      expiresAt: '2026-12-18T12:00:00.000Z',
      acceptedAt: null,
      endedAt: null,
      ...over,
    })
    expect(lib.personStateText(person({}))).toBe('Convite enviado, vale até 18/12/2026')
    expect(lib.personStateText(person({ status: 'expired' }))).toBe(
      'Convite vencido, venceu em 18/12/2026',
    )
    expect(
      lib.personStateText(person({ status: 'active', acceptedAt: '2026-12-05T12:00:00.000Z' })),
    ).toBe('Ativa, aceitou em 05/12/2026')
    expect(lib.personStateText(person({ status: 'revoked' }))).toBe('Convite cancelado')
    expect(lib.personActions('pending')).toEqual(['resend', 'cancel'])
    expect(lib.personActions('active')).toEqual(['remove'])
    expect(lib.personActions('revoked')).toEqual([])
    expect(
      lib.openInvitationFor([person({ status: 'expired' })], ' Renata@Ipe.edu.br ')?.status,
    ).toBe('expired')
    const msg = lib.schoolErrorMessage
    expect(msg({ status: 409, code: 'SCHOOL_CONFLICT', message: 'Já existe.' })).toBe('Já existe.')
    expect(msg({ status: 409, code: 'INVITATION_EXISTS', message: 'x' })).toContain('Reenviar')
    expect(msg({ status: 429, code: 'RATE_LIMITED', message: 'x' })).toContain('Espere um minuto')
    expect(msg({ status: 503, code: 'X', message: 'x' })).toContain('Tente de novo em instantes')
    expect(msg(null, 'Não deu.')).toBe('Não deu.')
    expect(lib.formatCnpj('11222333000181')).toBe('11.222.333/0001-81')
  })
})
