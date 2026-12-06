import { describe, expect, mock, test } from 'bun:test'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import { createSchoolTicketRoutes, readTicketCheck } from '../src/server/school-ticket'

/**
 * O bilhete da escola no Família (lote F, F1 a F3): o BFF só deixa passar a própria conta do
 * responsável com o documento da mesma sessão; o corpo vai na régua; da resposta do Auth só passam o
 * status, o código e a frase; depois de ligar o perfil que já tinha, a matrícula é corrigida no
 * serviço das escolas, e a falha dessa correção não desfaz o resgate. O Auth real confere de novo
 * (sessão regular, login recente, tentativas): aqui é transporte controlado.
 */
const userId = '22222222-aaaa-4222-8222-222222222222'
const sid = '66666666-aaaa-4666-8666-666666666666'
const child = '44444444-aaaa-4444-8444-444444444444'
const parent: SessionUser = {
  id: userId,
  email: 'adulto@example.invalid',
  firstName: 'Mariana',
  lastName: 'Costa',
  role: 'customer',
  status: 'active',
  regularSessionId: sid,
}

type Call = { path: string; method?: string; body?: unknown }

function setup(
  replies: Record<string, GatewayResponse<unknown> | Error>,
  session: SessionUser | null = parent,
) {
  const calls: Call[] = []
  const gatewayFetch = mock(async (path: string, opts?: { method?: string; body?: unknown }) => {
    calls.push({ path, ...opts })
    const reply = replies[path]
    if (reply instanceof Error) throw reply
    return (reply ?? { status: 404, body: null }) as GatewayResponse<never>
  })
  const routes = createSchoolTicketRoutes({
    getSession: async () => session,
    gatewayFetch: gatewayFetch as never,
  })
  return { routes, calls }
}

function request(body: unknown, document: string | null = sid) {
  return new Request('https://familia.test/api/familia/bilhete/conferir', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(document ? { 'x-sz-session': document } : {}),
    },
    body: JSON.stringify(body),
  })
}

async function json(response: Response) {
  return (await response.json()) as Record<string, unknown> & {
    error?: { code?: string; message?: string }
  }
}

const okCheck = {
  status: 200,
  body: {
    status: 'ok',
    student: { name: 'Theo Almeida Costa', className: '5º ano B', institutionName: 'Escola Ipê' },
    expiresAt: '2027-04-02T15:00:00.000Z',
    // O que não deveria passar, se o Auth um dia mandasse a mais:
    registrationId: 'nao-passa',
  },
}

