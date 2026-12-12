import { describe, expect, test } from 'bun:test'
import type { SessionUser } from '../src/lib/types'
import { createLearningRoutes } from '../src/routes/learning'
import { createParentLessonInvestigationsRoutes } from '../src/routes/parent-lesson-notes'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

// O diário de testes do Inventor (11/12/2026): o BFF da aula (os testes da aula, gravar um pelo id
// da tela e os recentes do perfil) e o do acompanhamento.

const child: SessionUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: '',
  firstName: 'Aluno',
  lastName: '',
  role: 'customer',
  status: 'active',
  activeProfile: { accountId: '22222222-2222-4222-8222-222222222222' },
}
const lessonId = '33333333-3333-4333-8333-333333333333'
const sectionId = '44444444-4444-4444-8444-444444444444'
const investigationId = '55555555-5555-4555-8555-555555555555'
const listContext = { params: Promise.resolve({ lessonId }) }
const oneContext = { params: Promise.resolve({ lessonId, investigationId }) }
const input = {
  sectionId,
  caso: 'Drone com velocidade 6',
  esperava: 'Parar na parede',
  hipotese: '  Com 6 ele pula a parede  ',
  rotulo: 'vou-verificar',
  mudanca: 'Conferi antes de andar',
  resultado: '',
  estado: 'aberta',
}
const investigation = {
  id: investigationId,
  lessonId,
  sectionId,
  caso: 'Drone com velocidade 6',
  esperava: 'Parar na parede',
  hipotese: 'Com 6 ele pula a parede',
  rotulo: 'vou-verificar',
  mudanca: 'Conferi antes de andar',
  resultado: '',
  estado: 'aberta',
  spoken: false,
  createdAt: '2026-12-11T12:00:00.000Z',
  updatedAt: '2026-12-11T12:00:00.000Z',
}
const saved = { investigation }

