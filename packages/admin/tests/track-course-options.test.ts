import { expect, test } from 'bun:test'
import { loadTrackCourseOptions } from '../src/lib/track-course-options'

test('o seletor percorre mais de vinte páginas e avança pela página da fonte, incluindo cursos parentais', async () => {
  const items = Array.from({ length: 2011 }, (_, i) => ({
    id: `course-${i}`,
    title: `Curso ${i}`,
    audience: 'adult' as const,
    modality: i < 2000 ? ('live' as const) : ('recorded' as const),
    status: 'published',
  }))
  const parent = {
    id: 'parent-course',
    title: 'Apoios aos pais',
    audience: 'kids' as const,
    learner: 'parents' as const,
    status: 'published',
  }
  const offsets: number[] = []
  const result = await loadTrackCourseOptions(
    'adult',
    async ({ audience, learner, limit, offset }) => {
      if (audience === 'kids') {
        expect(learner).toBe('parents')
        return { items: [parent], total: 1 }
      }
      offsets.push(offset)
      return { items: items.slice(offset, offset + limit), total: items.length }
    },
  )
  expect(offsets.at(-1)).toBe(2000)
  expect(result).toHaveLength(12)
  expect(result.some((item) => item.courseId === 'course-2010')).toBe(true)
  expect(result.some((item) => item.courseId === parent.id)).toBe(true)
})

test('uma página vazia antes do total recusa a lista incompleta', async () => {
  await expect(
    loadTrackCourseOptions('adult', async () => ({ items: [], total: 3 })),
  ).rejects.toThrow('incompleta')
})

test('a seleção infantil mantém cursos parentais fora', async () => {
  const result = await loadTrackCourseOptions('kids', async () => ({
    items: [
      { id: 'child', title: 'Criação infantil', audience: 'kids', status: 'published' },
      {
        id: 'parent',
        title: 'Orientação parental',
        audience: 'kids',
        learner: 'parents',
        status: 'published',
      },
    ],
    total: 2,
  }))
  expect(result.map((course) => course.courseId)).toEqual(['child'])
})
