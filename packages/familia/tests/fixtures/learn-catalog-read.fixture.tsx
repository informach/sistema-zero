import { expect, mock, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

// Transporte controlado; renderiza a página SSR real sem contaminar os demais testes.
mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/aprender',
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`)
  },
  notFound: () => {
    throw new Error('not-found')
  },
}))
let mode: 'failed' | 'throws' | 'empty' | 'started' = 'failed'
const course = {
  courseId: '11111111-1111-4111-8111-111111111111',
  courseSlug: 'curso',
  title: 'Meu primeiro jogo',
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
mock.module('@/server/members', () => ({
  // This fixture exercises adult courses; the independent parental sources are available and empty.
  listParentCatalog: async () => ({ status: 200, body: { courses: [] } }),
  listParentCourses: async () => ({ status: 200, body: { viewMode: 'study', courses: [] } }),
  listMyCourses: async () => ({
    status: 200,
    body: {
      viewMode: 'study',
      courses:
        mode === 'started'
          ? [
              {
                ...course,
                access: { accessType: 'course', expiresAt: null },
                milestones: { completed: false, showcased: false },
                progress: { completedLessons: 0, totalLessons: 4, percent: 0 },
                continueLessonId: 'first-lesson',
              },
            ]
          : [],
    },
  }),
  listPublishedCatalogMetadataReadonly: async () => {
    if (mode === 'throws') throw new Error('transport unavailable')
    return mode === 'failed' ? null : mode === 'started' ? [course] : []
  },
  listSavedCoursesReadonly: async () => ({ status: 200, body: { courses: [] } }),
  // Trilhas por faixa (U2): Aprender lê os filhos (as faixas e os guias); sem rosto, o padrão.
  listChildAvatarsReadonly: async () => null,
}))
const { default: CatalogPage } = await import('../../src/app/(app)/aprender/page')

for (const failure of ['failed', 'throws'] as const)
  test(`catálogo ${failure}: informa falha sem declarar ausência de cursos`, async () => {
    mode = failure
    const html = renderToStaticMarkup(await CatalogPage())
    expect(html).toContain('Catálogo indisponível agora.')
    expect(html).toContain('Tentar novamente')
    expect(html).not.toContain('Nenhum curso publicado ainda.')
  })

test('catálogo vazio confirmado mantém o estado vazio', async () => {
  mode = 'empty'
  const html = renderToStaticMarkup(await CatalogPage())
  expect(html).toContain('Nenhum curso publicado ainda.')
  expect(html).not.toContain('Catálogo indisponível agora.')
})

test('retomada conserva a primeira aula acessada ao casar Meus cursos com catálogo', async () => {
  mode = 'started'
  const html = renderToStaticMarkup(await CatalogPage())
  expect(html).toContain('Continue assistindo')
  expect(html).toContain('Meu primeiro jogo')
})
