import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * A2: o BFF das telas da gestão (`/api/escola/*`) e o aceite do convite (G1). A sessão, a borda e o
 * Auth são dublês: aqui se prova o que o BFF decide (quem chama, a escola da sessão, os campos do
 * corpo e a ordem do aceite), não o serviço das escolas.
 */
const ESCOLA = '11111111-1111-4111-8111-111111111111'
const PESSOA = '22222222-2222-4222-8222-222222222222'
const CONVITE = '33333333-3333-4333-8333-333333333333'

type Verdict = { ok: true; user: unknown } | { ok: false; expired?: boolean; unavailable?: boolean }
let verdict: Verdict
let access: string | null
let refreshed: 'renewed' | 'invalid'
const calls: Array<{ path: string; opts: Record<string, unknown> }> = []
let reply: { status: number; body: unknown } = { status: 200, body: { ok: true } }
const cookies: unknown[] = []
const authCalls: Array<{ path: string; body: Record<string, unknown> }> = []
let authReply: (path: string, body: Record<string, unknown>) => { status: number; body: unknown }

function user(role: string, app = 'escola') {
  return {
    id: PESSOA,
    app,
    firstName: 'Renata',
    institutions: [{ i: ESCOLA, k: 'escola', r: role }],
  }
}

const shellMock = {
  shell: {
    session: {
      getAccessToken: async () => access,
      getRefreshToken: async () => 'refresh',
      verifyAccessTokenLocally: async () => verdict,
      setSessionCookies: async (tokens: unknown) => {
        cookies.push(tokens)
      },
    },
    gateway: {
      refreshSession: async () => {
        if (refreshed === 'renewed') verdict = { ok: true, user: user('gestao') }
        return { state: refreshed }
      },
      tryRefresh: async () => null,
      gatewayFetch: async (path: string, opts: Record<string, unknown>) => {
        calls.push({ path, opts })
        return reply
      },
    },
  },
}
mock.module('server-only', () => ({}))
mock.module('@/server/shell-context', () => shellMock)
mock.module('../src/server/shell-context', () => shellMock)
mock.module('@sistemazero/member-shell/server/gateway', () => ({
  publicAuthPost: async (path: string, body: Record<string, unknown>) => {
    authCalls.push({ path, body })
    return authReply(path, body)
  },
  clientForwardHeaders: async () => ({}),
}))
mock.module('@sistemazero/member-shell/lib/env', () => ({
  getEnv: () => ({ GATEWAY_URL: 'http://borda.local' }),
}))
const realFetch = globalThis.fetch
afterAll(() => {
  globalThis.fetch = realFetch
})
const { dispatchSpaceRoute, matchSpaceRoute } = await import('../src/server/space-routes')
const { acceptInvitation } = await import('../src/server/invite')

