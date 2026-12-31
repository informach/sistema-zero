import { expect, test } from 'bun:test'
import type { Child } from '@sistemazero/core/course-tools'
import { skillInvitation } from './invite'

test('4. O convite acompanha a posição publicada e só some quando a aula recolhe a resposta', () => {
  const child: Child = {
    id: '1',
    games: [],
    answers: { exercitar: ['memoria'] },
    source: { exercitar: { at: '1', origin: 'tool' } },
  }
  const invite = (ids: string[]) => skillInvitation('curso-teste', ['a', 'b', 'c'], ids, child)
  expect(invite([])).toBeNull()
  expect(invite(['c'])).toEqual({ number: 3, href: '/cursos/curso-teste/aulas/c', answered: false })
  child.source.exercitar = { at: '2', origin: 'activity', lessonId: 'c' }
  expect(invite(['c'])?.answered).toBe(true)
})
