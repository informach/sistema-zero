import { describe, expect, test } from 'bun:test'
import type { SessionUser } from '../src/lib/types'
import { createInstitutionSpaceRoutes } from '../src/routes/institution-space'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'
import {
  ASSIGNMENT_ID,
  assignmentView,
  COURTESY_ID,
  childFileView,
  childRow,
  courtesyItem,
  ENROLLMENT_ID,
  INSTITUTION_ID,
  INVITATION_ID,
  LESSON_SET_ID,
  PROFILE_ID,
  personView,
} from './fixtures/institution-area-views'

/**
 * O BFF da área das instituições (lote 19, seções 3.6 e 15.6): cada rota com a régua (suporte 403,
 * outra origem 403, id torto 404 sem ir à borda), o corpo remontado, os erros conhecidos com a
 * frase e o resto `SERVICE_UNAVAILABLE`; a exportação com os cabeçalhos e o 409 sem plano.
 */

const reply = <T>(body: unknown, status = 200): GatewayResponse<T> => ({ body: body as T, status })

const adult: SessionUser = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  email: 'silvia@girassol.com.br',
  firstName: 'Sílvia',
  lastName: 'Rocha',
  role: 'customer',
  status: 'active',
  institutions: [{ i: INSTITUTION_ID, k: 'clinica', r: 'coordenacao' }],
}

function setup(opts: { audience?: 'adult' | 'kids'; user?: SessionUser | null } = {}) {
  const calls: { path: string; opts?: CallOpts }[] = []
  let answer: GatewayResponse<unknown> = reply({}, 503)
  const routes = createInstitutionSpaceRoutes({
    audience: opts.audience ?? 'adult',
    session: { getSession: async () => (opts.user === undefined ? adult : opts.user) },
    gateway: {
      async gatewayFetch<T>(path: string, callOpts?: CallOpts) {
        calls.push({ path, opts: callOpts })
        return answer as GatewayResponse<T>
      },
    },
  })
  return {
    routes,
    calls,
    answer: (next: GatewayResponse<unknown>) => {
      answer = next
    },
  }
}

function request(
  method: string,
  body?: unknown,
  site: string | null = 'same-origin',
  raw?: string,
): Request {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (site) headers['sec-fetch-site'] = site
  return new Request('https://comunidade.test/api/instituicao/x', {
    method,
    headers,
    ...(method === 'GET' ? {} : { body: raw ?? JSON.stringify(body ?? {}) }),
  })
}
const ctx = (params: Record<string, string>) => ({ params: Promise.resolve(params) })
const json = async (res: Response) => (await res.json()) as Record<string, unknown>
const errorOf = async (res: Response) =>
  ((await json(res)) as { error: { code: string; message?: string } }).error

const SPACE = `/institutions/space/${INSTITUTION_ID}`
const inst = { institutionId: INSTITUTION_ID }