describe('conferir o bilhete', () => {
  test('a própria conta, com o documento: o código vai normalizado e só o que a tela mostra volta', async () => {
    const { routes, calls } = setup({ '/auth/school/tickets/check': okCheck })
    const res = await routes.check.POST(request({ code: 't4hx-9rz2', birthDate: '2016-03-14' }))
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(await json(res)).toEqual({
      status: 'ok',
      student: { name: 'Theo Almeida Costa', className: '5º ano B', institutionName: 'Escola Ipê' },
      expiresAt: '2027-04-02T15:00:00.000Z',
    })
    expect(calls).toEqual([
      {
        path: '/auth/school/tickets/check',
        method: 'POST',
        body: { code: 'T4HX9RZ2', birthDate: '2016-03-14' },
      },
    ])
  })

  test('sem sessão, suporte, perfil ou outro documento: nada vai ao Auth', async () => {
    const cases: [SessionUser | null, string | null, number, string][] = [
      [null, sid, 401, 'UNAUTHENTICATED'],
      [
        { ...parent, act: { sub: 'adm', email: 'a@b', name: 'Adm' } } as never,
        sid,
        403,
        'IMPERSONATION_FORBIDDEN',
      ],
      [{ ...parent, activeProfile: { accountId: userId } }, sid, 403, 'PARENT_SESSION_REQUIRED'],
      [parent, null, 409, 'SESSION_CHANGED'],
      [parent, '77777777-aaaa-4777-8777-777777777777', 409, 'SESSION_CHANGED'],
    ]
    for (const [session, document, status, code] of cases) {
      const { routes, calls } = setup({ '/auth/school/tickets/check': okCheck }, session)
      const res = await routes.check.POST(
        request({ code: 'T4HX9RZ2', birthDate: '2016-03-14' }, document),
      )
      expect({ status: res.status, code: (await json(res)).error?.code }).toEqual({ status, code })
      expect(calls).toEqual([])
    }
  })

  test('corpo fora da régua: 400 sem ir ao Auth', async () => {
    for (const body of [
      {},
      { code: 'T4HX9RZ2' },
      { code: 'T4HX9RZ2', birthDate: '14/03/2016' },
      { code: 'CURTO', birthDate: '2016-03-14' },
      { code: 'T4HX9RZ2', birthDate: '2016-02-30' },
      { code: 'T4HX9RZ2', birthDate: '2016-03-14', extra: true },
    ]) {
      const { routes, calls } = setup({ '/auth/school/tickets/check': okCheck })
      const res = await routes.check.POST(request(body))
      expect(res.status).toBe(400)
      expect(calls).toEqual([])
    }
  })

  test('as recusas do Auth passam com o código e a frase; o resto vira "não deu agora"', async () => {
    const replies: [GatewayResponse<unknown>, number, string][] = [
      [
        {
          status: 403,
          body: { error: { code: 'SCHOOL_TICKET_INVALID', message: 'Não confere.', detalhe: 'x' } },
        },
        403,
        'SCHOOL_TICKET_INVALID',
      ],
      [
        { status: 409, body: { error: { code: 'SCHOOL_TICKET_LOCKED' } } },
        409,
        'SCHOOL_TICKET_LOCKED',
      ],
      [{ status: 409, body: { error: { code: 'SCHOOL_TICKET_USED' } } }, 409, 'SCHOOL_TICKET_USED'],
      [{ status: 429, body: null, retryAfter: '600' }, 429, 'TOO_MANY_REQUESTS'],
      [
        { status: 500, body: { error: { code: 'INTERNAL', message: 'pilha' } } },
        503,
        'SERVICE_UNAVAILABLE',
      ],
      [{ status: 400, body: { error: { code: 'ALGO_NOVO' } } }, 503, 'SERVICE_UNAVAILABLE'],
    ]
    for (const [reply, status, code] of replies) {
      const { routes } = setup({ '/auth/school/tickets/check': reply })
      const res = await routes.check.POST(request({ code: 'T4HX9RZ2', birthDate: '2016-03-14' }))
      const body = await json(res)
      expect({ status: res.status, code: body.error?.code }).toEqual({ status, code })
      expect(
        JSON.stringify(body).includes('detalhe') || JSON.stringify(body).includes('pilha'),
      ).toBe(false)
      if (status === 429) expect(res.headers.get('retry-after')).toBe('600')
    }
  })

  test('revisão: o 401 com um código que a tela conhece passa; sem ele (ou da sessão), é o entrar de novo', async () => {
    const replies: [GatewayResponse<unknown>, string][] = [
      [
        { status: 401, body: { error: { code: 'PARENT_REAUTH_REQUIRED', message: 'Entre.' } } },
        'PARENT_REAUTH_REQUIRED',
      ],
      [
        { status: 401, body: { error: { code: 'SCHOOL_TICKET_INVALID' } } },
        'SCHOOL_TICKET_INVALID',
      ],
      [{ status: 401, body: { error: { code: 'UNAUTHORIZED' } } }, 'UNAUTHENTICATED'],
      [{ status: 401, body: { error: { code: 'UNAUTHENTICATED' } } }, 'UNAUTHENTICATED'],
      [{ status: 401, body: { error: { code: 'TOKEN_EXPIRED' } } }, 'UNAUTHENTICATED'],
      [{ status: 401, body: null }, 'UNAUTHENTICATED'],
    ]
    for (const [reply, code] of replies) {
      const { routes } = setup({ '/auth/school/tickets/check': reply })
      const res = await routes.check.POST(request({ code: 'T4HX9RZ2', birthDate: '2016-03-14' }))
      expect({ status: res.status, code: (await json(res)).error?.code }).toEqual({
        status: 401,
        code,
      })
    }
  })

  test('revisão: o bilhete já usado por este adulto, ligando o perfil, refaz a correção e diz o resultado', async () => {
    const syncPath = `/institutions/family/children/${child}/school-sync`
    const redeemed = (mode: string) => ({
      status: 200,
      body: {
        status: 'redeemed',
        mode,
        profileId: child,
        student: { className: '5º ano B', institutionName: 'Escola Ipê' },
      },
    })
    const ok = setup({
      '/auth/school/tickets/check': redeemed('link_existing'),
      [syncPath]: { status: 200, body: { changed: 0 } },
    })
    const res = await ok.routes.check.POST(request({ code: 'T4HX9RZ2', birthDate: '2016-03-14' }))
    expect(await json(res)).toEqual({
      status: 'redeemed',
      mode: 'link_existing',
      profileId: child,
      student: { className: '5º ano B', institutionName: 'Escola Ipê' },
      schoolSynced: true,
    })
    expect(ok.calls.map((c) => [c.path, c.method])).toEqual([
      ['/auth/school/tickets/check', 'POST'],
      [syncPath, 'POST'],
    ])
    for (const sync of [{ status: 502, body: null }, new Error('fora')] as const) {
      const failing = setup({
        '/auth/school/tickets/check': redeemed('link_existing'),
        [syncPath]: sync as GatewayResponse<unknown> | Error,
      })
      const answer = await failing.routes.check.POST(
        request({ code: 'T4HX9RZ2', birthDate: '2016-03-14' }),
      )
      expect(answer.status).toBe(200)
      expect((await json(answer)).schoolSynced).toBe(false)
    }
    // Assumir o perfil da escola não precisa de correção: nada vai ao serviço das escolas.
    const taken = setup({ '/auth/school/tickets/check': redeemed('take_provisional') })
    const took = await taken.routes.check.POST(
      request({ code: 'T4HX9RZ2', birthDate: '2016-03-14' }),
    )
    expect((await json(took)).schoolSynced).toBe(true)
    expect(taken.calls.map((c) => c.path)).toEqual(['/auth/school/tickets/check'])
  })

  test('a resposta do Auth fora da forma não vira tela', async () => {
    const { routes } = setup({
      '/auth/school/tickets/check': { status: 200, body: { status: 'ok', student: {} } },
    })
    const res = await routes.check.POST(request({ code: 'T4HX9RZ2', birthDate: '2016-03-14' }))
    expect(res.status).toBe(502)
    expect(
      readTicketCheck({
        status: 'redeemed',
        mode: 'link_existing',
        profileId: child,
        student: { className: '5º ano B', institutionName: 'Escola Ipê' },
      }),
    ).toEqual({
      status: 'redeemed',
      mode: 'link_existing',
      profileId: child,
      student: { className: '5º ano B', institutionName: 'Escola Ipê' },
    })
  })
})

