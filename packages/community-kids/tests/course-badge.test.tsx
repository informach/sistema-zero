import { describe, expect, test } from 'bun:test'
import { coursePublicationLesson } from '../src/lib/course-badge'

/**
 * A publicação pendente (lote FC1, 07/12/2026): sem a posição na Jornada, a régua vale igual para
 * todos os cursos. Só o curso com o projeto do Mural pede a publicação, e só depois de concluído.
 */

const PRONTO = { completed: true, showcased: true }
const SO_CONCLUIDO = { completed: true, showcased: false }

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
