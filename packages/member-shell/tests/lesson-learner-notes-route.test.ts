import { describe, expect, test } from 'bun:test'
import type { SessionUser } from '../src/lib/types'
import { createLearningRoutes } from '../src/routes/learning'
import { createParentLessonNotesRoutes } from '../src/routes/parent-lesson-notes'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

// O que a criança conta na aula (11/12/2026): o BFF da aula (ler e gravar) e o do acompanhamento.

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
const context = { params: Promise.resolve({ lessonId }) }
const saved = {
  note: {
    kind: 'previsao',
    sectionId,
    text: 'A porta abre.',
    spoken: false,
    updatedAt: '2026-12-11T12:00:00.000Z',
  },
}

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
    body: JSON.stringify(body),
  })
const get = (viewer: string | null = child.id) =>
  new Request('https://kids.test/api', { headers: viewer ? { 'x-sz-viewer': viewer } : {} })

describe('o BFF da aula: ler e gravar o que a criança contou', () => {
  test('grava com o corpo conferido e devolve o registro como ficou na conta', async () => {
    const { routes, calls } = lesson()
    const response = await routes.learningNotes.PUT(
      put({ kind: 'previsao', sectionId, text: '  A porta abre.  ' }),
      context,
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual(saved)
    expect(calls).toEqual([
      {
        path: `/members/lessons/${lessonId}/learner-notes`,
        opts: expect.objectContaining({
          method: 'PUT',
          body: { kind: 'previsao', sectionId, text: 'A porta abre.', spoken: false },
        }),
      },
    ])
  })

  test('corpo fora da forma, perfil trocado e sessão ausente não chegam ao Members', async () => {
    const { routes, calls } = lesson()
    for (const body of [
      { kind: 'previsao', text: 'Sem parte' },
      { kind: 'reflexao', text: '   ' },
      { kind: 'reflexao', text: 'x'.repeat(281) },
      { kind: 'reflexao', text: 'Dono', profileId: child.id },
    ])
      expect((await routes.learningNotes.PUT(put(body), context)).status).toBe(400)
    expect(
      (await routes.learningNotes.PUT(put({ kind: 'aprendi', text: 'Oi' }, 'outro'), context))
        .status,
    ).toBe(409)
    expect(
      (
        await routes.learningNotes.GET(get(), {
          params: Promise.resolve({ lessonId: 'nao-e-uuid' }),
        })
      ).status,
    ).toBe(400)
    const semSessao = createLearningRoutes({
      session: { getSession: async () => null },
      gateway: { gatewayFetch: async () => ({ status: 200, body: saved }) },
    })
    expect((await semSessao.learningNotes.GET(get(), context)).status).toBe(401)
    expect(calls).toEqual([])
  })

  test('resposta fora do contrato vira 502 (nunca "guardado"); a recusa do Members passa', async () => {
    const torta = lesson({ status: 200, body: { ok: true } })
    expect(
      (await torta.routes.learningNotes.PUT(put({ kind: 'aprendi', text: 'Oi' }), context)).status,
    ).toBe(502)
    const outraAula = lesson({
      status: 200,
      body: { lessonId: sectionId, notes: [] },
    })
    expect((await outraAula.routes.learningNotes.GET(get(), context)).status).toBe(502)
    const recusa = lesson({ status: 403, body: { error: { code: 'FORBIDDEN' } } })
    const response = await recusa.routes.learningNotes.PUT(
      put({ kind: 'aprendi', text: 'Oi' }),
      context,
    )
    expect(response.status).toBe(403)
    const lida = lesson({ status: 200, body: { lessonId, notes: [saved.note] } })
    const leitura = await lida.routes.learningNotes.GET(get(), context)
    expect(leitura.status).toBe(200)
    expect(await leitura.json()).toEqual({ lessonId, notes: [saved.note] })
    expect(lida.calls[0]?.opts.method).toBe('GET')
  })
})

describe('o BFF do acompanhamento: os registros recentes da criança', () => {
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
    notes: [
      {
        lessonId,
        lessonTitle: 'A chave e a porta',
        courseTitle: 'Construtor de Jogos',
        sectionTitle: 'Duas condições',
        kind: 'previsao',
        text: 'A porta abre.',
        spoken: false,
        updatedAt: '2026-12-11T12:00:00.000Z',
      },
    ],
  }
  const req = (query = '') =>
    new Request(`http://familia.test/api/familia/children/${profileId}/lesson-notes${query}`, {
      headers: { 'x-sz-session': sid },
    })
  const params = { params: Promise.resolve({ id: profileId }) }

  test('a sessão do responsável lê; filtro, outro perfil e campo a mais não passam', async () => {
    const calls: string[] = []
    const routes = createParentLessonNotesRoutes(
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
    expect(calls).toEqual([`/members/parents/children/${profileId}/lesson-notes`])
    expect((await routes.GET(req('?limit=100'), params)).status).toBe(400)
    for (const value of [
      { ...body, profileId: sid },
      { ...body, notes: [{ ...body.notes[0], accountId: sid }] },
    ]) {
      const torta = createParentLessonNotesRoutes({ getSession: async () => parent }, async () => ({
        status: 200,
        body: value,
      }))
      expect((await torta.GET(req(), params)).status).toBe(503)
    }
  })

  test('a negação do Members é mantida e a sessão da criança não vira responsável', async () => {
    const denied = createParentLessonNotesRoutes({ getSession: async () => parent }, async () => ({
      status: 404,
      body: { error: { code: 'CONTENT_NOT_FOUND' } },
    }))
    expect((await denied.GET(req(), params)).status).toBe(404)
    let calls = 0
    const crianca = createParentLessonNotesRoutes(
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
