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
mock.module('@/server/session', () => ({ getSession: async () => null }))
let plano = 'none'
let feitas = 0
mock.module('@/server/shell-context', () => ({
  shell: {
    members: {},
    familyPlans: {
      readFamilyPlan: async () => {
        if (plano === 'falhou') throw new Error('indisponível')
        return { state: plano }
      },
    },
  },
}))
let aoLerFamilia: (() => void) | undefined
let esperaDoCatalogo: Promise<void> | undefined
mock.module('@/server/family-children', () => ({
  readFrameChildren: async () => {
    aoLerFamilia?.()
    return { temCrianca: false, criancas: [] }
  },
}))
const course = {
  courseId: '11111111-1111-4111-8111-111111111111',
  courseSlug: 'curso',
  title: 'Meu primeiro jogo',
  subtitle: null,
  coverImageUrl: null,
  hasAccess: true,
  salesPageUrl: null,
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
                accessReason: 'direct-purchase',
                access: { expiresAt: '2027-05-05T19:00:00Z' },
                progress: { completedLessons: feitas, totalLessons: 4, percent: feitas * 25 },
                continueLessonId: 'first-lesson',
              },
            ]
          : [],
    },
  }),
  listCatalog: async () => {
    await esperaDoCatalogo
    if (mode === 'throws') throw new Error('transport unavailable')
    return mode === 'failed'
      ? { status: 503, body: null }
      : { status: 200, body: { courses: mode === 'started' ? [course] : [] } }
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
    expect(html).toContain('Não deu para ler o catálogo de cursos agora.')
    expect(html).toContain('Tentar de novo')
    expect(html).not.toContain('Nenhum curso publicado ainda.')
  })

test('catálogo vazio confirmado mantém o estado vazio', async () => {
  mode = 'empty'
  const html = renderToStaticMarkup(await CatalogPage())
  expect(html).toContain('Nenhum curso publicado ainda.')
  expect(html).not.toContain('Não deu para ler o catálogo de cursos agora.')
})

test('retomada conserva a primeira aula acessada ao casar Meus cursos com catálogo', async () => {
  mode = 'started'
  // A leitura da família não deve ficar na fila atrás do catálogo.
  esperaDoCatalogo = new Promise<void>((resolve) => {
    aoLerFamilia = resolve
  })
  const html = renderToStaticMarkup(await CatalogPage())
  expect(html).toContain('Continue de onde parou')
  expect(html).toContain('/cursos/curso/aulas/first-lesson')
  expect(html).toContain('Meu primeiro jogo')
  expect(html).toContain('05/05/2027, 16:00')
  expect(html).not.toContain('Conhecer a assinatura')
})
test('convite após a primeira aula depende da confirmação de ausência de plano', async () => {
  mode = 'started'
  feitas = 1
  for (const state of ['active', 'falhou', 'none']) {
    plano = state
    const html = renderToStaticMarkup(await CatalogPage())
    expect(html.includes('Conhecer a assinatura')).toBe(state === 'none')
    expect(html).toContain('05/05/2027, 16:00')
  }
})
