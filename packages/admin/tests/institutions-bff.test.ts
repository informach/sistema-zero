import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import type {
  InstitutionAssignmentsAdminView,
  InstitutionPersonView,
} from '@sistemazero/core/institutions'

/**
 * Instituições no Admin (Famílias e Escolas, lote 11): o BFF repassa ao gateway só os campos do
 * contrato, recusa id fora do formato sem ir ao gateway e devolve os erros do serviço no envelope
 * que a tela lê. Mais as réguas puras da tela.
 */

mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
type Call = { path: string; method: string; body: unknown; query: unknown }
const calls: Call[] = []
let reply: { status: number; body: unknown } = { status: 200, body: { ok: true } }
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (
    path: string,
    opts: { method?: string; body?: unknown; query?: unknown } = {},
  ) => {
    calls.push({ path, method: opts.method ?? 'GET', body: opts.body, query: opts.query })
    return reply
  },
}))
afterAll(() => mock.module('../src/server/gateway', () => originalGateway))

const list = await import('../src/app/api/admin/institutions/route')
const one = await import('../src/app/api/admin/institutions/[id]/route')
const codes = await import('../src/app/api/admin/institutions/[id]/codes/route')
const entries = await import('../src/app/api/admin/institutions/[id]/entries/route')
const people = await import('../src/app/api/admin/institutions/[id]/people/route')
const invitations = await import('../src/app/api/admin/institutions/[id]/invitations/route')
const resend = await import(
  '../src/app/api/admin/institutions/[id]/invitations/[invitationId]/resend/route'
)
const revoke = await import(
  '../src/app/api/admin/institutions/[id]/invitations/[invitationId]/revoke/route'
)
const courtesy = await import('../src/app/api/admin/institutions/[id]/courtesy/route')
const recount = await import('../src/app/api/admin/institutions/[id]/courtesy/recount/route')
const courtesies = await import('../src/app/api/admin/institutions/[id]/courtesies/route')
const courtesyCancel = await import(
  '../src/app/api/admin/institutions/[id]/courtesies/[courtesyId]/cancel/route'
)
const courtesyStop = await import(
  '../src/app/api/admin/institutions/[id]/courtesies/[courtesyId]/stop/route'
)
const muralRoute = await import('../src/app/api/admin/institutions/[id]/mural/route')
const assignmentsRoute = await import('../src/app/api/admin/institutions/[id]/assignments/route')
const lib = await import('../src/lib/institutions')

const ID = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const INV = '9d2a4f6e-1b3c-4d5e-8f7a-6b5c4d3e2f1a'
const BASE = '/institutions/admin/institutions'

