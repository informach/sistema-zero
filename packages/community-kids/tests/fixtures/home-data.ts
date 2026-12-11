import type { HomeCourse, HomeSources } from '../../src/lib/home-model'

export const homeCourse = (completed = 0, last: string | null = null): HomeCourse => ({
  courseSlug: 'meu-jogo',
  title: 'Meu jogo',
  subtitle: 'Crie uma regra e teste.',
  coverImageUrl: null,
  continueLessonId: last,
  progress: { completedLessons: completed, totalLessons: 3 },
})
export const emptyHome = (): HomeSources => ({
  courses: [],
  attempts: [],
  creations: [{ items: [], complete: true }],
  tracks: null,
  availableTools: [
    { kind: 'tool', title: 'Pinta', href: '/pinta', description: 'Desenhar', coverImageUrl: null },
  ],
})
export const homeCreation = {
  kind: 'creation' as const,
  title: 'Meu desenho',
  href: '/pinta?desenho=existente',
  description: 'Guardado em Pinta.',
  coverImageUrl: null,
  updatedAt: '2026-12-10T12:00:00Z',
  tool: 'pinta' as const,
}