/** Cada rota da 3.6 com um pedido válido e o que ela manda ao serviço. */
const CASES = [
  {
    name: 'convidar',
    route: 'institutionSpaceInvite',
    method: 'POST',
    params: inst,
    body: { email: ' Camila@Girassol.com.br ', role: 'coordenacao' },
    path: `${SPACE}/invitations`,
    sent: { email: 'camila@girassol.com.br' },
    ok: reply({ person: personView(), emailSent: true }, 201),
  },
  {
    name: 'reenviar',
    route: 'institutionSpaceInviteResend',
    method: 'POST',
    params: { ...inst, invitationId: INVITATION_ID },
    body: { extra: 1 },
    path: `${SPACE}/invitations/${INVITATION_ID}/resend`,
    sent: {},
    ok: reply({ person: personView(), emailSent: false }),
  },
  {
    name: 'cancelar ou tirar da equipe',
    route: 'institutionSpaceInviteRevoke',
    method: 'POST',
    params: { ...inst, invitationId: INVITATION_ID },
    body: {},
    path: `${SPACE}/invitations/${INVITATION_ID}/revoke`,
    sent: {},
    ok: reply({ person: personView({ status: 'revoked' }) }),
  },
  {
    name: 'escolher quem atende',
    route: 'institutionSpaceEnrollmentProfessional',
    method: 'POST',
    params: { ...inst, enrollmentId: ENROLLMENT_ID },
    body: { professionalRef: INVITATION_ID.toUpperCase(), name: 'x' },
    path: `${SPACE}/enrollments/${ENROLLMENT_ID}/professional`,
    sent: { professionalRef: INVITATION_ID },
    ok: reply({ child: childRow() }),
  },
  {
    name: 'tirar do espaço',
    route: 'institutionSpaceEnrollmentEnd',
    method: 'POST',
    params: { ...inst, enrollmentId: ENROLLMENT_ID },
    body: {},
    path: `${SPACE}/enrollments/${ENROLLMENT_ID}/end`,
    sent: {},
    ok: reply({ enrollmentId: ENROLLMENT_ID, endedAt: '2026-11-29T12:00:00.000Z' }),
  },
  {
    name: 'combinar o plano',
    route: 'institutionSpacePlans',
    method: 'POST',
    params: inst,
    body: {
      requestId: 'req-1',
      pass: true,
      lessonSetId: LESSON_SET_ID,
      profileIds: [PROFILE_ID],
      objective: 'Terminar o que começa',
      weeklyLessons: 2,
      reviewOn: null,
      focusSkills: ['passos'],
      dueOn: '2026-12-01',
      grading: true,
    },
    path: `${SPACE}/assignments`,
    sent: {
      requestId: 'req-1',
      pass: true,
      lessonSetId: LESSON_SET_ID,
      profileIds: [PROFILE_ID],
      objective: 'Terminar o que começa',
      weeklyLessons: 2,
      reviewOn: null,
      focusSkills: ['passos'],
    },
    ok: reply({ assignment: assignmentView() }, 201),
  },
  {
    name: 'rever o plano',
    route: 'institutionSpacePlan',
    method: 'PATCH',
    params: { ...inst, assignmentId: ASSIGNMENT_ID },
    body: { objective: 'Novo objetivo', weeklyLessons: 3, startsOn: '2026-12-01' },
    path: `${SPACE}/assignments/${ASSIGNMENT_ID}`,
    sent: { objective: 'Novo objetivo', weeklyLessons: 3 },
    ok: reply({ assignment: assignmentView() }),
  },
  {
    name: 'combinar o rascunho',
    route: 'institutionSpacePlanPass',
    method: 'POST',
    params: { ...inst, assignmentId: ASSIGNMENT_ID },
    body: {},
    path: `${SPACE}/assignments/${ASSIGNMENT_ID}/pass`,
    sent: {},
    ok: reply({ assignment: assignmentView() }),
  },
  {
    name: 'encerrar o plano',
    route: 'institutionSpacePlanEnd',
    method: 'POST',
    params: { ...inst, assignmentId: ASSIGNMENT_ID },
    body: {},
    path: `${SPACE}/assignments/${ASSIGNMENT_ID}/end`,
    sent: {},
    ok: reply({ assignment: assignmentView({ status: 'encerrada', phase: 'encerrada' }) }),
  },
  {
    name: 'indicar a cortesia',
    route: 'institutionSpaceCourtesies',
    method: 'POST',
    params: inst,
    body: { email: 'familia@exemplo.com', childName: 'Ana', via: 'equipe' },
    path: `${SPACE}/courtesies`,
    sent: { email: 'familia@exemplo.com', childName: 'Ana' },
    ok: reply({ courtesy: courtesyItem(), emailSent: true }, 201),
  },
  {
    name: 'cancelar a cortesia',
    route: 'institutionSpaceCourtesyCancel',
    method: 'POST',
    params: { ...inst, courtesyId: COURTESY_ID },
    body: {},
    path: `${SPACE}/courtesies/${COURTESY_ID}/cancel`,
    sent: {},
    ok: reply({ courtesy: courtesyItem({ status: 'cancelada' }) }),
  },
  {
    name: 'parar a cortesia',
    route: 'institutionSpaceCourtesyStop',
    method: 'POST',
    params: { ...inst, courtesyId: COURTESY_ID },
    body: {},
    path: `${SPACE}/courtesies/${COURTESY_ID}/stop`,
    sent: {},
    ok: reply({ courtesy: courtesyItem({ status: 'ativa', renewalStopped: true }) }),
  },
  {
    name: 'ligar o mural',
    route: 'institutionSpaceMural',
    method: 'POST',
    params: inst,
    body: { on: true, reason: 'x' },
    path: `${SPACE}/mural`,
    sent: { on: true },
    ok: reply({
      kind: 'clinica',
      toggleable: true,
      on: true,
      consents: 0,
      syncedAt: null,
      pendingSync: true,
    }),
  },
] as const