function req(path: string, method = 'GET', body?: unknown) {
  return new Request(`https://admin.test${path}`, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const ctx2 = (id: string, invitationId: string) => ({
  params: Promise.resolve({ id, invitationId }),
})

beforeEach(() => {
  calls.length = 0
  reply = { status: 200, body: { ok: true } }
})

describe('BFF das instituições', () => {
  test('a lista repassa só o tipo do vocabulário', async () => {
    await list.GET(req('/api/admin/institutions?kind=clinica'))
    await list.GET(req('/api/admin/institutions?kind=hospital'))
    await list.GET(req('/api/admin/institutions'))
    expect(calls.map((c) => [c.path, c.query])).toEqual([
      [BASE, { kind: 'clinica' }],
      [BASE, { kind: undefined }],
      [BASE, { kind: undefined }],
    ])
  })

  test('criar, trocar a situação, código, entrada e convite levam só os campos do contrato', async () => {
    await list.POST(
      req('/api/admin/institutions', 'POST', {
        kind: 'escola',
        name: 'Escola Jatobá',
        contractModes: ['codigo'],
        document: null,
        createdBy: 'forjado',
      }),
    )
    await one.PATCH(req(`/x`, 'PATCH', { status: 'em_uso', slug: 'forjado' }), ctx(ID))
    await codes.POST(req('/x', 'POST', { code: '  GIRASSOL-CRIAR ' }), ctx(ID))
    await codes.POST(req('/x', 'POST', { code: '   ' }), ctx(ID))
    await entries.POST(req('/x', 'POST', { reason: 'Ajuda com as turmas', actorId: 'x' }), ctx(ID))
    await invitations.POST(
      req('/x', 'POST', { email: 'paula@exemplo.com.br', role: 'professor', status: 'active' }),
      ctx(ID),
    )
    expect(calls.map((c) => [c.method, c.path, c.body])).toEqual([
      [
        'POST',
        BASE,
        { kind: 'escola', name: 'Escola Jatobá', contractModes: ['codigo'], document: null },
      ],
      ['PATCH', `${BASE}/${ID}`, { status: 'em_uso' }],
      ['POST', `${BASE}/${ID}/codes`, { code: 'GIRASSOL-CRIAR' }],
      ['POST', `${BASE}/${ID}/codes`, {}],
      ['POST', `${BASE}/${ID}/entries`, { reason: 'Ajuda com as turmas' }],
      ['POST', `${BASE}/${ID}/invitations`, { email: 'paula@exemplo.com.br', role: 'professor' }],
    ])
  })

  test('detalhe, pessoas, reenviar e cancelar vão aos caminhos do contrato', async () => {
    await one.GET(req('/x'), ctx(ID))
    await people.GET(req('/x'), ctx(ID))
    await resend.POST(req('/x', 'POST'), ctx2(ID, INV))
    await revoke.POST(req('/x', 'POST'), ctx2(ID, INV))
    expect(calls.map((c) => [c.method, c.path])).toEqual([
      ['GET', `${BASE}/${ID}`],
      ['GET', `${BASE}/${ID}/people`],
      ['POST', `${BASE}/${ID}/invitations/${INV}/resend`],
      ['POST', `${BASE}/${ID}/invitations/${INV}/revoke`],
    ])
  })

  test('id fora do formato para no BFF com 404, sem ir ao gateway', async () => {
    const responses = [
      await one.GET(req('/x'), ctx('../../auth')),
      await people.GET(req('/x'), ctx('abc')),
      await invitations.POST(req('/x', 'POST', {}), ctx('abc')),
      await resend.POST(req('/x', 'POST'), ctx2(ID, 'nao-e-uuid')),
      await revoke.POST(req('/x', 'POST'), ctx2('abc', INV)),
    ]
    expect(responses.map((r) => r.status)).toEqual([404, 404, 404, 404, 404])
    const body = (await responses[0]?.json()) as { error: { code: string } }
    expect(body.error.code).toBe('INSTITUTION_NOT_FOUND')
    expect(calls).toHaveLength(0)
  })

  test('o erro do serviço chega à tela com o código e a frase; corpo estranho vira genérico', async () => {
    reply = {
      status: 409,
      body: { error: { code: 'INVITATION_EXISTS', message: 'Convite pendente.' } },
    }
    let res = await invitations.POST(
      req('/x', 'POST', { email: 'a@b.co', role: 'gestao' }),
      ctx(ID),
    )
    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({
      error: { code: 'INVITATION_EXISTS', message: 'Convite pendente.' },
    })
    reply = { status: 502, body: '<html>bad gateway</html>' }
    res = await revoke.POST(req('/x', 'POST'), ctx2(ID, INV))
    expect(res.status).toBe(502)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('UPSTREAM_ERROR')
  })
})

describe('réguas da tela', () => {
  test('quem cuida do espaço: gestão na escola, coordenação na clínica e na parceira', () => {
    expect(lib.stewardRoleFor('escola')).toBe('gestao')
    expect(lib.stewardRoleFor('clinica')).toBe('coordenacao')
    expect(lib.stewardRoleFor('parceira')).toBe('coordenacao')
  })

  test('as ações de cada situação', () => {
    expect(lib.personActions('pending')).toEqual(['resend', 'cancel'])
    expect(lib.personActions('expired')).toEqual(['resend', 'cancel'])
    expect(lib.personActions('active')).toEqual(['remove'])
    expect(lib.personActions('ended')).toEqual([])
    expect(lib.personActions('revoked')).toEqual([])
  })

  test('os recados dos erros do contrato', () => {
    const msg = lib.institutionErrorMessage
    expect(msg({ status: 409, code: 'INVITATION_EXISTS', message: 'x' })).toContain('Reenviar')
    expect(msg({ status: 409, code: 'PERSON_ALREADY_ACTIVE', message: 'x' })).toContain(
      'já faz parte',
    )
    expect(msg({ status: 409, code: 'INSTITUTION_CODE_TAKEN', message: 'x' })).toContain(
      'já está em uso',
    )
    // A frase da regra vem do servidor.
    expect(msg({ status: 400, code: 'INSTITUTION_INVALID', message: 'CNPJ inválido.' })).toBe(
      'CNPJ inválido.',
    )
    // Instituição pausada ou encerrada: a frase do servidor (com uma de reserva sem ela).
    expect(
      msg({ status: 409, code: 'INSTITUTION_UNAVAILABLE', message: 'Esta instituição pausou.' }),
    ).toBe('Esta instituição pausou.')
    expect(msg({ status: 409, code: 'INSTITUTION_UNAVAILABLE' })).toBe(
      'Esta instituição não está recebendo pessoas agora.',
    )
    expect(msg({ status: 409, code: 'INVITATION_UNAVAILABLE', message: 'x' })).toContain(
      'aceito, retirado ou cancelado',
    )
    expect(msg({ status: 502, code: 'UPSTREAM_ERROR', message: 'x' })).toContain('Tente de novo')
    expect(msg({ status: 429, code: 'RATE_LIMITED', message: 'x' })).toContain('Espere um minuto')
    expect(msg({ status: 404, code: 'NOT_FOUND', message: 'Rota não encontrada' })).toContain(
      'ainda não estão ligadas',
    )
    expect(msg(null, 'Não deu.')).toBe('Não deu.')
  })

  test('convite aberto do mesmo e-mail (para o Reenviar) e o CNPJ com pontuação', () => {
    const person = (over: Partial<InstitutionPersonView>): InstitutionPersonView => ({
      invitationId: INV,
      email: 'paula@exemplo.com.br',
      role: 'professor',
      status: 'pending',
      userId: null,
      name: null,
      invitedAt: '2026-11-28T12:00:00.000Z',
      expiresAt: '2026-12-12T12:00:00.000Z',
      acceptedAt: null,
      endedAt: null,
      ...over,
    })
    const list = [
      person({ status: 'revoked', invitationId: 'velho' }),
      person({ status: 'expired' }),
    ]
    expect(lib.openInvitationFor(list, ' Paula@Exemplo.com.br ')?.status).toBe('expired')
    expect(lib.openInvitationFor([person({ status: 'active' })], 'paula@exemplo.com.br')).toBeNull()
    expect(lib.formatCnpj('12ABC34501DE35')).toBe('12.ABC.345/01DE-35')
    expect(lib.formatCnpj('11222333000181')).toBe('11.222.333/0001-81')
    expect(lib.formatCnpj('curto')).toBe('curto')
  })
})

describe('lote 16: o BFF do plano de cortesia', () => {
  const COURTESY = '5b6c7d8e-9f0a-4b1c-8d2e-3f4a5b6c7d8e'
  const ctxC = (id: string, courtesyId: string) => ({
    params: Promise.resolve({ id, courtesyId }),
  })

  test('ler, contar de novo, indicar, cancelar e parar vão aos caminhos do contrato', async () => {
    await courtesy.GET(req('/x'), ctx(ID))
    await recount.POST(req('/x', 'POST'), ctx(ID))
    await courtesies.POST(
      req('/x', 'POST', {
        email: 'familia@exemplo.com.br',
        childName: 'Theo Lima',
        reason: 'A coordenação pediu pelo telefone.',
        indicatedVia: 'instituicao',
        slot: 3,
      }),
      ctx(ID),
    )
    await courtesyCancel.POST(req('/x', 'POST'), ctxC(ID, COURTESY))
    await courtesyStop.POST(req('/x', 'POST'), ctxC(ID, COURTESY))
    expect(calls.map((c) => [c.method, c.path, c.body])).toEqual([
      ['GET', `${BASE}/${ID}/courtesy`, undefined],
      ['POST', `${BASE}/${ID}/courtesy/recount`, {}],
      [
        'POST',
        `${BASE}/${ID}/courtesies`,
        // Só os campos do contrato: a vaga e quem indicou são do servidor.
        {
          email: 'familia@exemplo.com.br',
          childName: 'Theo Lima',
          reason: 'A coordenação pediu pelo telefone.',
        },
      ],
      ['POST', `${BASE}/${ID}/courtesies/${COURTESY}/cancel`, {}],
      ['POST', `${BASE}/${ID}/courtesies/${COURTESY}/stop`, {}],
    ])
  })

  test('id fora do formato para no BFF com 404, sem ir ao gateway', async () => {
    const responses = [
      await courtesy.GET(req('/x'), ctx('abc')),
      await recount.POST(req('/x', 'POST'), ctx('abc')),
      await courtesies.POST(req('/x', 'POST', {}), ctx('../auth')),
      await courtesyCancel.POST(req('/x', 'POST'), ctxC(ID, 'nao-e-uuid')),
      await courtesyStop.POST(req('/x', 'POST'), ctxC('abc', COURTESY)),
    ]
    expect(responses.map((r) => r.status)).toEqual([404, 404, 404, 404, 404])
    const codes = await Promise.all(
      responses.map(async (r) => ((await r.json()) as { error: { code: string } }).error.code),
    )
    expect(codes).toEqual([
      'INSTITUTION_NOT_FOUND',
      'INSTITUTION_NOT_FOUND',
      'INSTITUTION_NOT_FOUND',
      'COURTESY_NOT_FOUND',
      'INSTITUTION_NOT_FOUND',
    ])
    expect(calls).toHaveLength(0)
  })

  test('a vista e o erro do serviço chegam à tela como vieram', async () => {
    const view = {
      institution: { id: ID, name: 'Clínica Girassol', kind: 'clinica' },
      payingFamilies: 7,
      countedOn: '2026-12-03',
      slots: 0,
      open: 0,
      canIndicate: false,
      indicateBlocked: 'sem-vaga',
      courtesies: [],
    }
    reply = { status: 200, body: view }
    let res = await courtesy.GET(req('/x'), ctx(ID))
    expect(await res.json()).toEqual(view)
    reply = {
      status: 409,
      body: {
        error: {
          code: 'COURTESY_NO_SLOT',
          message:
            'Ainda não há plano de cortesia livre. Um plano chega a cada 20 famílias pagantes pelo código.',
        },
      },
    }
    res = await courtesies.POST(
      req('/x', 'POST', { email: 'a@b.co', childName: 'Theo', reason: 'x'.repeat(10) }),
      ctx(ID),
    )
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('COURTESY_NO_SLOT')
  })

  test('os recados dos erros da cortesia: a frase do servidor, com a do contrato de reserva', () => {
    const msg = lib.institutionErrorMessage
    expect(
      msg({
        status: 409,
        code: 'COURTESY_UNAVAILABLE',
        message: 'A Clínica Girassol não está oferecendo o plano pelo código agora.',
      }),
    ).toBe('A Clínica Girassol não está oferecendo o plano pelo código agora.')
    expect(msg({ status: 409, code: 'COURTESY_NO_SLOT' })).toBe(
      'Ainda não há plano de cortesia livre. Um plano chega a cada 20 famílias pagantes pelo código.',
    )
    expect(msg({ status: 409, code: 'COURTESY_EXISTS' })).toBe(
      'Já existe uma indicação aberta para este e-mail.',
    )
    expect(
      msg({
        status: 409,
        code: 'COURTESY_STATE',
        message: 'Esta indicação já foi aceita ou encerrada.',
      }),
    ).toBe('Esta indicação já foi aceita ou encerrada.')
    expect(msg({ status: 409, code: 'COURTESY_COUNT_BUSY', message: '' })).toBe(
      'A contagem está rodando agora. Tente de novo em instantes.',
    )
    expect(msg({ status: 404, code: 'COURTESY_NOT_FOUND' })).toBe('Não encontramos esta cortesia.')
    expect(
      msg({ status: 400, code: 'COURTESY_INVALID', message: 'Confira o e-mail do responsável.' }),
    ).toBe('Confira o e-mail do responsável.')
    // Código desconhecido: a frase genérica da tela.
    expect(msg({ status: 409, code: 'COURTESY_OUTRA_COISA', message: 'x' }, 'Não deu.')).toBe(
      'Não deu.',
    )
  })

  test('as réguas do bloco: o código do e-mail, as vagas, quem indicou, os meses e a falha', () => {
    const code = (
      over: Partial<{ code: string; status: 'active' | 'disabled'; createdAt: string }>,
    ) => ({
      id: 'c',
      code: 'GIRASSOL-CRIAR',
      status: 'active' as 'active' | 'disabled',
      createdAt: '2026-11-28T12:00:00.000Z',
      ...over,
    })
    expect(
      lib.oldestActiveCode([
        code({ code: 'GIRASSOL-NOVO', createdAt: '2026-11-29T12:00:00.000Z' }),
        code({ code: 'GIRASSOL-VELHO', status: 'disabled', createdAt: '2026-11-01T12:00:00.000Z' }),
        code({ code: 'GIRASSOL-CRIAR' }),
      ]),
    ).toBe('GIRASSOL-CRIAR')
    expect(lib.oldestActiveCode([code({ status: 'disabled' })])).toBeNull()
    expect(lib.courtesyFreeSlots({ slots: 2, open: 1 })).toBe(1)
    expect(lib.courtesyFreeSlots({ slots: 1, open: 3 })).toBe(0)
    expect(lib.courtesyFreeSlotsText(1)).toBe('Bolsista ainda não indicado.')
    expect(lib.courtesyFreeSlotsText(2)).toBe('2 bolsistas ainda não indicados.')
    expect(lib.courtesyFreeSlotsText(0)).toBeNull()
    expect(lib.courtesyBlockedText('sem-codigo', 'Clínica Girassol')).toBe(
      'A Clínica Girassol ainda não tem um código ativo para as famílias.',
    )
    expect(lib.courtesyBlockedText('instituicao-indisponivel', 'Colégio Araucária')).toBe(
      'O Colégio Araucária não está oferecendo o plano pelo código agora.',
    )
    expect(lib.courtesyBlockedText('sem-vaga', 'Clínica Girassol')).toBeNull()
    expect(lib.courtesyFormNote('Clínica Girassol')).toBe(
      'A família recebe um e-mail com o link do código da Clínica Girassol. Ela entra com este e-mail e faz a inscrição sem pagar. A indicação vale por 30 dias.',
    )
    expect(
      lib.courtesyIndicatedMessage({ emailSent: true, email: 'a@b.co', code: 'GIRASSOL-CRIAR' }),
    ).toBe('Indicação feita. Mandamos o e-mail para a@b.co.')
    expect(
      lib.courtesyIndicatedMessage({ emailSent: false, email: 'a@b.co', code: 'GIRASSOL-CRIAR' }),
    ).toBe(
      'Indicação feita, mas o e-mail não saiu. Avise a família para entrar pelo código GIRASSOL-CRIAR com o e-mail a@b.co.',
    )
    expect(lib.courtesyIndicatedByText({ indicatedVia: 'equipe', indicatedByName: 'Marina' })).toBe(
      'Indicada pela equipe (Marina).',
    )
    expect(
      lib.courtesyIndicatedByText({ indicatedVia: 'instituicao', indicatedByName: null }),
    ).toBe('Indicada pela instituição.')
    expect(lib.courtesyMonthLabel('2026-12')).toBe('dezembro de 2026')
    const grant = (month: string, status: 'pendente' | 'liberada' | 'recusada', attempts = 1) => ({
      month,
      status,
      attempts,
    })
    expect(
      lib.courtesyGrantsText([grant('2027-01', 'liberada'), grant('2026-12', 'liberada')]),
    ).toBe('Meses liberados: dezembro de 2026 e janeiro de 2027.')
    expect(lib.courtesyGrantsText([grant('2026-12', 'liberada')])).toBe(
      'Mês liberado: dezembro de 2026.',
    )
    expect(lib.courtesyGrantsText([grant('2026-12', 'pendente')])).toBeNull()
    expect(
      lib.courtesyGrantIssue([grant('2026-12', 'liberada'), grant('2027-01', 'pendente', 3)]),
    ).toBe('O members não respondeu na última tentativa.')
    expect(lib.courtesyGrantIssue([grant('2027-01', 'pendente', 0)])).toBeNull()
    expect(lib.courtesyGrantIssue([grant('2027-01', 'recusada')])).toBe(
      'O members recusou a liberação de janeiro de 2027.',
    )
    expect(lib.courtesyStopDialog({ childName: 'Theo L.', lastDay: '2026-12-31' })).toEqual({
      title: 'Parar a renovação do plano de cortesia de Theo L.?',
      message:
        'O plano vale até 31 de dezembro e não é renovado. Depois disso, a vaga volta e dá para indicar outra família.',
    })
  })
})

describe('lote 17: o BFF do mural da instituição', () => {
  test('ler e mudar vão ao caminho do contrato; o POST leva só on e reason', async () => {
    await muralRoute.GET(req('/x'), ctx(ID))
    await muralRoute.POST(
      req('/x', 'POST', {
        on: true,
        reason: 'A coordenação pediu por e-mail.',
        consents: 99,
        kind: 'escola',
      }),
      ctx(ID),
    )
    expect(calls.map((c) => [c.method, c.path, c.body])).toEqual([
      ['GET', `${BASE}/${ID}/mural`, undefined],
      ['POST', `${BASE}/${ID}/mural`, { on: true, reason: 'A coordenação pediu por e-mail.' }],
    ])
  })

  test('id fora do formato para no BFF com 404, sem ir ao gateway', async () => {
    const responses = [
      await muralRoute.GET(req('/x'), ctx('abc')),
      await muralRoute.POST(req('/x', 'POST', { on: true, reason: 'x'.repeat(10) }), ctx('../hub')),
    ]
    expect(responses.map((r) => r.status)).toEqual([404, 404])
    expect(calls).toHaveLength(0)
  })

  test('a vista e o erro do serviço chegam à tela como vieram', async () => {
    const view = {
      kind: 'clinica',
      toggleable: true,
      on: true,
      consents: 4,
      syncedAt: null,
      pendingSync: true,
    }
    reply = { status: 200, body: view }
    let res = await muralRoute.GET(req('/x'), ctx(ID))
    expect(await res.json()).toEqual(view)
    reply = {
      status: 409,
      body: {
        error: { code: 'MURAL_NOT_CLINIC', message: 'Só o mural da clínica liga e desliga.' },
      },
    }
    res = await muralRoute.POST(req('/x', 'POST', { on: false, reason: 'x'.repeat(10) }), ctx(ID))
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('MURAL_NOT_CLINIC')
  })

  test('o recado do MURAL_NOT_CLINIC', () => {
    expect(
      lib.institutionErrorMessage({ status: 409, code: 'MURAL_NOT_CLINIC', message: 'x' }),
    ).toBe('Só o mural da clínica liga e desliga.')
  })
})

describe('lote 18: o BFF das tarefas e planos da instituição', () => {
  const counts = { rascunho: 1, agendada: 0, em_andamento: 2, prazo_encerrado: 0, encerrada: 0 }
  const item: InstitutionAssignmentsAdminView['items'][number] = {
    id: 'a1',
    kind: 'tarefa',
    lessonSetTitle: 'Nave Contra Asteroides, aulas 1 a 3',
    recipients: 28,
    phase: 'em_andamento',
    startsAt: '2026-09-03T03:00:00.000Z',
    dueAt: '2026-09-15T03:00:00.000Z',
    resultsRecordedAt: null,
    createdByRole: 'professor',
  }

  test('lê o caminho do contrato e remonta a vista: nome, objetivo e fatos nunca passam', async () => {
    reply = {
      status: 200,
      body: {
        counts: { ...counts, extra: 9 },
        items: [
          {
            ...item,
            childName: 'Theo Lima',
            recipientsList: [{ profileId: 'p1', childName: 'Theo Lima' }],
            objective: 'Ganhar confiança',
            facts: { lessonsDone: 2 },
          },
        ],
        children: ['Theo Lima'],
      },
    }
    const res = await assignmentsRoute.GET(req('/x'), ctx(ID))
    expect(calls.map((c) => [c.method, c.path, c.body])).toEqual([
      ['GET', `${BASE}/${ID}/assignments`, undefined],
    ])
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ counts, items: [item] })
  })

  test('id fora do formato para no BFF com 404, sem ir ao gateway', async () => {
    const res = await assignmentsRoute.GET(req('/x'), ctx('../members'))
    expect(res.status).toBe(404)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      'INSTITUTION_NOT_FOUND',
    )
    expect(calls).toHaveLength(0)
  })

  test('o erro do serviço chega com o código e a frase; a vista fora da forma vira 502', async () => {
    reply = {
      status: 404,
      body: { error: { code: 'INSTITUTION_NOT_FOUND', message: 'Instituição não encontrada.' } },
    }
    let res = await assignmentsRoute.GET(req('/x'), ctx(ID))
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({
      error: { code: 'INSTITUTION_NOT_FOUND', message: 'Instituição não encontrada.' },
    })
    reply = { status: 200, body: { counts, items: [{ ...item, phase: 'aberta' }] } }
    res = await assignmentsRoute.GET(req('/x'), ctx(ID))
    expect(res.status).toBe(502)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('UPSTREAM_ERROR')
  })

  test('a guarda da vista: a fase ausente conta zero; item ou contagem torta recusam tudo', () => {
    const view = lib.institutionAssignmentsAdminViewOf
    expect(view({ counts: { em_andamento: 2 }, items: [] })).toEqual({
      counts: { rascunho: 0, agendada: 0, em_andamento: 2, prazo_encerrado: 0, encerrada: 0 },
      items: [],
    })
    expect(view({ counts, items: [{ ...item, kind: 'plano', dueAt: null }] })?.items).toEqual([
      { ...item, kind: 'plano', dueAt: null },
    ])
    expect(view({ counts: { ...counts, rascunho: -1 }, items: [] })).toBeNull()
    expect(view({ counts, items: [{ ...item, recipients: '28' }] })).toBeNull()
    expect(view({ counts, items: [{ ...item, kind: 'curso' }] })).toBeNull()
    expect(view({ counts, items: [{ ...item, startsAt: 'ontem' }] })).toBeNull()
    expect(view({ counts, items: [{ ...item, createdByRole: 'aluno' }] })).toBeNull()
    expect(view({ counts })).toBeNull()
    expect(view(null)).toBeNull()
    expect(lib.assignmentsTotal(counts)).toBe(3)
  })
})
