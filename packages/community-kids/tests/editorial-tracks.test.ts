import { describe, expect, test } from 'bun:test'
import type { PublishedTrack } from '@sistemazero/core/editorial'
import { kidsTrackHref, kidsTrackShelves } from '../src/lib/editorial-tracks'
import type { CatalogCourseView } from '../src/lib/types'

// As trilhas editoriais no Kids (proposta Família, Etapa 3): a mesma régua do Aprender do Família.
const course = (courseId: string, title: string) =>
  ({ courseId, courseSlug: courseId, title }) as unknown as CatalogCourseView
const track = (id: string, courseIds: string[], featured = false) =>
  ({
    id,
    name: `Trilha ${id}`,
    objective: 'Fazer um jogo do começo ao fim.',
    featured,
    courses: courseIds.map((courseId, order) => ({ courseId, order })),
  }) as unknown as PublishedTrack

describe('trilhas no Kids', () => {
  test('casa pelo id do curso, na ordem da trilha; destacadas primeiro; vazias somem', () => {
    const shelves = kidsTrackShelves(
      [
        track('a', ['c2', 'c1']),
        track('b', ['c3']),
        track('c', ['fora'], true),
        track('d', ['c1'], true),
      ],
      [course('c1', 'Um'), course('c2', 'Dois'), course('c3', 'Três')],
    )
    expect(shelves.map((shelf) => shelf.id)).toEqual(['d', 'a', 'b'])
    expect(shelves[1]?.courses.map((item) => item.title)).toEqual(['Dois', 'Um'])
    expect(kidsTrackHref('a b')).toBe('/cursos/trilhas/a%20b')
  })
})