type RouteName = (typeof CASES)[number]['route']
type Routes = ReturnType<typeof createInstitutionSpaceRoutes>

function handler(routes: Routes, name: RouteName, method: string) {
  const route = routes[name] as Record<string, (req: Request, c: unknown) => Promise<Response>>
  const fn = route[method]
  if (!fn) throw new Error(`rota sem ${method}: ${name}`)
  return fn
}

describe('lote 19: as escritas da área', () => {
  for (const c of CASES) {
    test(`${c.name}: repassa só os campos do contrato e devolve a resposta conferida`, async () => {
      const s = setup()
      s.answer(c.ok)
      const res = await handler(
        s.routes,
        c.route,
        c.method,
      )(request(c.method, c.body), ctx(c.params))
      expect(res.status).toBe(c.ok.status)
      expect(res.headers.get('cache-control')).toBe('private, no-store')
      expect(s.calls).toEqual([{ path: c.path, opts: { method: c.method, body: c.sent } }])
    })

    test(`${c.name}: suporte, outra origem, perfil, sem sessão e Kids recusados sem ir à borda`, async () => {
      const fn = (routes: Routes) => handler(routes, c.route, c.method)
      const support = setup({ user: { ...adult, act: { sub: 'admin', mode: 'write' } } })
      const res = await fn(support.routes)(request(c.method, c.body), ctx(c.params))
      expect(res.status).toBe(403)
      expect((await errorOf(res)).code).toBe('IMPERSONATION_FORBIDDEN')

      const cross = setup()
      const crossRes = await fn(cross.routes)(
        request(c.method, c.body, 'cross-site'),
        ctx(c.params),
      )
      expect(crossRes.status).toBe(403)

      const profile = setup({ user: { ...adult, activeProfile: { accountId: 'conta' } } })
      expect((await fn(profile.routes)(request(c.method, c.body), ctx(c.params))).status).toBe(403)

      const none = setup({ user: null })
      expect((await fn(none.routes)(request(c.method, c.body), ctx(c.params))).status).toBe(401)

      const kids = setup({ audience: 'kids' })
      expect((await fn(kids.routes)(request(c.method, c.body), ctx(c.params))).status).toBe(404)

      for (const s of [support, cross, profile, none, kids]) expect(s.calls).toEqual([])
    })

    test(`${c.name}: id torto é 404 sem ir à borda`, async () => {
      const s = setup()
      const params = Object.fromEntries(Object.keys(c.params).map((k) => [k, '../x']))
      const res = await handler(s.routes, c.route, c.method)(request(c.method, c.body), ctx(params))
      expect(res.status).toBe(404)
      expect(s.calls).toEqual([])
    })
  }

  test('corpo fora da forma é 400 sem ir à borda', async () => {
    const s = setup()
    const invite = await s.routes.institutionSpaceInvite.POST(
      request('POST', { email: 'sem-arroba' }),
      ctx(inst),
    )
    expect(invite.status).toBe(400)
    expect((await errorOf(invite)).code).toBe('VALIDATION_ERROR')
    const plan = await s.routes.institutionSpacePlans.POST(
      request('POST', {
        pass: true,
        lessonSetId: LESSON_SET_ID,
        profileIds: [PROFILE_ID, PROFILE_ID],
      }),
      ctx(inst),
    )
    expect(plan.status).toBe(400)
    const professional = await s.routes.institutionSpaceEnrollmentProfessional.POST(
      request('POST', { professionalRef: 'outro' }),
      ctx({ ...inst, enrollmentId: ENROLLMENT_ID }),
    )
    expect(professional.status).toBe(400)
    const broken = await s.routes.institutionSpaceMural.POST(
      request('POST', undefined, 'same-origin', '{quebrado'),
      ctx(inst),
    )
    expect(broken.status).toBe(400)
    expect(s.calls).toEqual([])
  })

  test('"Ainda não sei" vai como professionalRef nulo', async () => {
    const s = setup()
    s.answer(reply({ child: { ...childRow(), professional: null } }))
    const res = await s.routes.institutionSpaceEnrollmentProfessional.POST(
      request('POST', { professionalRef: null }),
      ctx({ ...inst, enrollmentId: ENROLLMENT_ID }),
    )
    expect(res.status).toBe(200)
    expect(s.calls[0]?.opts?.body).toEqual({ professionalRef: null })
  })

  test('os erros conhecidos passam com o código e a frase; o resto vira tentar de novo', async () => {
    const s = setup()
    const known = [
      ['CHILD_NOT_FOUND', 404],
      ['PROFESSIONAL_INVALID', 400],
      ['FORBIDDEN', 403],
      ['ENROLLMENT_UNAVAILABLE', 409],
      ['INVITATION_EXISTS', 409],
      ['PLAN_ALREADY_OPEN', 409],
      ['ASSIGNMENT_INVALID', 400],
      ['LESSON_SET_UNAVAILABLE', 409],
      ['INSTITUTION_UNAVAILABLE', 409],
      ['ASSIGNMENT_STATE', 409],
    ] as const
    for (const [code, status] of known) {
      s.answer(reply({ error: { code, message: `frase de ${code}` } }, status))
      const res = await s.routes.institutionSpacePlanEnd.POST(
        request('POST'),
        ctx({ ...inst, assignmentId: ASSIGNMENT_ID }),
      )
      expect(res.status).toBe(status)
      expect(await errorOf(res)).toEqual({ code, message: `frase de ${code}` })
    }
    s.answer(reply({ error: { code: 'UPSTREAM_ERROR', message: 'stack interno' } }, 502))
    let res = await s.routes.institutionSpaceInvite.POST(
      request('POST', { email: 'a@b.com' }),
      ctx(inst),
    )
    expect(res.status).toBe(502)
    expect(await errorOf(res)).toEqual({
      code: 'SERVICE_UNAVAILABLE',
      message: 'Não foi possível concluir agora. Tente de novo em instantes.',
    })
    // A rota ausente neste ambiente (o serviço antigo).
    s.answer(reply({ error: { code: 'NOT_FOUND', message: 'Página não encontrada' } }, 404))
    res = await s.routes.institutionSpaceInvite.POST(
      request('POST', { email: 'a@b.com' }),
      ctx(inst),
    )
    expect(res.status).toBe(503)
    expect((await errorOf(res)).code).toBe('SERVICE_UNAVAILABLE')
    // Resposta 200 fora da forma.
    s.answer(reply({ person: { invitationId: 'x' } }))
    res = await s.routes.institutionSpaceInvite.POST(
      request('POST', { email: 'a@b.com' }),
      ctx(inst),
    )
    expect(res.status).toBe(502)
  })
})

