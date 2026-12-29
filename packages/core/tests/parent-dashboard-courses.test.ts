import { expect, test } from 'bun:test'
import { ParentDashboardSchema } from '../src/family-identity/parent-dashboard'
import { parentDashboardFixture } from './fixtures/parent-dashboard'

const PROFILE = '4b6e1d2a-8c3f-4a5b-9e7d-1f2a3b4c5d6e'
const COURSE = '9c2d4e6f-1a3b-4c5d-8e7f-0a1b2c3d4e5f'
const base = () => ({ ...parentDashboardFixture(PROFILE) })

test('o resumo sem os cursos continua válido (o members de antes não manda)', () => {
  expect(ParentDashboardSchema.safeParse(base()).success).toBe(true)
})

test('os cursos em andamento passam com título, aula atual e total', () => {
  const view = ParentDashboardSchema.parse({
    ...base(),
    courses: [
      {
        courseId: COURSE,
        title: 'A Chave do Farol',
        currentLesson: 3,
        totalLessons: 5,
        completedLessons: 2,
      },
    ],
  })
  expect(view.courses?.[0]?.title).toBe('A Chave do Farol')
})

test('curso concluído, aula atual depois do total, campo a mais e mais de 20 são recusados', () => {
  const course = {
    courseId: COURSE,
    title: 'A Chave do Farol',
    currentLesson: 3,
    totalLessons: 5,
    completedLessons: 2,
  }
  const refused = [
    [{ ...course, completedLessons: 5 }],
    [{ ...course, currentLesson: 6 }],
    [{ ...course, slug: 'farol' }],
    Array.from({ length: 21 }, () => course),
  ]
  for (const courses of refused)
    expect(ParentDashboardSchema.safeParse({ ...base(), courses }).success).toBe(false)
})
