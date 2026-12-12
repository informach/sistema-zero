import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { PublishedCourseMetadata } from '@sistemazero/core/course/published-catalog'
import { studyCatalogCourses } from '../src/lib/learn-shelves'
import type { MyCourseView } from '../src/lib/types'

function metadata(id: string = randomUUID()): PublishedCourseMetadata {
  return {
    courseId: id,
    courseSlug: 'curso',
    title: 'Curso publicado',
    subtitle: null,
    coverImageUrl: null,
    audience: 'adult',
    level: 'iniciante',
    track: '2d',
    salesPageUrl: null,
    salesOfferRef: null,
    description: null,
    createdAt: '2026-12-01T00:00:00.000Z',
  }
}
function study(id: string = randomUUID()): MyCourseView {
  return {
    courseId: id,
    courseSlug: 'curso',
    title: 'Meu curso preservado',
    subtitle: null,
    coverImageUrl: null,
    level: 'iniciante',
    track: '2d',
    accessReason: 'family-license',
    access: { accessType: 'course', expiresAt: null },
    milestones: { completed: true, showcased: false },
    progress: { completedLessons: 4, totalLessons: 4, percent: 100 },
    continueLessonId: null,
  }
}

test('flags comerciais ou marcos da conta não dão acesso ao histórico selecionado', () => {
  const description = {
    ...metadata(),
    hasAccess: true,
    accessReason: 'staff' as const,
    milestones: { completed: true, showcased: true },
  }
  const [card] = studyCatalogCourses([description], [])
  expect(card?.hasAccess).toBe(false)
  expect(card?.accessReason).toBeUndefined()
  expect(card?.milestones).toEqual({ completed: false, showcased: false })
  expect(card?.progress).toBeNull()
})

test('a coleção nativa fornece a licença e os marcos físicos do mesmo curso', () => {
  const own = study()
  const [card] = studyCatalogCourses([metadata(own.courseId)], [own])
  expect(card?.hasAccess).toBe(true)
  expect(card?.accessReason).toBe('family-license')
  expect(card?.milestones).toEqual(own.milestones)
  expect(card?.progress).toEqual(own.progress)
})

test('slug reutilizado não transfere o progresso, e o curso próprio fora da vitrine permanece', () => {
  const own = study()
  const published = metadata()
  const cards = studyCatalogCourses([published], [own])
  const description = cards.find((card) => card.courseId === published.courseId)
  const retained = cards.find((card) => card.courseId === own.courseId)
  expect(description?.hasAccess).toBe(false)
  expect(description?.progress).toBeNull()
  expect(retained?.hasAccess).toBe(true)
  expect(retained?.progress).toEqual(own.progress)
  expect(retained?.title).toBe(own.title)
  expect(Object.hasOwn(retained!, 'createdAt')).toBe(false)
  expect(Object.hasOwn(retained!, 'salesPageUrl')).toBe(false)
})
