import { describe, expect, test } from 'bun:test'
import {
  enrollmentMuralOf,
  isCourtesyOfferView,
  isEnrollmentMuralView,
  isInstitutionEnrollmentOptionsView,
  isInstitutionEnrollmentView,
} from '../src/lib/institution-enrollment'
import type { SessionUser } from '../src/lib/types'
import {
  createInstitutionEnrollmentRoutes,
  type InstitutionEnrollmentRouteDeps,
} from '../src/routes/institution-enrollment'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'
import type { AuthTokens } from '../src/server/session'

/**
 * O BFF da inscrição pelo código (Famílias e Escolas, lote 14; contrato
 * `docs/familias-e-escolas/contratos/lote-14-codigo.md`, seções 2.2, 2.4 e 9.3).
 */

const accountId = '10000000-0000-4000-8000-000000000014'
const enrollmentId = '70000000-0000-4000-8000-000000000014'
const profileId = '80000000-0000-4000-8000-000000000014'
const parent: SessionUser = {
  id: accountId,
  email: 'responsavel@example.test',
  firstName: 'Marina',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  kids: { kind: 'parent', sessionId: 'parent-session', authenticatedAt: 123 },
}
const tokens: AuthTokens = {
  accessToken: 'access-kids',
  refreshToken: 'refresh-kids',
  tokenType: 'Bearer',
  expiresIn: 900,
  refreshExpiresIn: 2_592_000,
}
const enrollment = {
  id: enrollmentId,
  code: 'GIRASSOL-CRIAR',
  institutionName: 'Clínica Girassol',
  institutionKind: 'clinica',
  status: 'aguardando_pagamento',
  payable: true,
  child: { profileId: null, name: 'Theo Lima' },
  grade: null,
  professionalName: null,
  authorization: {
    version: 'inscricao-2026-12-v1',
    text: 'Autorizo a equipe da Clínica Girassol a ver o posto de Theo Lima.',
    at: '2026-11-29T12:00:00.000Z',
  },
  confirmedAt: null,
  endedAt: null,
  createdAt: '2026-11-29T12:00:00.000Z',
}
const codeView = (state: string) => ({
  code: {
    kind: 'instituicao',
    code: 'GIRASSOL-CRIAR',
    institutionName: 'Clínica Girassol',
    institutionKind: 'clinica',
    state,
  },
})

function reply<T>(body: unknown, status = 200): GatewayResponse<T> {
  return { body: body as T, status }
}

