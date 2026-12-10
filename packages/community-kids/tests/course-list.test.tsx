import { afterEach, expect, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { CourseList } from '../src/components/kids/course-list'
import { LearningView } from '../src/components/kids/learning-view'
import type { CourseDetailView } from '../src/lib/types'

const course: CourseDetailView = {
  slug: 'meu-jogo',
  title: 'Meu jogo',
  subtitle: null,
  description: null,
  coverImageUrl: null,
  access: { accessType: 'course', expiresAt: null },
  progress: { completedLessons: 1, totalLessons: 3, percent: 33, lastCompletedAt: null },
  continueLessonId: 'aula-2',
  myRating: null,
  salesPageUrl: null,
  modules: [
    {
      id: 'parte-1',
      title: 'Minha primeira versão',
      summary: null,
      sortOrder: 0,
      chest: null,
      lessons: [
        {
          id: 'aula-1',
          slug: 'aula-1',
          title: 'Minha ideia',
          completed: true,
          locked: false,
          sortOrder: 0,
          estimatedMinutes: 5,
        },
        {
          id: 'aula-2',
          slug: 'aula-2',
          title: 'Meu teste',
          completed: false,
          locked: false,
          sortOrder: 1,
          estimatedMinutes: 7,
        },
        {
          id: 'aula-3',
          slug: 'aula-3',
          title: 'Minha revisão',
          completed: false,
          locked: true,
          sortOrder: 2,
          estimatedMinutes: null,
        },
      ],
    },
  ],
}
afterEach(cleanup)
test('a lista conserva revisão, próxima aula e trava reais do mapa', () => {
  const view = render(<CourseList course={course} />)
  expect(view.getByRole('link', { name: 'Rever: Minha ideia' }).getAttribute('href')).toBe(
    '/cursos/meu-jogo/aulas/aula-1',
  )
  expect(view.getByRole('link', { name: 'Abrir: Meu teste' })).toBeTruthy()
  expect(view.queryByRole('link', { name: /Minha revisão/ })).toBeNull()
  expect(view.getByText('Abre quando a aula anterior for concluída')).toBeTruthy()
})
test('visualização inicial Lista monta só a alternativa escolhida', () => {
  const view = render(
    <LearningView
      viewerId="perfil"
      readOnly
      initialView="list"
      path={<div>Mapa de aulas</div>}
      list={<CourseList course={course} />}
    />,
  )
  expect(view.queryByText('Mapa de aulas')).toBeNull()
  expect(view.getByRole('button', { name: 'Lista' }).getAttribute('aria-pressed')).toBe('true')
  expect(view.getByText('Minha ideia')).toBeTruthy()
})
