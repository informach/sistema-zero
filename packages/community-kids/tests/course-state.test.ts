import { describe, expect, test } from 'bun:test'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { courseState, pickContinueCourse } from '../src/lib/course-state'

/** O "Continuar" do Início (lote FC1): a ordem da trilha principal; sem ela, o de sempre. */

const course = (
  courseSlug: string,
  completedLessons: number,
  totalLessons = 4,
  continueLessonId: string | null = null,
) => ({ courseSlug, continueLessonId, progress: { completedLessons, totalLessons } })

function tracks(items: { slug: string; done: boolean; kind?: 'course' | 'activity' }[]) {
  return {
    official: [
      {
        id: 't',
        areaSlug: 'criacao-de-jogos',
        items: items.map((item) => ({ ...item, kind: item.kind ?? 'course' })),
      },
    ],
  } as unknown as LearnerTracksView
}

describe('courseState', () => {
  test('em andamento, a começar, revisão e sem aulas', () => {
    expect(courseState(course('a', 1))).toBe('continue')
    expect(courseState(course('a', 0, 4, 'aula'))).toBe('continue')
    expect(courseState(course('a', 0))).toBe('start')
    expect(courseState(course('a', 4))).toBe('review')
    expect(courseState(course('a', 0, 0))).toBe('content-unavailable')
  })
})

describe('pickContinueCourse', () => {
  test('o que já começou vem primeiro; depois o próximo da trilha principal a começar', () => {
    const view = tracks([
      { slug: 'primeiro', done: true },
      { slug: 'atividade', done: false, kind: 'activity' },
      { slug: 'sem-acesso', done: false },
      { slug: 'terceiro', done: false },
      { slug: 'segundo', done: false },
    ])
    // Um curso em andamento fora da trilha ganha do curso da trilha ainda não começado.
    const courses = [course('andamento', 2), course('segundo', 0), course('terceiro', 0)]
    expect(pickContinueCourse(courses, view)?.courseSlug).toBe('andamento')
    // Em andamento na trilha ganha do em andamento fora dela.
    const both = [course('andamento', 2), course('segundo', 1), course('terceiro', 0)]
    expect(pickContinueCourse(both, view)?.courseSlug).toBe('segundo')
    // Nada em andamento: o primeiro da trilha a começar, na ordem da trilha.
    const fresh = [course('novo', 0), course('segundo', 0), course('terceiro', 0)]
    expect(pickContinueCourse(fresh, view)?.courseSlug).toBe('terceiro')
  })

  test('sem trilha ou sem curso dela, o continuar de sempre', () => {
    const courses = [course('feito', 4), course('novo', 0), course('andamento', 1)]
    expect(pickContinueCourse(courses, null)?.courseSlug).toBe('andamento')
    expect(pickContinueCourse(courses, tracks([{ slug: 'outro', done: false }]))?.courseSlug).toBe(
      'andamento',
    )
    expect(pickContinueCourse([course('feito', 4), course('novo', 0)], null)?.courseSlug).toBe(
      'novo',
    )
  })

  test('curso concluído ou vazio não é alvo, nem pela trilha', () => {
    const courses = [course('feito', 4), course('vazio', 0, 0)]
    expect(
      pickContinueCourse(
        courses,
        tracks([
          { slug: 'feito', done: false },
          { slug: 'vazio', done: false },
        ]),
      ),
    ).toBeNull()
  })
})
