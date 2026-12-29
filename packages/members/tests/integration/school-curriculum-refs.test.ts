import { describe, expect, test } from 'bun:test'
import type { LessonCurriculumRefView } from '@sistemazero/core/learning/curriculum-refs'
import { Elysia } from 'elysia'
import { LessonCurriculumRefsService } from '../../src/application/lesson-curriculum/lesson-curriculum-refs.service'
import type { LessonCurriculumRefsRepository } from '../../src/domain/ports/lesson-curriculum-refs.port'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import {
  SCHOOL_CURRICULUM_REFS_MAX_LESSONS,
  schoolCurriculumRefsRoutes,
} from '../../src/interfaces/http/routes/lesson-curriculum-refs.routes'

// A2 (Sistema Zero Escola, G12): a equipe da escola lê as referências da BNCC das aulas que atribuiu.

const TOKEN = 'internal-token-18-chars!!'
const ESCOLA = '66666666-6666-4666-8666-666666666666'
const AULA_1 = '11111111-1111-4111-8111-111111111111'
const AULA_2 = '22222222-2222-4222-8222-222222222222'
const PESSOA = '33333333-3333-4333-8333-333333333333'

const REFS = new Map<string, LessonCurriculumRefView[]>([
  [
    AULA_1,
    [
      { code: 'EF05CO04', text: 'Criar e simular algoritmos.', position: 0 },
      { code: 'CG5', text: 'Cultura digital.', position: 1 },
    ],
  ],
])

const silent = {
  debug() {},
  info() {},
  warn() {},
  error() {},
  child() {
    return silent
  },
} as unknown as Parameters<typeof buildErrorResponse>[0]['logger']

function montar(opts: { courseMarks?: boolean } = {}) {
  const asked: string[][] = []
  const repository: LessonCurriculumRefsRepository = {
    list: async () => null,
    replace: async () => null,
    listMany: async (ids) => {
      asked.push([...ids])
      return new Map([...REFS].filter(([id]) => ids.includes(id)))
    },
  }
  const service = new LessonCurriculumRefsService({ repository, clock: () => new Date() })
  // O envelope de erro do servidor de verdade (403, 401 e 422 como no Members).
  const app = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger: silent })
      set.status = status
      return body
    })
    .use(
      schoolCurriculumRefsRoutes({
        service,
        internalToken: TOKEN,
        // U3: a BNCC do curso (EF05CO04 repete a da aula) e as competências da aula 1.
        ...(opts.courseMarks
          ? {
              courseMarks: {
                lessonCourseMarks: async (ids: readonly string[]) =>
                  new Map(
                    ids.includes(AULA_1)
                      ? [
                          [
                            AULA_1,
                            {
                              refs: [
                                { code: 'EF05CO04', text: 'Do curso.' },
                                { code: 'EF05MA08', text: 'Multiplicar.' },
                              ],
                              socioSkills: ['persistir-diante-do-erro' as const],
                            },
                          ],
                        ]
                      : [],
                  ),
              },
            }
          : {}),
      }),
    )
  const pedir = (headers: Record<string, string>, body: unknown) =>
    app.handle(
      new Request('http://local/members/school/curriculum-refs', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-internal-token': TOKEN, ...headers },
        body: JSON.stringify(body),
      }),
    )
  return { pedir, asked }
}

const ESCOLA_APP = {
  'x-auth-user-id': PESSOA,
  'x-auth-app': 'escola',
  'x-auth-institutions': `${ESCOLA}:escola:gestao`,
}

describe('A2: as referências da BNCC para a equipe da escola', () => {
  test('a sessão do Escola com vínculo de equipe lê as aulas pedidas, sem repetir', async () => {
    const { pedir, asked } = montar()
    const res = await pedir(ESCOLA_APP, { lessonIds: [AULA_1, AULA_2, AULA_1.toUpperCase()] })
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(await res.json()).toEqual({
      lessons: [
        { lessonId: AULA_1, refs: REFS.get(AULA_1), socioSkills: [] },
        { lessonId: AULA_2, refs: [], socioSkills: [] },
      ],
    })
    expect(asked).toEqual([[AULA_1, AULA_2]])
  })

  test('U3: a BNCC do curso entra depois da da aula, sem repetir, com as competências do curso', async () => {
    const { pedir } = montar({ courseMarks: true })
    const res = await pedir(ESCOLA_APP, { lessonIds: [AULA_1, AULA_2] })
    expect(await res.json()).toEqual({
      lessons: [
        {
          lessonId: AULA_1,
          refs: [
            ...(REFS.get(AULA_1) ?? []),
            { code: 'EF05MA08', text: 'Multiplicar.', position: 2 },
          ],
          socioSkills: ['persistir-diante-do-erro'],
        },
        { lessonId: AULA_2, refs: [], socioSkills: [] },
      ],
    })
  })

  test('outro app, sem vínculo de equipe, aluno, perfil e Kids não leem', async () => {
    const { pedir } = montar()
    const corpo = { lessonIds: [AULA_1] }
    for (const headers of [
      { ...ESCOLA_APP, 'x-auth-app': 'familia' },
      { 'x-auth-user-id': PESSOA, 'x-auth-app': 'escola' },
      { ...ESCOLA_APP, 'x-auth-institutions': `${ESCOLA}:escola:aluno` },
      { ...ESCOLA_APP, 'x-auth-account-id': PESSOA },
      { ...ESCOLA_APP, 'x-auth-kids-context': 'parent' },
    ])
      expect((await pedir(headers, corpo)).status).toBe(403)
    expect((await pedir({ 'x-auth-app': 'escola' }, corpo)).status).toBe(401)
  })

  test('revisão da A2: a sessão de suporte (a equipe entrando como a pessoa) não lê', async () => {
    const { pedir, asked } = montar()
    const corpo = { lessonIds: [AULA_1] }
    for (const headers of [
      { ...ESCOLA_APP, 'x-auth-impersonator-id': '44444444-4444-4444-8444-444444444444' },
      { ...ESCOLA_APP, 'x-auth-impersonation-mode': 'read' },
    ]) {
      const res = await pedir(headers, corpo)
      expect(res.status).toBe(403)
    }
    expect(asked).toEqual([])
  })

  test('a forma: só uuids, de 1 a 60 aulas, e o token interno', async () => {
    const { pedir } = montar()
    expect((await pedir(ESCOLA_APP, { lessonIds: [] })).status).not.toBe(200)
    expect((await pedir(ESCOLA_APP, { lessonIds: ['aula'] })).status).not.toBe(200)
    const muitas = Array.from(
      { length: SCHOOL_CURRICULUM_REFS_MAX_LESSONS + 1 },
      (_, i) => `11111111-1111-4111-8111-${String(i).padStart(12, '0')}`,
    )
    expect((await pedir(ESCOLA_APP, { lessonIds: muitas })).status).not.toBe(200)
    expect(
      (await pedir({ ...ESCOLA_APP, 'x-internal-token': 'outro' }, { lessonIds: [AULA_1] })).status,
    ).not.toBe(200)
  })
})
