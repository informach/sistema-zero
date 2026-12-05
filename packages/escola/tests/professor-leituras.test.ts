import { beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * A3: as leituras das telas do professor (`server/school-reads.ts`, `server/teaching-reads.ts` e
 * `server/teaching-classes.ts`). A borda é dublê: aqui se prova o caminho pedido, a forma do corpo
 * (o que não tem o que a tela usa vira `{ok:false, status: 502}`) e as turmas de cada função.
 */
const ESCOLA = '11111111-1111-4111-8111-111111111111'
const TURMA = '44444444-4444-4444-8444-000000000003'
const ATIVIDADE = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000012'
const AULA = 'bbbbbbbb-bbbb-4bbb-8bbb-000000000003'
const calls: Array<{ path: string; opts: Record<string, unknown> }> = []
let replies: Record<string, { status: number; body: unknown }> = {}
const shellMock = {
  shell: {
    gateway: {
      gatewayFetchReadonly: async (path: string, opts: Record<string, unknown>) => {
        calls.push({ path, opts })
        const key = Object.keys(replies).find((k) => path.endsWith(k))
        return key ? replies[key] : { status: 404, body: null }
      },
    },
  },
}
mock.module('server-only', () => ({}))
mock.module('@/server/shell', () => shellMock)
mock.module('../src/server/shell', () => shellMock)
const reads = await import('../src/server/school-reads')
const teaching = await import('../src/server/teaching-reads')
const { readTeachingClass, readTeachingClasses } = await import('../src/server/teaching-classes')
const data = await import('./fixtures/professor-data')

const espaco = (rest: string) => `/institutions/space/${ESCOLA}/school${rest}`

beforeEach(() => {
  calls.length = 0
  replies = {}
})

describe('A3: as leituras do espaço da escola para o professor', () => {
  test('cada leitura pede o caminho certo e confere a forma do corpo', async () => {
    replies = {
      '/my-classes': { status: 200, body: { classes: data.myClasses } },
      '/students': { status: 200, body: { students: data.roster } },
      [`/activities/${ATIVIDADE}`]: { status: 200, body: { activity: data.detail5B } },
      '/results': { status: 200, body: data.results5B },
      [`/threads/${data.THEO}`]: { status: 200, body: data.thread },
      '/session': { status: 200, body: { session: null } },
    }
    expect((await reads.readMyClasses(ESCOLA)).ok).toBe(true)
    expect((await reads.readClassStudents(ESCOLA, TURMA)).ok).toBe(true)
    expect((await reads.readActivity(ESCOLA, ATIVIDADE)).ok).toBe(true)
    expect((await reads.readResults(ESCOLA, ATIVIDADE)).ok).toBe(true)
    expect((await reads.readThread(ESCOLA, ATIVIDADE, data.THEO)).ok).toBe(true)
    // Sem aula aberta, `session: null` é uma leitura que deu certo.
    expect(await reads.readClassSession(ESCOLA, TURMA)).toEqual({
      ok: true,
      data: { session: null },
    })
    expect(calls.map((c) => [c.path, c.opts.query])).toEqual([
      [espaco('/my-classes'), undefined],
      [espaco(`/classes/${TURMA}/students`), undefined],
      [espaco(`/activities/${ATIVIDADE}`), undefined],
      // A turma inteira (até 40 alunos) numa página só.
      [espaco(`/activities/${ATIVIDADE}/results`), { limit: 60 }],
      [espaco(`/activities/${ATIVIDADE}/threads/${data.THEO}`), { limit: 100 }],
      [espaco(`/classes/${TURMA}/session`), undefined],
    ])
  })

  test('o corpo sem o que a tela usa é erro daquela parte', async () => {
    replies = {
      '/my-classes': { status: 200, body: { turmas: [] } },
      [`/activities/${ATIVIDADE}`]: { status: 200, body: { activity: { id: ATIVIDADE } } },
      '/results': { status: 200, body: { rows: [] } },
      '/session': { status: 200, body: {} },
    }
    expect(await reads.readMyClasses(ESCOLA)).toEqual({ ok: false, status: 502 })
    expect(await reads.readActivity(ESCOLA, ATIVIDADE)).toEqual({ ok: false, status: 502 })
    expect(await reads.readResults(ESCOLA, ATIVIDADE)).toEqual({ ok: false, status: 502 })
    expect(await reads.readClassSession(ESCOLA, TURMA)).toEqual({ ok: false, status: 502 })
    expect(await reads.readClassStudents(ESCOLA, TURMA)).toEqual({ ok: false, status: 404 })
  })
})

describe('A3: o que o professor lê do Members', () => {
  test('a Jornada leva o posto; o cartão da aula vai por POST e sem aula nem pergunta', async () => {
    replies = {
      '/members/school/journey': { status: 200, body: data.journey },
      '/members/school/lessons': { status: 200, body: { lessons: [data.lessonCard] } },
    }
    expect((await teaching.readJourney('noob')).ok).toBe(true)
    expect(await teaching.readLessonCards([])).toEqual({ ok: true, data: { lessons: [] } })
    expect((await teaching.readLessonCards([AULA, AULA])).ok).toBe(true)
    expect(calls).toEqual([
      { path: '/members/school/journey', opts: { query: { level: 'noob' } } },
      { path: '/members/school/lessons', opts: { method: 'POST', body: { lessonIds: [AULA] } } },
    ])
  })

  test('a biblioteca, a formação e os certificados conferem a forma; a recusa vira o status', async () => {
    replies = {
      '/members/school/library': { status: 200, body: data.library },
      '/members/school/formation': { status: 200, body: { cursos: [] } },
      '/members/certificates': { status: 403, body: null },
    }
    expect((await teaching.readLibrary()).ok).toBe(true)
    expect(await teaching.readFormation()).toEqual({ ok: false, status: 502 })
    expect(await teaching.readOwnCertificates()).toEqual({ ok: false, status: 403 })
  })
})

describe('A3: as turmas de cada função', () => {
  test('o professor: as turmas dele; a turma de outra pessoa é 404', async () => {
    replies = { '/my-classes': { status: 200, body: { classes: data.myClasses } } }
    const link = { institutionId: ESCOLA, role: 'professor' as const }
    expect((await readTeachingClasses(link)).ok).toBe(true)
    expect((await readTeachingClass(link, data.T5B)).ok).toBe(true)
    expect(await readTeachingClass(link, data.T6A)).toEqual({ ok: false, status: 404 })
  })

  test('a coordenação: as turmas ativas do ano em andamento; qualquer turma da escola pelo id', async () => {
    const { year, classes } = await import('./fixtures/escola-data')
    replies = {
      '/years': { status: 200, body: { years: [year] } },
      '/classes': {
        status: 200,
        body: { classes: [...classes, { ...classes[0], id: TURMA, status: 'encerrada' }] },
      },
    }
    const link = { institutionId: ESCOLA, role: 'coordenacao' as const }
    const list = await readTeachingClasses(link)
    expect(list.ok && list.data.every((c) => c.status === 'ativa')).toBe(true)
    expect(calls.find((c) => c.path.endsWith('/classes'))?.opts.query).toEqual({ yearId: year.id })
    expect((await readTeachingClass(link, data.T6A)).ok).toBe(true)
  })
})
