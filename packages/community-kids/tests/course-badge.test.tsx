import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { CourseCard } from '../src/components/kids/course-card'
import { coursePublicationLesson } from '../src/lib/course-badge'
import type { MyCourseView } from '../src/lib/types'

/**
 * A publicação pendente (lote FC1, 07/12/2026): sem a posição na Jornada, a régua vale igual para
 * todos os cursos. Só o curso com o projeto do Mural pede a publicação, e só depois de concluído.
 */

const PRONTO = { completed: true, showcased: true }
const SO_CONCLUIDO = { completed: true, showcased: false }

function myCourse(over: Partial<MyCourseView>): MyCourseView {
  return {
    courseSlug: 'curso',
    title: 'Curso',
    subtitle: null,
    coverImageUrl: null,
    access: { status: 'active', expiresAt: null },
    progress: { completedLessons: 8, totalLessons: 8, percent: 100 },
    continueLessonId: null,
    ...over,
  } as MyCourseView
}

describe('coursePublicationLesson (a régua, pura)', () => {
  test('curso com projeto do Mural: pede só depois de concluir e até publicar', () => {
    expect(coursePublicationLesson({ showcaseLessonId: 'aula' })).toBeNull()
    expect(coursePublicationLesson({ showcaseLessonId: 'aula', milestones: SO_CONCLUIDO })).toBe(
      'aula',
    )
    expect(coursePublicationLesson({ showcaseLessonId: 'aula', milestones: PRONTO })).toBeNull()
  })

  test('curso sem projeto do Mural nunca pede a publicação', () => {
    expect(coursePublicationLesson({ showcaseLessonId: null, milestones: SO_CONCLUIDO })).toBeNull()
    expect(coursePublicationLesson({ milestones: SO_CONCLUIDO })).toBeNull()
  })

  test('publicou sem concluir (estado torto do ledger) não pede nada', () => {
    expect(
      coursePublicationLesson({
        showcaseLessonId: 'aula',
        milestones: { completed: false, showcased: true },
      }),
    ).toBeNull()
  })
})

describe('card da home', () => {
  test('sem selo nem estado de publicação: a lista não sabe se há projeto do Mural', () => {
    const { container } = render(<CourseCard course={myCourse({ milestones: SO_CONCLUIDO })} />)
    expect(container.textContent).not.toContain('Publique no Mural')
    expect(container.textContent).not.toContain('Preparar publicação')
    expect(container.textContent).toContain('Revisar curso')
    expect(container.textContent).toContain('Curso')
    expect(container.querySelector('a')?.getAttribute('href')).toBe('/cursos/curso?de=inicio')
  })
})