describe('resgatar o bilhete', () => {
  const redeemPath = '/auth/school/tickets/redeem'
  const syncPath = `/institutions/family/children/${child}/school-sync`

  test('ligar o perfil da família: o Auth resgata e a matrícula é corrigida', async () => {
    const { routes, calls } = setup({
      [redeemPath]: {
        status: 200,
        body: { mode: 'link_existing', profileId: child, replay: false },
      },
      [syncPath]: { status: 200, body: { changed: 1 } },
    })
    const res = await routes.redeem.POST(
      request({
        code: 'T4HX-9RZ2',
        birthDate: '2016-03-14',
        mode: 'link_existing',
        profileId: child.toUpperCase(),
      }),
    )
    expect(res.status).toBe(200)
    expect(await json(res)).toEqual({ mode: 'link_existing', profileId: child, schoolSynced: true })
    expect(calls).toEqual([
      {
        path: redeemPath,
        method: 'POST',
        body: {
          code: 'T4HX9RZ2',
          birthDate: '2016-03-14',
          mode: 'link_existing',
          profileId: child,
        },
      },
      { path: syncPath, method: 'POST', body: {} },
    ])
  })

  test('a correção que falha não desfaz o resgate: a tela diz que a escola atualiza depois', async () => {
    for (const sync of [{ status: 502, body: null }, new Error('fora')] as const) {
      const { routes } = setup({
        [redeemPath]: { status: 200, body: { mode: 'link_existing', profileId: child } },
        [syncPath]: sync as GatewayResponse<unknown> | Error,
      })
      const res = await routes.redeem.POST(
        request({
          code: 'T4HX9RZ2',
          birthDate: '2016-03-14',
          mode: 'link_existing',
          profileId: child,
        }),
      )
      expect(res.status).toBe(200)
      expect((await json(res)).schoolSynced).toBe(false)
    }
  })

  test('revisão final: o perfil da escola com atividades passa com o código, sem correção', async () => {
    const { routes, calls } = setup({
      [redeemPath]: {
        status: 409,
        body: {
          error: { code: 'SCHOOL_PROVISIONAL_HAS_WORK', message: 'Use o perfil da escola.' },
        },
      },
    })
    const res = await routes.redeem.POST(
      request({
        code: 'T4HX9RZ2',
        birthDate: '2016-03-14',
        mode: 'link_existing',
        profileId: child,
      }),
    )
    expect(res.status).toBe(409)
    expect((await json(res)).error?.code).toBe('SCHOOL_PROVISIONAL_HAS_WORK')
    expect(calls.map((c) => c.path)).toEqual([redeemPath])
  })

  test('assumir o perfil da escola: sem correção (a matrícula já aponta para ele)', async () => {
    const { routes, calls } = setup({
      [redeemPath]: { status: 200, body: { mode: 'take_provisional', profileId: child } },
    })
    const res = await routes.redeem.POST(
      request({ code: 'T4HX9RZ2', birthDate: '2016-03-14', mode: 'take_provisional' }),
    )
    expect(await json(res)).toEqual({
      mode: 'take_provisional',
      profileId: child,
      schoolSynced: true,
    })
    expect(calls.map((c) => c.path)).toEqual([redeemPath])
  })

  test('o "entre de novo" do Auth chega à tela como PARENT_REAUTH_REQUIRED, sem correção', async () => {
    const { routes, calls } = setup({
      [redeemPath]: {
        status: 403,
        body: { error: { code: 'PARENT_REAUTH_REQUIRED', message: 'Entre novamente.' } },
      },
    })
    const res = await routes.redeem.POST(
      request({
        code: 'T4HX9RZ2',
        birthDate: '2016-03-14',
        mode: 'link_existing',
        profileId: child,
      }),
    )
    expect(res.status).toBe(403)
    expect((await json(res)).error).toEqual({
      code: 'PARENT_REAUTH_REQUIRED',
      message: 'Entre novamente.',
    })
    expect(calls.map((c) => c.path)).toEqual([redeemPath])
  })

  test('ligar sem perfil, ou assumir com perfil: 400 sem ir ao Auth', async () => {
    for (const body of [
      { code: 'T4HX9RZ2', birthDate: '2016-03-14', mode: 'link_existing' },
      { code: 'T4HX9RZ2', birthDate: '2016-03-14', mode: 'take_provisional', profileId: child },
      { code: 'T4HX9RZ2', birthDate: '2016-03-14', mode: 'outro' },
    ]) {
      const { routes, calls } = setup({})
      const res = await routes.redeem.POST(request(body))
      expect(res.status).toBe(400)
      expect(calls).toEqual([])
    }
  })
})
