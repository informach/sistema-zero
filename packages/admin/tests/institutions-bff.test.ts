import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { InstitutionPersonView } from '@sistemazero/core/institutions'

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