function post(path: string, body: unknown, crossSite = false) {
  return new Request(`https://kids.test${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'sec-fetch-site': crossSite ? 'cross-site' : 'same-origin',
    },
    body: JSON.stringify(body),
  })
}
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

function setup(audience: 'kids' | 'adult' = 'kids') {
  let user: SessionUser | null = parent
  let previousRefresh: string | null = null
  const saved: AuthTokens[] = []
  const loggedOut: string[] = []
  const publicCalls: { path: string; body: unknown }[] = []
  const fetches: { path: string; opts?: CallOpts }[] = []
  const hmac: { path: string; body: unknown }[] = []
  const logins: { email: string }[] = []
  const answers = {
    lookup: reply<unknown>(codeView('disponivel')),
    register: reply<unknown>(
      { tokens: { ...tokens, accessToken: 'access-main', refreshToken: 'refresh-main' } },
      201,
    ),
    login: reply<{ user?: { role: string }; tokens?: AuthTokens }>({
      user: { role: 'customer' },
      tokens,
    }),
    service: reply<unknown>({ enrollment }),
    funnel: reply<unknown>({
      outcome: 'confirmada',
      enrollment: { ...enrollment, status: 'confirmada' },
    }),
  }
  const deps: InstitutionEnrollmentRouteDeps = {
    audience,
    session: {
      audience,
      getSession: async () => user,
      getRefreshToken: async () => previousRefresh,
      setSessionCookies: async (value) => {
        saved.push(value)
      },
    },
    auth: {
      getMe: async () =>
        reply({
          user: {
            id: accountId,
            email: parent.email,
            firstName: 'Marina',
            lastName: 'Lima',
            status: 'active',
          },
        }),
    },
    publicPost: async <T>(path: string, body: unknown) => {
      publicCalls.push({ path, body })
      return (path === '/auth/register' ? answers.register : answers.lookup) as GatewayResponse<T>
    },
    gateway: {
      async gatewayFetch<T>(path: string, opts?: CallOpts) {
        fetches.push({ path, opts })
        return answers.service as GatewayResponse<T>
      },
      async gatewayFetchHmac<T>(path: string, opts?: CallOpts) {
        hmac.push({ path, body: opts?.body })
        return answers.funnel as GatewayResponse<T>
      },
      loginRequest: async (email: string) => {
        logins.push({ email })
        return answers.login
      },
      logoutRequest: async (refresh: string) => {
        loggedOut.push(refresh)
        return true
      },
    },
  }
  return {
    routes: createInstitutionEnrollmentRoutes(deps),
    answers,
    saved,
    loggedOut,
    publicCalls,
    fetches,
    hmac,
    logins,
    setUser: (value: SessionUser | null) => {
      user = value
    },
    setPreviousRefresh: (value: string | null) => {
      previousRefresh = value
    },
  }
}

const signup = {
  code: 'girassol criar',
  firstName: 'Marina',
  lastName: 'Lima',
  email: 'Marina@Example.test',
  phone: '(11) 98888-7777',
  password: 'senha-forte-123',
}

describe('lote 14: criar a conta pelo código (POST /api/codigo/conta)', () => {
  test('confere o código, registra, entra como responsável do Kids e grava a sessão', async () => {
    const q = setup()
    q.setUser(null)
    const response = await q.routes.institutionCodeSignup.POST(post('/api/codigo/conta', signup))
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ next: '/pais/codigo/GIRASSOL-CRIAR' })
    expect(q.publicCalls.map((c) => c.path)).toEqual([
      '/institutions/codes/lookup',
      '/auth/register',
    ])
    expect(q.publicCalls[0]?.body).toEqual({ code: 'GIRASSOL-CRIAR' })
    expect(q.publicCalls[1]?.body).toEqual({
      email: 'marina@example.test',
      password: signup.password,
      firstName: 'Marina',
      lastName: 'Lima',
      phone: '11988887777',
      source: 'codigo-instituicao',
    })
    // A sessão do registro (plataforma principal) sai; a gravada é a do login Kids.
    expect(q.loggedOut).toEqual(['refresh-main'])
    expect(q.logins).toEqual([{ email: 'marina@example.test' }])
    expect(q.saved).toEqual([tokens])
  })
  test('e-mail em uso: a tela oferece entrar com a conta', async () => {
    const q = setup()
    q.setUser(null)
    q.answers.register = reply({ error: { code: 'EMAIL_ALREADY_IN_USE' } }, 409)
    const response = await q.routes.institutionCodeSignup.POST(post('/api/codigo/conta', signup))
    expect(response.status).toBe(409)
    expect((await response.json()).error.code).toBe('EMAIL_ALREADY_IN_USE')
    expect(q.saved).toEqual([])
    expect(q.logins).toEqual([])
  })
  test('a frase da política de senha do auth chega à tela', async () => {
    const q = setup()
    q.setUser(null)
    q.answers.register = reply(
      { error: { code: 'VALIDATION_ERROR', message: 'A senha precisa de um número.' } },
      400,
    )
    const response = await q.routes.institutionCodeSignup.POST(post('/api/codigo/conta', signup))
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'A senha precisa de um número.' },
    })
  })
  test('sessão já aberta neste navegador: 409 com o caminho da inscrição, sem registrar', async () => {
    const q = setup()
    const response = await q.routes.institutionCodeSignup.POST(post('/api/codigo/conta', signup))
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({
      error: { code: 'ALREADY_SIGNED_IN' },
      next: '/pais/codigo/GIRASSOL-CRIAR',
    })
    expect(q.publicCalls).toEqual([])
  })
  test('código pausado: a frase do estado, sem criar conta', async () => {
    const q = setup()
    q.setUser(null)
    q.answers.lookup = reply(codeView('pausada'))
    const response = await q.routes.institutionCodeSignup.POST(post('/api/codigo/conta', signup))
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({
      error: {
        code: 'INSTITUTION_CODE_UNAVAILABLE',
        message:
          'As inscrições pelo código da Clínica Girassol estão pausadas. Fale com Clínica Girassol para saber quando voltam.',
      },
    })
    expect(q.publicCalls.map((c) => c.path)).toEqual(['/institutions/codes/lookup'])
  })
  test('código que não existe, de formato impossível ou de um tipo desconhecido: não encontramos', async () => {
    const q = setup()
    q.setUser(null)
    const impossible = await q.routes.institutionCodeSignup.POST(
      post('/api/codigo/conta', { ...signup, code: '!' }),
    )
    expect(impossible.status).toBe(404)
    expect(q.publicCalls).toEqual([])
    q.answers.lookup = reply({ error: { code: 'INSTITUTION_CODE_NOT_FOUND' } }, 404)
    const missing = await q.routes.institutionCodeSignup.POST(post('/api/codigo/conta', signup))
    expect((await missing.json()).error.code).toBe('INSTITUTION_CODE_NOT_FOUND')
    q.answers.lookup = reply({ code: { ...codeView('disponivel').code, kind: 'bilhete' } })
    const ticket = await q.routes.institutionCodeSignup.POST(post('/api/codigo/conta', signup))
    expect(ticket.status).toBe(404)
  })
  test('a rota ausente neste ambiente (produção sem o serviço) é "indisponível", não "não existe"', async () => {
    const q = setup()
    q.setUser(null)
    q.answers.lookup = reply({ error: { code: 'NOT_FOUND' } }, 404)
    const response = await q.routes.institutionCodeSignup.POST(post('/api/codigo/conta', signup))
    expect(response.status).toBe(503)
  })
  test('outra origem e o app adulto são recusados', async () => {
    const q = setup()
    q.setUser(null)
    expect(
      (await q.routes.institutionCodeSignup.POST(post('/api/codigo/conta', signup, true))).status,
    ).toBe(403)
    const adult = setup('adult')
    adult.setUser(null)
    expect(
      (await adult.routes.institutionCodeSignup.POST(post('/api/codigo/conta', signup))).status,
    ).toBe(404)
  })
})

describe('lote 14: a inscrição na área dos pais', () => {
  const create = {
    code: 'GIRASSOL-CRIAR',
    child: { name: 'Theo Lima', birthDate: '2017-03-04' },
    professionalRef: null,
    authorizationVersion: 'inscricao-2026-12-v1',
    responsible: true,
  }
  test('criar repassa ao serviço com o código normalizado', async () => {
    const q = setup()
    q.answers.service = reply({ enrollment }, 201)
    const response = await q.routes.institutionEnrollments.POST(
      post('/api/codigo/inscricoes', { ...create, code: 'girassol-criar' }),
    )
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ enrollment })
    expect(q.fetches[0]?.path).toBe('/institutions/enrollments')
    expect(q.fetches[0]?.opts?.body).toEqual({ ...create, code: 'GIRASSOL-CRIAR' })
  })
  test('sem confirmar que é responsável, nem chama o serviço', async () => {
    const q = setup()
    const response = await q.routes.institutionEnrollments.POST(
      post('/api/codigo/inscricoes', { ...create, responsible: false }),
    )
    expect(response.status).toBe(400)
    expect((await response.json()).error.code).toBe('ENROLLMENT_INVALID')
    expect(q.fetches).toEqual([])
  })
  test('os erros do serviço passam com o código e a frase; o resto vira "tente de novo"', async () => {
    const q = setup()
    q.answers.service = reply(
      {
        error: {
          code: 'CHILD_ALREADY_ENROLLED',
          message: 'A inscrição de Theo Lima na Clínica Girassol já está feita.',
        },
      },
      409,
    )
    const known = await q.routes.institutionEnrollments.POST(post('/api/codigo/inscricoes', create))
    expect(known.status).toBe(409)
    expect((await known.json()).error.code).toBe('CHILD_ALREADY_ENROLLED')
    q.answers.service = reply({ error: { code: 'UPSTREAM_ERROR', message: 'auth fora' } }, 502)
    const upstream = await q.routes.institutionEnrollments.POST(
      post('/api/codigo/inscricoes', create),
    )
    expect(upstream.status).toBe(502)
    expect(await upstream.json()).toEqual({
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Não foi possível concluir agora. Tente de novo em instantes.',
      },
    })
  })
  test('ler, escolher a criança e encerrar vão às rotas do serviço', async () => {
    const q = setup()
    expect(
      (
        await q.routes.institutionEnrollment.GET(
          new Request('https://kids.test'),
          ctx(enrollmentId),
        )
      ).status,
    ).toBe(200)
    await q.routes.institutionEnrollmentChild.POST(
      post(`/api/codigo/inscricoes/${enrollmentId}/crianca`, {
        profileId,
        responsible: true,
        authorizationVersion: 'inscricao-2026-12-v1',
        authorizationContext: 'a'.repeat(64),
      }),
      ctx(enrollmentId),
    )
    await q.routes.institutionEnrollmentEnd.POST(
      post(`/api/codigo/inscricoes/${enrollmentId}/encerrar`, {}),
      ctx(enrollmentId),
    )
    expect(q.fetches.map((f) => [f.path, f.opts?.method ?? 'GET', f.opts?.body])).toEqual([
      [`/institutions/enrollments/${enrollmentId}`, 'GET', undefined],
      [
        `/institutions/enrollments/${enrollmentId}/child`,
        'POST',
        {
          profileId,
          responsible: true,
          authorizationVersion: 'inscricao-2026-12-v1',
          authorizationContext: 'a'.repeat(64),
        },
      ],
      [`/institutions/enrollments/${enrollmentId}/end`, 'POST', {}],
    ])
  })
  test('a prévia nominal é conferida; criança diferente e confirmação sem aceite são recusadas', async () => {
    const q = setup()
    const preview = {
      profileId,
      authorization: {
        version: 'inscricao-2026-12-v1',
        text: 'Autorizo Bia.',
        context: 'a'.repeat(64),
      },
    }
    q.answers.service = reply({ preview })
    const req = () =>
      post(`/api/codigo/inscricoes/${enrollmentId}/crianca`, { profileId, preview: true })
    const viewed = await q.routes.institutionEnrollmentChild.POST(req(), ctx(enrollmentId))
    expect(viewed.status).toBe(200)
    expect(await viewed.json()).toEqual({ preview })
    q.answers.service = reply({ preview: { ...preview, profileId: accountId } })
    expect((await q.routes.institutionEnrollmentChild.POST(req(), ctx(enrollmentId))).status).toBe(
      502,
    )
    const before = q.fetches.length
    expect(
      (
        await q.routes.institutionEnrollmentChild.POST(
          post(`/api/codigo/inscricoes/${enrollmentId}/crianca`, { profileId }),
          ctx(enrollmentId),
        )
      ).status,
    ).toBe(400)
    expect(q.fetches).toHaveLength(before)
  })
  test('id fora do formato não vai ao serviço', async () => {
    const q = setup()
    const response = await q.routes.institutionEnrollment.GET(
      new Request('https://kids.test'),
      ctx('../admin'),
    )
    expect(response.status).toBe(404)
    expect(q.fetches).toEqual([])
  })
  test('resposta fora do formato não chega à tela', async () => {
    const q = setup()
    q.answers.service = reply({ enrollment: { id: enrollmentId } })
    const response = await q.routes.institutionEnrollment.GET(
      new Request('https://kids.test'),
      ctx(enrollmentId),
    )
    expect(response.status).toBe(502)
  })
  test('inscrever sem pagar: o funil recebe a conta e a origem da inscrição', async () => {
    const q = setup()
    const response = await q.routes.institutionEnrollmentExistingPlan.POST(
      post(`/api/codigo/inscricoes/${enrollmentId}/plano-existente`, {}),
      ctx(enrollmentId),
    )
    expect(response.status).toBe(200)
    expect((await response.json()).outcome).toBe('confirmada')
    expect(q.hmac).toEqual([
      {
        path: '/funnel/internal/commerce/enroll-existing-plan',
        body: {
          account: {
            userId: accountId,
            email: parent.email,
            name: 'Marina Lima',
            phone: undefined,
            audience: 'kids',
          },
          origin: { kind: 'institution-enrollment', enrollmentId },
        },
      },
    ])
  })
  test('sem plano ativo: a frase do funil', async () => {
    const q = setup()
    q.answers.funnel = reply(
      {
        error: {
          code: 'FAMILY_PLAN_REQUIRED',
          message: 'Não encontramos um plano da família ativo nesta conta.',
        },
      },
      409,
    )
    const response = await q.routes.institutionEnrollmentExistingPlan.POST(
      post(`/api/codigo/inscricoes/${enrollmentId}/plano-existente`, {}),
      ctx(enrollmentId),
    )
    expect(response.status).toBe(409)
    expect((await response.json()).error.code).toBe('FAMILY_PLAN_REQUIRED')
  })
  test('sessão de perfil, da criança e de suporte são recusadas, sem chamar ninguém', async () => {
    const q = setup()
    const sessions: SessionUser[] = [
      { ...parent, activeProfile: { accountId, name: 'Theo' } },
      { ...parent, kids: { kind: 'student', sessionId: 's', deviceId: 'd', grantId: 'g' } },
      { ...parent, act: { sub: 'suporte', mode: 'write' } },
    ]
    for (const session of sessions) {
      q.setUser(session)
      const create1 = await q.routes.institutionEnrollments.POST(
        post('/api/codigo/inscricoes', create),
      )
      expect(create1.status).toBe(403)
      const existing = await q.routes.institutionEnrollmentExistingPlan.POST(
        post(`/api/codigo/inscricoes/${enrollmentId}/plano-existente`, {}),
        ctx(enrollmentId),
      )
      expect(existing.status).toBe(403)
    }
    expect(q.fetches).toEqual([])
    expect(q.hmac).toEqual([])
  })
  test('no app adulto as rotas não existem', async () => {
    const q = setup('adult')
    expect((await q.routes.institutionEnrollments.GET()).status).toBe(404)
  })
})

describe('lote 16: o aceite do plano de cortesia (POST /api/codigo/inscricoes/:id/cortesia)', () => {
  const path = `/api/codigo/inscricoes/${enrollmentId}/cortesia`
  test('repassa ao serviço sem nada do navegador no corpo e devolve a inscrição conferida', async () => {
    const q = setup()
    const confirmed = { ...enrollment, status: 'confirmada', child: { profileId, name: 'Theo' } }
    q.answers.service = reply({ enrollment: confirmed })
    const response = await q.routes.institutionEnrollmentCourtesy.POST(
      post(path, { accountId: 'forjado', courtesyId: 'forjado' }),
      ctx(enrollmentId),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ enrollment: confirmed })
    expect(q.fetches).toEqual([
      {
        path: `/institutions/enrollments/${enrollmentId}/courtesy`,
        opts: { method: 'POST', body: {} },
      },
    ])
  })
  test('os erros da cortesia passam com o código e a frase do serviço', async () => {
    const q = setup()
    for (const [status, code, message] of [
      [
        404,
        'COURTESY_NOT_FOUND',
        'Não encontramos um plano de cortesia para o seu e-mail na Clínica Girassol. Confira se você entrou com o e-mail que a Clínica Girassol usou na indicação.',
      ],
      [
        409,
        'COURTESY_TAKEN',
        'Esta cortesia já está na inscrição de outra criança da sua família.',
      ],
      [
        409,
        'COURTESY_UNAVAILABLE',
        'A Clínica Girassol não está oferecendo o plano pelo código agora.',
      ],
      [409, 'ENROLLMENT_UNAVAILABLE', 'Esta inscrição foi cancelada.'],
      // Revisão do lote 16: a indicação cancelada ou vencida no meio do aceite, o corpo recusado
      // e a liberação recusada de vez pelo members passam com a frase (nunca "tente de novo").
      [409, 'COURTESY_STATE', 'Esta indicação já foi aceita ou encerrada.'],
      [400, 'COURTESY_INVALID', 'Confira o e-mail do responsável.'],
      [
        409,
        'COURTESY_UNAVAILABLE',
        'Não foi possível liberar a cortesia. Fale com a Clínica Girassol.',
      ],
    ] as const) {
      q.answers.service = reply({ error: { code, message } }, status)
      const response = await q.routes.institutionEnrollmentCourtesy.POST(
        post(path, {}),
        ctx(enrollmentId),
      )
      expect(response.status).toBe(status)
      expect(await response.json()).toEqual({ error: { code, message } })
    }
  })
  test('a liberação que falhou (502) vira "tente de novo" com a frase da cortesia', async () => {
    const q = setup()
    q.answers.service = reply({ error: { code: 'UPSTREAM_ERROR', message: 'members fora' } }, 502)
    const response = await q.routes.institutionEnrollmentCourtesy.POST(
      post(path, {}),
      ctx(enrollmentId),
    )
    expect(response.status).toBe(502)
    expect(await response.json()).toEqual({
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Não foi possível liberar a cortesia agora. Tente de novo em instantes.',
      },
    })
    // Resposta fora do formato também não chega à tela.
    q.answers.service = reply({ enrollment: { id: enrollmentId } })
    const odd = await q.routes.institutionEnrollmentCourtesy.POST(post(path, {}), ctx(enrollmentId))
    expect(odd.status).toBe(502)
  })
  test('sessão de perfil, da criança e de suporte, outra origem e id torto: recusados sem chamar o serviço', async () => {
    const q = setup()
    const sessions: SessionUser[] = [
      { ...parent, activeProfile: { accountId, name: 'Theo' } },
      { ...parent, kids: { kind: 'student', sessionId: 's', deviceId: 'd', grantId: 'g' } },
      { ...parent, act: { sub: 'suporte', mode: 'readonly' } },
      { ...parent, act: { sub: 'suporte', mode: 'write' } },
    ]
    for (const session of sessions) {
      q.setUser(session)
      const response = await q.routes.institutionEnrollmentCourtesy.POST(
        post(path, {}),
        ctx(enrollmentId),
      )
      expect(response.status).toBe(403)
    }
    q.setUser(null)
    expect(
      (await q.routes.institutionEnrollmentCourtesy.POST(post(path, {}), ctx(enrollmentId))).status,
    ).toBe(401)
    q.setUser(parent)
    expect(
      (await q.routes.institutionEnrollmentCourtesy.POST(post(path, {}, true), ctx(enrollmentId)))
        .status,
    ).toBe(403)
    expect(
      (await q.routes.institutionEnrollmentCourtesy.POST(post(path, {}), ctx('../admin'))).status,
    ).toBe(404)
    expect(q.fetches).toEqual([])
    const adult = setup('adult')
    expect(
      (await adult.routes.institutionEnrollmentCourtesy.POST(post(path, {}), ctx(enrollmentId)))
        .status,
    ).toBe(404)
  })
})

describe('lote 16: o guarda das opções com a indicação da cortesia', () => {
  const courtesyId = '90000000-0000-4000-8000-000000000016'
  const optionsView = (extra: Record<string, unknown> = {}) => ({
    ...codeView('disponivel'),
    professionals: [{ ref: 'convite-camila', shortName: 'Camila L.' }],
    asksGrade: false,
    authorizationVersion: 'inscricao-2026-12-v1',
    enrollments: [enrollment],
    ...extra,
  })
  test('aceita a indicação ausente (o serviço de antes), nula ou válida', () => {
    expect(isInstitutionEnrollmentOptionsView(optionsView())).toBe(true)
    expect(isInstitutionEnrollmentOptionsView(optionsView({ courtesy: null }))).toBe(true)
    expect(
      isInstitutionEnrollmentOptionsView(
        optionsView({ courtesy: { id: courtesyId, childName: 'Theo Lima' } }),
      ),
    ).toBe(true)
  })
  test('recusa a indicação fora do formato', () => {
    for (const courtesy of [
      { id: 'nao-e-uuid', childName: 'Theo' },
      { id: courtesyId },
      { id: courtesyId, childName: '   ' },
      'Theo',
      [],
    ]) {
      expect(isCourtesyOfferView(courtesy)).toBe(false)
      expect(isInstitutionEnrollmentOptionsView(optionsView({ courtesy }))).toBe(false)
    }
  })
})

describe('lote 17: a autorização do mural da clínica (POST /api/codigo/inscricoes/:id/mural)', () => {
  const path = `/api/codigo/inscricoes/${enrollmentId}/mural`
  const confirmed = {
    ...enrollment,
    status: 'confirmada',
    payable: false,
    child: { profileId, name: 'Theo Lima' },
    confirmedAt: '2026-11-29T12:05:00.000Z',
  }
  const withConsent = {
    ...confirmed,
    mural: { on: true, consent: true, consentAt: '2026-11-29T13:00:00.000Z' },
  }
  test('repassa ao serviço só o `consent` e devolve a inscrição conferida, com o mural', async () => {
    const q = setup()
    q.answers.service = reply({ enrollment: withConsent })
    const response = await q.routes.institutionEnrollmentMural.POST(
      post(path, { consent: true }),
      ctx(enrollmentId),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ enrollment: withConsent })
    expect(q.fetches).toHaveLength(1)
    expect(q.fetches[0]?.path).toBe(`/institutions/enrollments/${enrollmentId}/mural`)
    expect(q.fetches[0]?.opts?.method).toBe('POST')
    expect(q.fetches[0]?.opts?.body).toEqual({ consent: true })
    // Tirar a autorização vai igual, com `false`.
    q.answers.service = reply({
      enrollment: { ...confirmed, mural: { on: true, consent: false, consentAt: null } },
    })
    const removed = await q.routes.institutionEnrollmentMural.POST(
      post(path, { consent: false }),
      ctx(enrollmentId),
    )
    expect(removed.status).toBe(200)
    expect(q.fetches[1]?.opts?.body).toEqual({ consent: false })
  })
  test('corpo fora do formato não vai ao serviço', async () => {
    const q = setup()
    for (const body of [{}, { consent: 'sim' }, { consent: 1 }, { consent: true, extra: 1 }, []]) {
      const response = await q.routes.institutionEnrollmentMural.POST(
        post(path, body),
        ctx(enrollmentId),
      )
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({ error: { code: 'INVALID_INPUT' } })
    }
    expect(q.fetches).toEqual([])
  })
  test('MURAL_CONSENT_NOT_ALLOWED passa com o código e a frase do serviço', async () => {
    const q = setup()
    const message = 'Esta inscrição ainda não pode autorizar o mural.'
    q.answers.service = reply({ error: { code: 'MURAL_CONSENT_NOT_ALLOWED', message } }, 409)
    const response = await q.routes.institutionEnrollmentMural.POST(
      post(path, { consent: true }),
      ctx(enrollmentId),
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({
      error: { code: 'MURAL_CONSENT_NOT_ALLOWED', message },
    })
    // O resto vira "tente de novo", e a resposta fora do formato não chega à tela.
    q.answers.service = reply({ error: { code: 'QUALQUER' } }, 500)
    const odd = await q.routes.institutionEnrollmentMural.POST(
      post(path, { consent: true }),
      ctx(enrollmentId),
    )
    expect(odd.status).toBe(503)
    q.answers.service = reply({ enrollment: { ...confirmed, mural: { on: 'sim' } } })
    const torto = await q.routes.institutionEnrollmentMural.POST(
      post(path, { consent: true }),
      ctx(enrollmentId),
    )
    expect(torto.status).toBe(502)
  })
  test('sessão de perfil, da criança e de suporte, outra origem e id torto: recusados sem chamar o serviço', async () => {
    const q = setup()
    const sessions: SessionUser[] = [
      { ...parent, activeProfile: { accountId, name: 'Theo' } },
      { ...parent, kids: { kind: 'student', sessionId: 's', deviceId: 'd', grantId: 'g' } },
      { ...parent, act: { sub: 'suporte', mode: 'readonly' } },
      { ...parent, act: { sub: 'suporte', mode: 'write' } },
    ]
    for (const session of sessions) {
      q.setUser(session)
      const response = await q.routes.institutionEnrollmentMural.POST(
        post(path, { consent: true }),
        ctx(enrollmentId),
      )
      expect(response.status).toBe(403)
    }
    q.setUser(null)
    expect(
      (
        await q.routes.institutionEnrollmentMural.POST(
          post(path, { consent: true }),
          ctx(enrollmentId),
        )
      ).status,
    ).toBe(401)
    q.setUser(parent)
    expect(
      (
        await q.routes.institutionEnrollmentMural.POST(
          post(path, { consent: true }, true),
          ctx(enrollmentId),
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await q.routes.institutionEnrollmentMural.POST(
          post(path, { consent: true }),
          ctx('../admin'),
        )
      ).status,
    ).toBe(404)
    expect(q.fetches).toEqual([])
    const adult = setup('adult')
    expect(
      (
        await adult.routes.institutionEnrollmentMural.POST(
          post(path, { consent: true }),
          ctx(enrollmentId),
        )
      ).status,
    ).toBe(404)
  })
})

describe('lote 17: o guarda da inscrição com o mural', () => {
  test('aceita o mural ausente (o serviço de antes), nulo ou o bloco da clínica', () => {
    const mural = { on: false, consent: true, consentAt: '2026-11-29T13:00:00.000Z' }
    expect(isInstitutionEnrollmentView(enrollment)).toBe(true)
    expect(isInstitutionEnrollmentView({ ...enrollment, mural: null })).toBe(true)
    const value: unknown = { ...enrollment, mural }
    expect(isInstitutionEnrollmentView(value)).toBe(true)
    if (isInstitutionEnrollmentView(value)) expect(enrollmentMuralOf(value)).toEqual(mural)
    expect(
      enrollmentMuralOf({
        ...enrollment,
        institutionKind: 'clinica',
        status: 'confirmada',
        institutionSellsCodePlan: false,
        mural: null,
      }),
    ).toBeNull()
  })
  test('recusa o mural fora do formato', () => {
    for (const mural of [
      { on: 'sim', consent: false, consentAt: null },
      { on: true, consent: 'nao', consentAt: null },
      { on: true, consent: true },
      { on: true, consent: true, consentAt: 123 },
      'ligado',
      [],
      true,
    ]) {
      expect(isEnrollmentMuralView(mural)).toBe(false)
      expect(isInstitutionEnrollmentView({ ...enrollment, mural })).toBe(false)
    }
  })
})
