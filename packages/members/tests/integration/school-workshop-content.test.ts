import { describe, expect, test } from 'bun:test'
import { type LiveQualificationMatrix, liveQualificationMatrix } from '@sistemazero/core/live'
import { SchoolWorkshopContentService } from '../../src/application/school-content/school-workshop-content.service'
import type { LiveCourseRecord } from '../../src/domain/ports/live-course.port'
import { buildApp } from '../helpers'

// Oficinas da escola, E-3: os cursos que a escola pode escolher, só para o consumidor `institutions`.
const TOKEN = 'internal-token-18-chars!!'
const uuid = (n: number) =>
  `${String(n).padStart(8, '0')}-0000-4000-8000-${String(n).padStart(12, '0')}`

function curso(n: number, over: Partial<LiveCourseRecord> = {}): LiveCourseRecord {
  return {
    id: uuid(n),
    slug: `curso-${n}`,
    title: `Curso ${n}`,
    audience: 'kids',
    description: 'Descrição',
    coverImageUrl: null,
    lessons: [
      { id: uuid(100 + n), title: 'Aula 1' },
      { id: uuid(200 + n), title: 'Aula 2' },
    ],
    status: 'published',
    modality: 'live',
    cohortSource: 'live',
    ...over,
  }
}

function montar() {
  const cursos = [
    curso(1, { title: 'Pinta ao vivo' }),
    curso(2, { title: 'Estúdio ao vivo' }),
    curso(3, { status: 'draft' }),
    curso(4, { audience: 'adult' }),
    curso(5, { lessons: [] }),
    curso(6, { modality: 'recorded' as LiveCourseRecord['modality'] }),
  ]
  const matrizes = new Map<string, LiveQualificationMatrix>([
    // O curso 1 usa o Pinta sem a conferência no tablet: sem presencial.
    [uuid(1), liveQualificationMatrix(['pinta'], [])],
    [uuid(2), liveQualificationMatrix(['studio'], ['tablet_estudio'])],
  ])
  const service = new SchoolWorkshopContentService({
    courses: {
      async listLiveCourses(filter) {
        return cursos.filter(
          (c) => c.modality === 'live' && (!filter.audience || c.audience === filter.audience),
        )
      },
      async findCourse(courseId) {
        return cursos.find((c) => c.id === courseId) ?? null
      },
    },
    qualification: {
      async forCourse(courseId) {
        return matrizes.get(courseId) ?? liveQualificationMatrix([], [])
      },
    },
  })
  return buildApp({ internalToken: TOKEN, schoolWorkshopContent: service }).app
}

async function get(app: ReturnType<typeof montar>, path: string, consumer = 'institutions') {
  const res = await app.handle(
    new Request(`http://local${path}`, {
      headers: { 'x-internal-token': TOKEN, 'x-consumer-id': consumer },
    }),
  )
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}

describe('E-3: os cursos das oficinas da escola no Members', () => {
  test('só os cursos ao vivo das crianças, publicados, com aulas; o presencial pela qualificação', async () => {
    const app = montar()
    const lista = await get(app, '/members/internal/school-content/workshop-courses')
    expect(lista.status).toBe(200)
    const cursos = lista.body.courses as {
      courseId: string
      formats: string[]
      onsiteIssue: string | null
    }[]
    expect(cursos.map((c) => c.courseId)).toEqual([uuid(2), uuid(1)])
    expect(cursos[0]).toMatchObject({ formats: ['onsite', 'guided_group', 'classroom'] })
    expect(cursos[1]?.formats).toEqual(['guided_group', 'classroom'])
    expect(cursos[1]?.onsiteIssue).toContain('Pinta')
    const um = await get(app, `/members/internal/school-content/workshop-courses/${uuid(2)}`)
    expect((um.body.course as { lessons: unknown[] }).lessons).toHaveLength(2)
    const rascunho = await get(app, `/members/internal/school-content/workshop-courses/${uuid(3)}`)
    expect(rascunho.body).toEqual({ course: null })
  })

  test('outro consumidor não lê', async () => {
    const app = montar()
    expect(
      (await get(app, '/members/internal/school-content/workshop-courses', 'community')).status,
    ).toBe(403)
  })
})
