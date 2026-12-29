import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { LessonSetLessonView } from '@sistemazero/core/lesson-sets'

/**
 * Os conjuntos de aulas no Admin (Famílias e Escolas, lote 18; contrato
 * `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 2.6, 10 e 15.6): o BFF repassa ao
 * gateway só os campos do contrato, recusa id fora do formato sem ir ao gateway, devolve o 204 do
 * apagar sem corpo e os erros do members no envelope que a tela lê. Mais as réguas puras da tela.
 */

mock.module('server-only', () => ({}))
// ⚠️ O double espalha o módulo real: o `mock.module` vaza para os outros arquivos do processo.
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

const list = await import('../src/app/api/members/lesson-sets/route')
const one = await import('../src/app/api/members/lesson-sets/[id]/route')
const courses = await import('../src/app/api/members/lesson-sets/courses/route')
const lib = await import('../src/lib/lesson-sets')

const ID = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const COURSE = '9d2a4f6e-1b3c-4d5e-8f7a-6b5c4d3e2f1a'
const L1 = 'c0000001-0000-4000-8000-000000000001'
const L2 = 'c0000002-0000-4000-8000-000000000002'
const L3 = 'c0000003-0000-4000-8000-000000000003'
const BASE = '/members/admin/lesson-sets'

function req(path: string, method = 'GET', body?: unknown) {
  return new Request(`https://admin.test${path}`, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeEach(() => {
  calls.length = 0
  reply = { status: 200, body: { ok: true } }
})

describe('lote 18: o BFF dos conjuntos de aulas', () => {
  test('a lista repassa só o curso em uuid e o estado do vocabulário', async () => {
    await list.GET(req(`/api/members/lesson-sets?courseId=${COURSE}&status=publicado`))
    await list.GET(req('/api/members/lesson-sets?courseId=../auth&status=ativa'))
    await list.GET(req('/api/members/lesson-sets'))
    expect(calls.map((c) => [c.method, c.path, c.query])).toEqual([
      ['GET', BASE, { courseId: COURSE, status: 'publicado' }],
      ['GET', BASE, { courseId: undefined, status: undefined }],
      ['GET', BASE, { courseId: undefined, status: undefined }],
    ])
  })

  test('criar e mudar levam só os campos do contrato', async () => {
    await list.POST(
      req('/api/members/lesson-sets', 'POST', {
        courseId: COURSE,
        title: 'Nave Contra Asteroides, aulas 1 a 3',
        description: null,
        meetings: 2,
        lessonIds: [L1, L2, L3],
        status: 'publicado',
        createdBy: 'forjado',
      }),
    )
    await one.PATCH(
      req('/x', 'PATCH', {
        title: 'Outro nome',
        description: 'Para começar.',
        meetings: null,
        lessonIds: [L1],
        status: 'arquivado',
        courseId: COURSE,
        updatedBy: 'forjado',
      }),
      ctx(ID),
    )
    await list.POST(req('/api/members/lesson-sets', 'POST', ['lixo']))
    expect(calls.map((c) => [c.method, c.path, c.body])).toEqual([
      [
        'POST',
        BASE,
        {
          courseId: COURSE,
          title: 'Nave Contra Asteroides, aulas 1 a 3',
          description: null,
          meetings: 2,
          lessonIds: [L1, L2, L3],
        },
      ],
      [
        'PATCH',
        `${BASE}/${ID}`,
        {
          title: 'Outro nome',
          description: 'Para começar.',
          meetings: null,
          lessonIds: [L1],
          status: 'arquivado',
        },
      ],
      ['POST', BASE, {}],
    ])
  })

  test('ler um, os cursos e apagar vão aos caminhos do contrato; o 204 volta sem corpo', async () => {
    await one.GET(req('/x'), ctx(ID))
    await courses.GET()
    reply = { status: 204, body: null }
    const deleted = await one.DELETE(req('/x', 'DELETE'), ctx(ID))
    expect(calls.map((c) => [c.method, c.path])).toEqual([
      ['GET', `${BASE}/${ID}`],
      ['GET', `${BASE}/courses`],
      ['DELETE', `${BASE}/${ID}`],
    ])
    expect(deleted.status).toBe(204)
    expect(await deleted.text()).toBe('')
  })

  test('id fora do formato para no BFF com 404, sem ir ao gateway', async () => {
    const responses = [
      await one.GET(req('/x'), ctx('abc')),
      await one.PATCH(req('/x', 'PATCH', { status: 'publicado' }), ctx('../auth')),
      await one.DELETE(req('/x', 'DELETE'), ctx('courses2')),
    ]
    expect(responses.map((r) => r.status)).toEqual([404, 404, 404])
    for (const res of responses)
      expect(await res.json()).toEqual({
        error: { code: 'LESSON_SET_NOT_FOUND', message: 'Não encontramos este conjunto.' },
      })
    expect(calls).toHaveLength(0)
  })

  test('a vista e o erro do members chegam à tela com o código e a frase; corpo estranho vira genérico', async () => {
    const view = { sets: [{ id: ID, title: 'Nave' }] }
    reply = { status: 200, body: view }
    let res = await list.GET(req('/api/members/lesson-sets'))
    expect(await res.json()).toEqual(view)
    reply = {
      status: 409,
      body: { error: { code: 'LESSON_SET_STATE', message: 'Só o rascunho pode ser apagado.' } },
    }
    res = await one.DELETE(req('/x', 'DELETE'), ctx(ID))
    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({
      error: { code: 'LESSON_SET_STATE', message: 'Só o rascunho pode ser apagado.' },
    })
    reply = { status: 502, body: '<html>bad gateway</html>' }
    res = await courses.GET()
    expect(res.status).toBe(502)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('UPSTREAM_ERROR')
  })
})

describe('lote 18: as réguas da tela dos conjuntos', () => {
  const lesson = (id: string, number: number | null, available = true): LessonSetLessonView => ({
    id,
    number,
    title: `Aula ${id.slice(-1)}`,
    available,
  })

  test('as ações de cada estado e o estado que cada uma pede', () => {
    expect(lib.lessonSetActions('rascunho')).toEqual(['publish', 'deleteDraft'])
    expect(lib.lessonSetActions('publicado')).toEqual(['archive'])
    expect(lib.lessonSetActions('arquivado')).toEqual(['restore'])
    expect(lib.LESSON_SET_ACTION_TARGET).toEqual({
      publish: 'publicado',
      archive: 'arquivado',
      restore: 'publicado',
    })
    expect(Object.values(lib.LESSON_SET_ACTION_LABELS)).toEqual([
      'Publicar',
      'Arquivar',
      'Voltar a usar',
      'Apagar o rascunho',
    ])
    expect(lib.LESSON_SET_STATUS_FILTERS.map((f) => f.label)).toEqual([
      'Todos',
      'Rascunho',
      'Em uso',
      'Arquivado',
    ])
  })

  test('as caixas: o curso em ordem, depois as do conjunto que o curso não traz; os marcados na ordem do curso', () => {
    const rows = lib.lessonSetFormLessons(
      [lesson(L1, 1), lesson(L2, 2, false)],
      [lesson(L2.toUpperCase(), 2), lesson(L3, null)],
    )
    expect(rows.map((r) => r.id)).toEqual([L1, L2, L3])
    expect(lib.lessonIdsInOrder(rows, [L3, L1.toUpperCase(), 'fora'])).toEqual([L1, L3])
    expect(lib.lessonNumbersOf(rows, [L3, L2, L1])).toEqual([1, 2])
  })

  test('o que mudou vai no PATCH; as aulas iguais em outra ordem contam como mudança', () => {
    const current = {
      title: 'Nave',
      description: null,
      meetings: 2,
      lessons: [lesson(L1, 1), lesson(L2, 2)],
    }
    const same = { title: 'Nave', description: null, meetings: 2, lessonIds: [L1, L2] }
    expect(lib.lessonSetChanges(current, same)).toEqual({})
    expect(lib.lessonSetChanges(current, { ...same, lessonIds: [L1.toUpperCase(), L2] })).toEqual(
      {},
    )
    expect(
      lib.lessonSetChanges(current, {
        title: 'Nave, aulas 1 e 2',
        description: 'Para começar.',
        meetings: null,
        lessonIds: [L2, L1],
      }),
    ).toEqual({
      title: 'Nave, aulas 1 e 2',
      description: 'Para começar.',
      meetings: null,
      lessonIds: [L2, L1],
    })
    expect(lib.sameLessonsAsSaved(current, [L2, L1])).toBe(true)
    expect(lib.sameLessonsAsSaved(current, [L1])).toBe(false)
    expect(lib.sameLessonsAsSaved(current, [L1, L2, L3])).toBe(false)
  })

  test('cada recusa da régua do core cai no seu campo', () => {
    expect(lib.lessonSetIssueField('Escolha um curso gravado para crianças.')).toBe('course')
    expect(lib.lessonSetIssueField('Escreva o nome do conjunto, com 3 a 120 caracteres.')).toBe(
      'title',
    )
    expect(lib.lessonSetIssueField('Um conjunto tem de 1 a 12 aulas.')).toBe('lessons')
    expect(lib.lessonSetIssueField('As aulas precisam ser do curso escolhido.')).toBe('lessons')
    expect(lib.lessonSetIssueField('Os encontros vão de 1 a 20.')).toBe('meetings')
    expect(lib.lessonSetIssueField('A descrição vai até 300 caracteres.')).toBe('description')
    expect(lib.lessonSetIssueField('Confira os dados do conjunto.')).toBeNull()
  })

  test('os recados dos erros: a frase do members, com a de reserva', () => {
    const msg = lib.lessonSetErrorMessage
    const publish = 'Para publicar, todas as aulas precisam estar no ar e o curso, publicado.'
    expect(msg({ status: 409, code: 'LESSON_SET_STATE', message: publish })).toBe(publish)
    expect(msg({ status: 409, code: 'LESSON_SET_STATE' })).toBe(
      'Este conjunto mudou de estado. Veja a lista de novo.',
    )
    expect(
      msg({ status: 400, code: 'LESSON_SET_INVALID', message: 'Os encontros vão de 1 a 20.' }),
    ).toBe('Os encontros vão de 1 a 20.')
    expect(msg({ status: 400, code: 'LESSON_SET_INVALID', message: ' ' })).toBe(
      'Confira os dados do conjunto.',
    )
    expect(msg({ status: 404, code: 'LESSON_SET_NOT_FOUND' })).toBe(
      'Não encontramos este conjunto.',
    )
    expect(msg({ status: 404, code: 'NOT_FOUND', message: 'Rota não encontrada' })).toBe(
      'Os conjuntos ainda não estão ligados neste ambiente.',
    )
    expect(msg({ status: 424, code: 'UPSTREAM_ERROR', message: 'x' })).toBe(
      'Os conjuntos ainda não estão ligados neste ambiente.',
    )
    expect(msg({ status: 403, code: 'FORBIDDEN', message: 'x' })).toBe('Só Admin pode fazer isto.')
    expect(msg({ status: 429, code: 'RATE_LIMITED', message: 'x' })).toContain('Espere um minuto')
    expect(msg({ status: 502, code: 'UPSTREAM_ERROR', message: 'x' })).toContain('Tente de novo')
    expect(msg(null, 'Não deu.')).toBe('Não deu.')
  })
})
