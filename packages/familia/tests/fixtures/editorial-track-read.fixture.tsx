import { expect, mock, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
  notFound() {
    throw new Error('not-found')
  },
}))
const id = '11111111-1111-4111-8111-111111111111'
const trackId = '22222222-2222-4222-8222-222222222222'
const course = {
  courseId: id,
  courseSlug: 'curso',
  title: 'Meu primeiro jogo',
  subtitle: null,
  coverImageUrl: null,
  hasAccess: true,
  salesPageUrl: null,
}
let allowed = true
let tracksAvailable = true
mock.module('@/server/members', () => ({
  listMyCourses: async () => ({
    status: 200,
    body: {
      viewMode: 'study',
      courses: [
        {
          ...course,
          progress: { completedLessons: 0, totalLessons: 4, percent: 0 },
          continueLessonId: 'first-lesson',
        },
      ],
    },
  }),
  listCatalog: async () => ({
    status: 200,
    body: { courses: [{ ...course, hasAccess: allowed }] },
  }),
  listPublishedTracksReadonly: async () =>
    tracksAvailable
      ? [
          {
            id: trackId,
            name: 'Trilha da família',
            objective: 'Crie e experimente',
            featured: true,
            courses: [
              {
                courseId: id,
                slug: 'stale-title',
                title: 'Stale source',
                subtitle: null,
                coverImageUrl: null,
              },
            ],
          },
        ]
      : null,
}))
const { EditorialTrackPage } = await import(
  '../../src/components/familia/learn/editorial-track-page'
)

test('FAM73: trilha conserva a primeira aula acessada, sem fingir conclusão ou duplicar o curso', async () => {
  allowed = true
  tracksAvailable = true
  const html = renderToStaticMarkup(await EditorialTrackPage({ trackId }))
  expect(html).toContain('Continuar')
  expect(html).not.toContain('Começar agora')
  expect(html).toContain('0 de 1')
  expect(html).toContain('/cursos/curso')
  expect(html).not.toContain('Stale source')
})
test('FAM73: histórico começado não abre curso fora do acesso atual', async () => {
  allowed = false
  tracksAvailable = true
  const html = renderToStaticMarkup(await EditorialTrackPage({ trackId }))
  expect(html).toContain('/pacote?curso=curso')
  expect(html).not.toContain('>Continuar<')
})
test('fonte de trilhas indisponível informa a falha sem declarar trilha inexistente', async () => {
  tracksAvailable = false
  const html = renderToStaticMarkup(await EditorialTrackPage({ trackId }))
  expect(html).toContain('Trilha indisponível agora')
})