function lesson(reply: GatewayResponse = { status: 200, body: saved }, current = child) {
  const calls: Array<{ path: string; opts: CallOpts }> = []
  const routes = createLearningRoutes({
    session: { getSession: async () => current },
    gateway: {
      gatewayFetch: async (path, opts) => {
        calls.push({ path, opts })
        return reply
      },
    },
  })
  return { routes, calls }
}
const put = (body: unknown, viewer: string | null = child.id) =>
  new Request('https://kids.test/api', {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...(viewer ? { 'x-sz-viewer': viewer } : {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
const get = (viewer: string | null = child.id) =>
  new Request('https://kids.test/api', { headers: viewer ? { 'x-sz-viewer': viewer } : {} })

describe('o BFF da aula: o diário de testes do Inventor', () => {
  test('grava com o corpo conferido e devolve o teste como ficou na conta', async () => {
    const { routes, calls } = lesson()
    const response = await routes.learningInvestigation.PUT(
      put({ ...input, createdAt: '2026-12-10T09:00:00.000Z' }),
      oneContext,
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual(saved)
    expect(calls).toEqual([
      {
        path: `/members/lessons/${lessonId}/investigations/${investigationId}`,
        opts: expect.objectContaining({
          method: 'PUT',
          body: {
            ...input,
            hipotese: 'Com 6 ele pula a parede',
            spoken: false,
            createdAt: '2026-12-10T09:00:00.000Z',
          },
        }),
      },
    ])
  })

  test('corpo fora da forma, corpo grande, ids tortos e sessão ausente não chegam ao Members', async () => {
    const { routes, calls } = lesson()
    for (const body of [
      { ...input, hipotese: '   ' },
      { ...input, caso: 'x'.repeat(281) },
      { ...input, rotulo: 'acho' },
      { ...input, estado: 'fechada' },
      { ...input, createdAt: 'ontem' },
      { ...input, profileId: child.id },
      'não é json',
    ])
      expect((await routes.learningInvestigation.PUT(put(body), oneContext)).status).toBe(400)
    expect(
      (await routes.learningInvestigation.PUT(put(`{"x":"${'a'.repeat(9000)}"}`), oneContext))
        .status,
    ).toBe(413)
    expect(
      (
        await routes.learningInvestigation.PUT(put(input), {
          params: Promise.resolve({ lessonId, investigationId: 'nao-e-uuid' }),
        })
      ).status,
    ).toBe(400)
    expect(
      (
        await routes.learningInvestigations.GET(get(), {
          params: Promise.resolve({ lessonId: 'nao-e-uuid' }),
        })
      ).status,
    ).toBe(400)
    expect((await routes.learningInvestigation.PUT(put(input, 'outro'), oneContext)).status).toBe(
      409,
    )
    expect((await routes.learnerInvestigationsRecent.GET(get('outro'))).status).toBe(409)
    const semSessao = createLearningRoutes({
      session: { getSession: async () => null },
      gateway: { gatewayFetch: async () => ({ status: 200, body: saved }) },
    })
    expect((await semSessao.learningInvestigations.GET(get(), listContext)).status).toBe(401)
    expect((await semSessao.learnerInvestigationsRecent.GET(get())).status).toBe(401)
    expect(calls).toEqual([])
  })

  test('o suporte só lê: a gravação não sai do BFF', async () => {
    const { routes, calls } = lesson({ status: 200, body: saved }, {
      ...child,
      act: { sub: '66666666-6666-4666-8666-666666666666', mode: 'readonly' },
    } as SessionUser)
    const response = await routes.learningInvestigation.PUT(put(input), oneContext)
    expect(response.status).toBe(403)
    expect(calls).toEqual([])
  })

  test('resposta fora do contrato vira 502 (nunca "guardado"); a recusa do Members passa', async () => {
    const torta = lesson({ status: 200, body: { ok: true } })
    expect((await torta.routes.learningInvestigation.PUT(put(input), oneContext)).status).toBe(502)
    const outroTeste = lesson({
      status: 200,
      body: { investigation: { ...investigation, id: sectionId } },
    })
    expect((await outroTeste.routes.learningInvestigation.PUT(put(input), oneContext)).status).toBe(
      502,
    )
    const outraAula = lesson({ status: 200, body: { lessonId: sectionId, investigations: [] } })
    expect((await outraAula.routes.learningInvestigations.GET(get(), listContext)).status).toBe(502)
    const recusa = lesson({ status: 409, body: { error: { code: 'LESSON_INVESTIGATION_TAKEN' } } })
    const response = await recusa.routes.learningInvestigation.PUT(put(input), oneContext)
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({ error: { code: 'LESSON_INVESTIGATION_TAKEN' } })
    const lida = lesson({ status: 200, body: { lessonId, investigations: [investigation] } })
    const leitura = await lida.routes.learningInvestigations.GET(get(), listContext)
    expect(leitura.status).toBe(200)
    expect(await leitura.json()).toEqual({ lessonId, investigations: [investigation] })
    expect(lida.calls).toEqual([
      {
        path: `/members/lessons/${lessonId}/investigations`,
        opts: expect.objectContaining({ method: 'GET' }),
      },
    ])
  })

  test('os recentes do perfil: a aula, o curso e os números; fora do contrato vira 502', async () => {
    const recentes = {
      investigations: [
        { ...investigation, lessonTitle: 'O drone e a parede', courseSlug: 'inventor-de-jogos' },
      ],
      totals: { testes: 7, confirmadas: 3 },
    }
    const lida = lesson({ status: 200, body: recentes })
    const response = await lida.routes.learnerInvestigationsRecent.GET(get())
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual(recentes)
    expect(lida.calls).toEqual([
      {
        path: '/members/learner-investigations/recent',
        opts: expect.objectContaining({ method: 'GET' }),
      },
    ])
    const semNumeros = lesson({ status: 200, body: { investigations: [] } })
    expect((await semNumeros.routes.learnerInvestigationsRecent.GET(get())).status).toBe(502)
  })
})

describe('o BFF do acompanhamento: os testes recentes da criança', () => {
  const profileId = '10000000-0000-4000-8000-000000000001',
    sid = '10000000-0000-4000-8000-000000000002'
  const parent: SessionUser = {
    id: sid,
    email: 'parent@example.invalid',
    firstName: 'Pessoa',
    lastName: 'Teste',
    role: 'customer',
    status: 'active',
    regularSessionId: sid,
  }
  const body = {
    profileId,
    investigations: [
      {
        lessonId,
        lessonTitle: 'O drone e a parede',
        courseTitle: 'Inventor de Jogos',
        sectionTitle: 'Conferir antes de andar',
        caso: 'Drone com velocidade 6',
        hipotese: 'Com 6 ele pula a parede',
        rotulo: 'vou-verificar',
        resultado: 'Parou na parede.',
        estado: 'confirmada',
        updatedAt: '2026-12-11T12:00:00.000Z',
      },
    ],
  }
  const req = (query = '') =>
    new Request(`http://familia.test/api/familia/children/${profileId}/investigations${query}`, {
      headers: { 'x-sz-session': sid },
    })
  const params = { params: Promise.resolve({ id: profileId }) }

  test('a sessão do responsável lê; filtro, outro perfil e campo a mais não passam', async () => {
    const calls: string[] = []
    const routes = createParentLessonInvestigationsRoutes(
      { getSession: async () => parent },
      async (path) => {
        calls.push(path)
        return { status: 200, body }
      },
    )
    const response = await routes.GET(req(), params)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual(body)
    expect(calls).toEqual([`/members/parents/children/${profileId}/investigations`])
    expect((await routes.GET(req('?limit=100'), params)).status).toBe(400)
    for (const value of [
      { ...body, profileId: sid },
      { ...body, investigations: [{ ...body.investigations[0], accountId: sid }] },
    ]) {
      const torta = createParentLessonInvestigationsRoutes(
        { getSession: async () => parent },
        async () => ({ status: 200, body: value }),
      )
      expect((await torta.GET(req(), params)).status).toBe(503)
    }
  })

  test('a negação do Members é mantida e a sessão da criança não vira responsável', async () => {
    const denied = createParentLessonInvestigationsRoutes(
      { getSession: async () => parent },
      async () => ({ status: 404, body: { error: { code: 'CONTENT_NOT_FOUND' } } }),
    )
    expect((await denied.GET(req(), params)).status).toBe(404)
    let calls = 0
    const crianca = createParentLessonInvestigationsRoutes(
      { getSession: async () => ({ ...parent, activeProfile: { accountId: sid } }) },
      async () => {
        calls++
        return { status: 200, body }
      },
    )
    expect((await crianca.GET(req(), params)).status).toBe(403)
    expect(calls).toBe(0)
  })
})