function pedido(method: string, body?: unknown) {
  return new Request('http://escola.local/api/escola/x', {
    method,
    headers: { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}

beforeEach(() => {
  verdict = { ok: true, user: user('gestao') }
  access = 'access'
  refreshed = 'invalid'
  calls.length = 0
  cookies.length = 0
  authCalls.length = 0
  reply = { status: 200, body: { ok: true } }
})

describe('A2: as mutações do BFF do Escola', () => {
  test('a escola é a da sessão e o corpo leva só os campos da régua', async () => {
    reply = { status: 201, body: { emailSent: true } }
    const res = await dispatchSpaceRoute(
      pedido('POST', {
        email: 'beatriz@ipe.edu.br',
        role: 'professor',
        institutionId: 'outra',
        extra: 1,
      }),
      ['equipe', 'convites'],
    )
    expect([res.status, res.headers.get('cache-control')]).toEqual([201, 'private, no-store'])
    expect(await res.json()).toEqual({ emailSent: true })
    expect(calls).toEqual([
      {
        path: `/institutions/space/${ESCOLA}/school/invitations`,
        opts: { method: 'POST', body: { email: 'beatriz@ipe.edu.br', role: 'professor' } },
      },
    ])
  })

  test('a função da tela: a coordenação não convida; o professor não mexe nas turmas', async () => {
    verdict = { ok: true, user: user('coordenacao') }
    const convite = await dispatchSpaceRoute(
      pedido('POST', { email: 'a@b.cd', role: 'professor' }),
      ['equipe', 'convites'],
    )
    expect(convite.status).toBe(403)
    expect((await convite.json()).error.message).toBe('Esta parte é da gestão da escola.')
    verdict = { ok: true, user: user('professor') }
    const turma = await dispatchSpaceRoute(pedido('POST'), ['turmas', CONVITE, 'encerrar'])
    expect(turma.status).toBe(403)
    expect(calls).toEqual([])
  })

  test('sem sessão 401; sessão de outro app 403; access vencido renova uma vez', async () => {
    access = null
    expect(
      (await dispatchSpaceRoute(pedido('POST'), ['tablets', CONVITE, 'desligar'])).status,
    ).toBe(401)
    access = 'access'
    verdict = { ok: true, user: user('gestao', 'familia') }
    expect(
      (await dispatchSpaceRoute(pedido('POST'), ['tablets', CONVITE, 'desligar'])).status,
    ).toBe(403)
    verdict = { ok: false, expired: true }
    refreshed = 'renewed'
    const renovado = await dispatchSpaceRoute(pedido('POST'), ['tablets', CONVITE, 'desligar'])
    expect(renovado.status).toBe(200)
    expect(calls.at(-1)?.path).toBe(
      `/institutions/space/${ESCOLA}/school/devices/${CONVITE}/revoke`,
    )
    verdict = { ok: false, expired: true }
    refreshed = 'invalid'
    expect(
      (await dispatchSpaceRoute(pedido('POST'), ['tablets', CONVITE, 'desligar'])).status,
    ).toBe(503)
  })

  test('caminho desconhecido ou id torto é 404; corpo torto é 400; a recusa do serviço volta igual', async () => {
    expect(matchSpaceRoute('POST', ['turmas', 'nao-e-uuid', 'encerrar'])).toBeNull()
    expect((await dispatchSpaceRoute(pedido('POST'), ['qualquer'])).status).toBe(404)
    expect((await dispatchSpaceRoute(pedido('GET'), ['equipe', 'convites'])).status).toBe(404)
    const torto = await dispatchSpaceRoute(pedido('POST', { classId: 'turma' }), [
      'matriculas',
      CONVITE,
      'mudar',
    ])
    expect(torto.status).toBe(400)
    reply = { status: 409, body: { error: { code: 'TEACHER_LIMIT', message: 'O plano tem 4.' } } }
    const limite = await dispatchSpaceRoute(pedido('PUT'), [
      'turmas',
      CONVITE,
      'professores',
      PESSOA,
    ])
    expect([limite.status, (await limite.json()).error.code]).toEqual([409, 'TEACHER_LIMIT'])
    expect(calls.at(-1)).toEqual({
      path: `/institutions/space/${ESCOLA}/school/classes/${CONVITE}/teachers/${PESSOA}`,
      opts: { method: 'PUT', body: {} },
    })
  })

  test('trilhas por faixa: a turma leva a faixa e o ranking; o PATCH só mexe nos dois', async () => {
    reply = { status: 201, body: { class: { id: CONVITE } } }
    const ANO = '7c9e6679-7425-40de-944b-e07fc1f90ae7'
    const criada = await dispatchSpaceRoute(
      pedido('POST', {
        schoolYearId: ANO,
        name: '2º A',
        grade: 'ef2',
        shift: 'manha',
        ageBand: 'faisca',
        rankingEnabled: true,
      }),
      ['turmas'],
    )
    expect(criada.status).toBe(201)
    expect(calls.at(-1)?.opts.body).toEqual({
      schoolYearId: ANO,
      name: '2º A',
      grade: 'ef2',
      shift: 'manha',
      ageBand: 'faisca',
      rankingEnabled: true,
    })
    reply = { status: 200, body: { class: { id: CONVITE } } }
    const editada = await dispatchSpaceRoute(
      pedido('PATCH', { rankingEnabled: false, name: 'outro', capacity: 10 }),
      ['turmas', CONVITE],
    )
    expect(editada.status).toBe(200)
    expect(calls.at(-1)).toEqual({
      path: `/institutions/space/${ESCOLA}/school/classes/${CONVITE}`,
      opts: { method: 'PATCH', body: { rankingEnabled: false } },
    })
    const torta = await dispatchSpaceRoute(pedido('PATCH', { rankingEnabled: 'sim' }), [
      'turmas',
      CONVITE,
    ])
    expect(torta.status).toBe(400)
    verdict = { ok: true, user: user('professor') }
    expect(
      (await dispatchSpaceRoute(pedido('PATCH', { rankingEnabled: true }), ['turmas', CONVITE]))
        .status,
    ).toBe(403)
  })

  test('a planilha vai com o teto de 512 KB e o prazo maior', async () => {
    reply = { status: 201, body: { batch: { id: CONVITE } } }
    const csv = `nome;turma;nascimento\n${'Ana;5º B;14/03/2016\n'.repeat(1000)}`
    const res = await dispatchSpaceRoute(pedido('POST', { fileName: 'alunos.csv', csv }), [
      'planilhas',
    ])
    expect(res.status).toBe(201)
    expect(calls[0]?.opts).toMatchObject({ method: 'POST', timeoutMs: 35_000 })
    const grande = await dispatchSpaceRoute(pedido('POST', { csv: 'x'.repeat(600_000) }), [
      'planilhas',
    ])
    expect(grande.status).toBe(413)
  })
})

describe('A2: o aceite do convite (G1)', () => {
  const token = 'a'.repeat(43)
  const tokens = (tag: string) => ({
    accessToken: `access-${tag}`,
    refreshToken: `refresh-${tag}`,
    tokenType: 'Bearer',
    expiresIn: 900,
    refreshExpiresIn: 3600,
  })
  let fetched: Array<{ url: string; auth: string | null; body: string }>
  let acceptStatus: number
  /** O convite que a consulta pública devolve (`null`: 404). */
  let invitation: Record<string, unknown> | null
  const lookup = () =>
    invitation
      ? { status: 200, body: { invitation } }
      : { status: 404, body: { error: { code: 'INVITATION_NOT_FOUND' } } }
  beforeEach(() => {
    fetched = []
    acceptStatus = 200
    invitation = {
      institutionName: 'Escola Ipê Amarelo',
      institutionKind: 'escola',
      role: 'professor',
      emailHint: 'no***@ipe.edu.br',
      state: 'valid',
    }
    globalThis.fetch = (async (url: URL | string, init?: RequestInit) => {
      const headers = new Headers(init?.headers)
      fetched.push({
        url: String(url),
        auth: headers.get('authorization'),
        body: String(init?.body),
      })
      return Response.json(
        acceptStatus === 200
          ? { institutionId: ESCOLA, role: 'professor' }
          : {
              error: { code: 'INVITATION_EMAIL_MISMATCH', message: 'Entre com pa***@ipe.edu.br.' },
            },
        { status: acceptStatus },
      )
    }) as typeof fetch
    authReply = (path, body) => {
      if (path === '/institutions/invitations/lookup') return lookup()
      if (path === '/auth/login' && body.app === 'escola')
        return { status: 200, body: { tokens: tokens('escola') } }
      if (path === '/auth/login') return { status: 200, body: { tokens: tokens('passagem') } }
      if (path === '/auth/register') return { status: 201, body: { tokens: tokens('passagem') } }
      return { status: 200, body: { ok: true } }
    }
  })

  test('entra sem app, aceita com o Bearer de passagem, encerra a passagem e abre o Escola', async () => {
    const outcome = await acceptInvitation({
      token,
      mode: 'entrar',
      email: ' Paula@Ipe.edu.br ',
      password: 'segredo',
    })
    expect(outcome).toEqual({ kind: 'accepted', session: true })
    expect(authCalls.map((c) => [c.path, c.body.app ?? null])).toEqual([
      ['/auth/login', null],
      ['/auth/logout', null],
      ['/auth/login', 'escola'],
    ])
    expect(authCalls[0]?.body.email).toBe('paula@ipe.edu.br')
    expect(authCalls[1]?.body).toEqual({ refreshToken: 'refresh-passagem', allSessions: false })
    expect(fetched).toEqual([
      {
        url: 'http://borda.local/institutions/invitations/accept',
        auth: 'Bearer access-passagem',
        body: JSON.stringify({ token }),
      },
    ])
    // Só a sessão do Escola vira cookie.
    expect(cookies).toEqual([tokens('escola')])
  })

  test('criar a conta usa o cadastro; e-mail já cadastrado manda entrar', async () => {
    expect(
      await acceptInvitation({
        token,
        mode: 'criar',
        email: 'nova@ipe.edu.br',
        password: 'segredo-longo',
        firstName: 'Bia',
        lastName: 'Alves',
      }),
    ).toEqual({ kind: 'accepted', session: true })
    // Revisão da A2: o convite é conferido antes do cadastro.
    expect(authCalls[0]).toEqual({ path: '/institutions/invitations/lookup', body: { token } })
    expect(authCalls[1]).toMatchObject({
      path: '/auth/register',
      body: { firstName: 'Bia', lastName: 'Alves', source: 'escola-convite' },
    })
    authReply = (path) =>
      path === '/institutions/invitations/lookup'
        ? lookup()
        : { status: 409, body: { error: { code: 'EMAIL_ALREADY_IN_USE' } } }
    const outcome = await acceptInvitation({
      token,
      mode: 'criar',
      email: 'nova@ipe.edu.br',
      password: 'segredo-longo',
      firstName: 'Bia',
      lastName: 'Alves',
    })
    expect(outcome).toMatchObject({ kind: 'refused', status: 409, code: 'EMAIL_ALREADY_IN_USE' })
  })

  test('revisão da A2: criar confere o convite e o e-mail antes de cadastrar a conta', async () => {
    const criar = (email: string) =>
      acceptInvitation({
        token,
        mode: 'criar',
        email,
        password: 'segredo-longo',
        firstName: 'Bia',
        lastName: 'Alves',
      })
    const cadastros = () => authCalls.filter((c) => c.path === '/auth/register').length

    // O e-mail digitado precisa ser o do convite (a dica mascarada), sem diferença de caixa ou
    // espaço; outro e-mail nem chega ao cadastro.
    expect(await criar('outra@ipe.edu.br')).toEqual({
      kind: 'refused',
      status: 409,
      code: 'INVITATION_EMAIL_MISMATCH',
      message: 'Este convite foi enviado para no***@ipe.edu.br. Crie a conta com esse e-mail.',
    })
    expect(await criar('nova@outra.edu.br')).toMatchObject({ code: 'INVITATION_EMAIL_MISMATCH' })
    expect(cadastros()).toBe(0)

    // O convite que não vale mais recusa com a frase de cada situação.
    const casos: Array<[string, number, string, string]> = [
      ['expired', 410, 'INVITATION_EXPIRED', 'Este convite venceu.'],
      ['used', 409, 'INVITATION_UNAVAILABLE', 'Este convite já foi aceito.'],
      ['revoked', 409, 'INVITATION_UNAVAILABLE', 'Este convite foi cancelado.'],
      ['ended', 409, 'INVITATION_UNAVAILABLE', 'Este convite não vale mais.'],
      ['unavailable', 409, 'INVITATION_UNAVAILABLE', 'A escola está pausada agora.'],
    ]
    for (const [state, status, code, frase] of casos) {
      invitation = { ...invitation, state }
      const recusa = await criar('nova@ipe.edu.br')
      expect(recusa).toMatchObject({ kind: 'refused', status, code })
      expect(recusa.kind === 'refused' && recusa.message.startsWith(frase)).toBe(true)
    }
    invitation = null
    expect(await criar('nova@ipe.edu.br')).toMatchObject({
      status: 404,
      code: 'INVITATION_NOT_FOUND',
    })
    expect(cadastros()).toBe(0)

    // Com o convite valendo, o e-mail com caixa e espaço diferentes passa.
    invitation = {
      institutionName: 'Escola Ipê Amarelo',
      institutionKind: 'escola',
      role: 'professor',
      emailHint: 'no***@ipe.edu.br',
      state: 'valid',
    }
    expect(await criar('  Nova@IPE.edu.br ')).toEqual({ kind: 'accepted', session: true })
    expect(cadastros()).toBe(1)
  })

  test('o convite recusado encerra a passagem e não abre sessão; a senha errada nem chega ao convite', async () => {
    acceptStatus = 409
    const recusado = await acceptInvitation({
      token,
      mode: 'entrar',
      email: 'outra@ipe.edu.br',
      password: 'segredo',
    })
    expect(recusado).toEqual({
      kind: 'refused',
      status: 409,
      code: 'INVITATION_EMAIL_MISMATCH',
      message: 'Entre com pa***@ipe.edu.br.',
    })
    expect(authCalls.map((c) => c.path)).toEqual(['/auth/login', '/auth/logout'])
    expect(cookies).toEqual([])
    authCalls.length = 0
    fetched.length = 0
    authReply = () => ({ status: 401, body: { error: { code: 'INVALID_CREDENTIALS' } } })
    const senha = await acceptInvitation({ token, mode: 'entrar', email: 'a@b.cd', password: 'x' })
    expect(senha).toMatchObject({ kind: 'refused', status: 401, code: 'INVALID_CREDENTIALS' })
    expect(fetched).toEqual([])
  })

  test('aceito, mas a sessão do Escola não abriu: a pessoa entra pelo login', async () => {
    authReply = (path, body) =>
      path === '/auth/login' && body.app === 'escola'
        ? { status: 503, body: null }
        : path === '/auth/login'
          ? { status: 200, body: { tokens: tokens('passagem') } }
          : { status: 200, body: {} }
    expect(
      await acceptInvitation({ token, mode: 'entrar', email: 'a@b.cd', password: 'x' }),
    ).toEqual({
      kind: 'accepted',
      session: false,
    })
    expect(cookies).toEqual([])
  })
})

describe('E-9: as oficinas da escola pelo BFF do Escola', () => {
  test('a delegação leva só os campos da régua; o professor não concede', async () => {
    reply = { status: 201, body: { delegation: { id: CONVITE } } }
    const corpo = {
      userId: CONVITE,
      label: 'monitor',
      actions: ['conduct', 'assist'],
      allClasses: true,
      classIds: [],
      formats: ['onsite'],
      startsOn: '2027-03-01',
      endsOn: '',
      staff: true,
    }
    const res = await dispatchSpaceRoute(pedido('POST', corpo), ['oficinas', 'delegacoes'])
    expect(res.status).toBe(201)
    expect(calls[0]).toEqual({
      path: `/institutions/space/${ESCOLA}/school/educator-delegations`,
      opts: {
        method: 'POST',
        body: {
          userId: CONVITE,
          label: 'monitor',
          actions: ['conduct', 'assist'],
          allClasses: true,
          classIds: [],
          formats: ['onsite'],
          startsOn: '2027-03-01',
          endsOn: null,
        },
      },
    })
    verdict = { ok: true, user: user('professor') }
    expect(
      (await dispatchSpaceRoute(pedido('POST', corpo), ['oficinas', 'delegacoes'])).status,
    ).toBe(403)
  })

  test('a agenda leva os encontros conferidos; tentar de novo e cancelar vão à agenda', async () => {
    const encontro = {
      lessonId: CONVITE,
      startsAt: '2027-03-10T14:00:00-03:00',
      endsAt: '2027-03-10T17:00:00.000Z',
    }
    reply = { status: 201, body: { schedule: { id: CONVITE } } }
    const res = await dispatchSpaceRoute(
      pedido('POST', {
        offeringId: CONVITE,
        offeringVersion: 1,
        classId: CONVITE,
        conductorUserIds: [CONVITE],
        encounters: [{ ...encontro, extra: 1 }],
      }),
      ['oficinas', 'agendas'],
    )
    expect(res.status).toBe(201)
    expect(calls[0]?.path).toBe(`/institutions/space/${ESCOLA}/school/workshop-schedules`)
    expect((calls[0]?.opts as { body: { encounters: unknown[] } }).body.encounters).toEqual([
      encontro,
    ])
    // Encontro torto é recusado antes do serviço.
    const torto = await dispatchSpaceRoute(
      pedido('POST', {
        offeringId: CONVITE,
        offeringVersion: 1,
        classId: CONVITE,
        conductorUserIds: [CONVITE],
        encounters: [{ lessonId: 'x', startsAt: '', endsAt: '' }],
      }),
      ['oficinas', 'agendas'],
    )
    expect(torto.status).toBe(400)
    // E-8: os dias de gravação vão ao serviço; valor que não é número inteiro é recusado aqui.
    calls.length = 0
    const gravar = (recordingRetentionDays: unknown) =>
      dispatchSpaceRoute(
        pedido('POST', {
          offeringId: CONVITE,
          offeringVersion: 1,
          classId: CONVITE,
          conductorUserIds: [CONVITE],
          encounters: [encontro],
          recordingRetentionDays,
        }),
        ['oficinas', 'agendas'],
      )
    expect((await gravar(30)).status).toBe(201)
    expect(
      (calls[0]?.opts as { body: { recordingRetentionDays?: number } }).body.recordingRetentionDays,
    ).toBe(30)
    expect((await gravar('30')).status).toBe(400)
    calls.length = 0
    expect((await gravar('')).status).toBe(201)
    expect('recordingRetentionDays' in (calls[0]?.opts as { body: object }).body).toBe(false)
    calls.length = 0
    reply = { status: 200, body: { schedule: { id: CONVITE } } }
    await dispatchSpaceRoute(pedido('POST'), ['oficinas', 'agendas', CONVITE, 'sincronizar'])
    await dispatchSpaceRoute(pedido('POST', { version: 2 }), [
      'oficinas',
      'agendas',
      CONVITE,
      'cancelar',
    ])
    expect(calls.map((call) => call.path)).toEqual([
      `/institutions/space/${ESCOLA}/school/workshop-schedules/${CONVITE}/sync`,
      `/institutions/space/${ESCOLA}/school/workshop-schedules/${CONVITE}/cancel`,
    ])
  })
})
