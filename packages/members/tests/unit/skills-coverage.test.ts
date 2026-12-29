import { describe, expect, test } from 'bun:test'
import { buildSkillsCoverage } from '../../src/domain/learning/skills-coverage'
import { buildApp } from '../helpers'

// Mapa de habilidades no Admin (Famílias e Escolas, lote 6): quanto de cada curso já está marcado.

const C1 = 'cccccccc-0000-4000-8000-000000000001'
const C2 = 'cccccccc-0000-4000-8000-000000000002'

describe('buildSkillsCoverage', () => {
  test('conta partes, objetivos e questões marcados por curso e as marcas de cada habilidade', () => {
    const [chave, nave] = buildSkillsCoverage({
      courses: [
        { courseId: C2, title: 'Nave Contra Asteroides', slug: 'nave', status: 'published' },
        { courseId: C1, title: 'A Chave do Farol', slug: 'chave', status: 'draft' },
      ],
      lessons: [
        {
          courseId: C1,
          lessonId: 'l1',
          sections: [
            { id: 's1', skills: ['planejar', 'dividir'] },
            {
              id: 's2',
              completion: {
                version: 1,
                blockIds: [],
                projectChecks: [{ id: 'a', skills: ['testar'] }, { id: 'b' }],
              },
            },
          ] as never,
        },
        { courseId: C1, lessonId: 'l2', sections: null },
        { courseId: C2, lessonId: 'l3', sections: [{ id: 's3' }] as never },
      ],
      quizzes: [
        {
          lessonId: 'l1',
          content: { kind: 'quiz', questions: [{ id: 'q1', skills: ['passos'] }, { id: 'q2' }] },
        },
        { lessonId: 'outra', content: { questions: [{ id: 'x', skills: ['criar'] }] } },
      ],
    })
    // Em ordem de título.
    expect(chave).toMatchObject({
      courseId: C1,
      title: 'A Chave do Farol',
      publishedLessons: 2,
      sections: 2,
      markedSections: 1,
      objectives: 2,
      markedObjectives: 1,
      questions: 2,
      markedQuestions: 1,
      bySkill: { planejar: 1, dividir: 1, passos: 1, testar: 1, persistir: 0, criar: 0 },
    })
    expect(nave).toMatchObject({
      courseId: C2,
      publishedLessons: 1,
      sections: 1,
      markedSections: 0,
      questions: 0,
    })
  })
})

describe('GET /members/admin/skills/coverage', () => {
  const ADMIN = {
    'x-auth-user-id': '11111111-1111-1111-1111-111111111111',
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
  }

  test('devolve a cobertura do público pedido', async () => {
    const asked: string[] = []
    const ctx = buildApp({
      skillsCoverage: {
        async coverage(audience) {
          asked.push(audience)
          return []
        },
      },
    })
    const res = await ctx.app.handle(
      new Request('http://local/members/admin/skills/coverage?audience=adult', { headers: ADMIN }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ courses: [] })
    expect(asked).toEqual(['adult'])
  })

  test('sem a leitura montada, 424; público desconhecido, recusa', async () => {
    const ctx = buildApp()
    const sem = await ctx.app.handle(
      new Request('http://local/members/admin/skills/coverage', { headers: ADMIN }),
    )
    expect(sem.status).toBe(424)
    const ruim = await buildApp({
      skillsCoverage: { coverage: async () => [] },
    }).app.handle(
      new Request('http://local/members/admin/skills/coverage?audience=todos', { headers: ADMIN }),
    )
    expect(ruim.status).toBeGreaterThanOrEqual(400)
    expect(ruim.status).toBeLessThan(500)
  })
})