describe('lote 19: exportar o resumo da semana', () => {
  const params = { ...inst, profileId: PROFILE_ID }

  test('o arquivo de texto com os cabeçalhos, montado pelo core com o posto', async () => {
    const s = setup()
    s.answer(reply(childFileView()))
    const res = await s.routes.institutionSpaceChildSummary.GET(request('GET'), ctx(params))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8')
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(res.headers.get('content-disposition')).toMatch(
      /^attachment; filename="resumo-da-semana-theo-\d{4}-\d{2}-\d{2}\.txt"$/,
    )
    const text = await res.text()
    expect(text).toContain('Resumo da semana · Theo M.')
    expect(text).toContain('Posto na Jornada do Criador: Construtor(a)')
    expect(text).toContain('Objetivo, nas palavras da família: Terminar o que começa')
    expect(text).toContain('A plataforma não guarda anotação clínica.')
    expect(s.calls).toEqual([{ path: `${SPACE}/children/${PROFILE_ID}`, opts: undefined }])
  })

  test('sem plano em andamento: 409 com a frase; rascunho também', async () => {
    const s = setup()
    s.answer(reply(childFileView({ plan: null, week: null, skills: null })))
    let res = await s.routes.institutionSpaceChildSummary.GET(request('GET'), ctx(params))
    expect(res.status).toBe(409)
    expect(await errorOf(res)).toEqual({
      code: 'NO_ACTIVE_PLAN',
      message: 'Esta criança não tem plano em andamento.',
    })
    const draft = childFileView()
    s.answer(
      reply({
        ...draft,
        plan: {
          ...draft.plan,
          assignment: assignmentView({ status: 'rascunho', phase: 'rascunho' }),
        },
      }),
    )
    res = await s.routes.institutionSpaceChildSummary.GET(request('GET'), ctx(params))
    expect(res.status).toBe(409)
  })

  test('a recusa do serviço passa (a coordenação recebe 403 com a frase)', async () => {
    const s = setup()
    const message = 'O plano e os fatos de cada criança ficam com o profissional e com a família.'
    s.answer(reply({ error: { code: 'FORBIDDEN', message } }, 403))
    const res = await s.routes.institutionSpaceChildSummary.GET(request('GET'), ctx(params))
    expect(res.status).toBe(403)
    expect(await errorOf(res)).toEqual({ code: 'FORBIDDEN', message })
  })

  test('suporte 403, outra origem 403, endereço aberto direto passa, id torto 404', async () => {
    const support = setup({ user: { ...adult, act: { sub: 'admin', mode: 'readonly' } } })
    expect(
      (await support.routes.institutionSpaceChildSummary.GET(request('GET'), ctx(params))).status,
    ).toBe(403)
    const cross = setup()
    expect(
      (
        await cross.routes.institutionSpaceChildSummary.GET(
          request('GET', undefined, 'same-site'),
          ctx(params),
        )
      ).status,
    ).toBe(403)
    const torto = setup()
    expect(
      (
        await torto.routes.institutionSpaceChildSummary.GET(
          request('GET'),
          ctx({ ...inst, profileId: 'x' }),
        )
      ).status,
    ).toBe(404)
    for (const s of [support, cross, torto]) expect(s.calls).toEqual([])
    const direto = setup()
    direto.answer(reply(childFileView()))
    expect(
      (
        await direto.routes.institutionSpaceChildSummary.GET(
          request('GET', undefined, 'none'),
          ctx(params),
        )
      ).status,
    ).toBe(200)
  })

  test('ficha torta é 502; nada é gravado (só uma leitura)', async () => {
    const s = setup()
    s.answer(reply({ institution: {} }))
    const res = await s.routes.institutionSpaceChildSummary.GET(request('GET'), ctx(params))
    expect(res.status).toBe(502)
    expect(s.calls.every((c) => c.opts?.method === undefined)).toBe(true)
  })
})
