import { beforeEach, expect, mock, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

mock.module('server-only', () => ({}))
// A página do pacote leva o botão de compra (useRouter): o dublê espalha o módulo de verdade.
const realNavigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...realNavigation,
  // O Aprender monta a tela real (os filtros e a busca leem o endereço).
  useRouter: () => ({ replace() {}, push() {}, refresh() {}, prefetch() {} }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/aprender',
  redirect(path: string) {
    throw new Error(`redirect:${path}`)
  },
}))
let parentStatus = 503,
  adultStatus = 200
let adultMalformed = false
let parentHasCourse = false
beforeEach(() => {
  parentStatus = 503
  adultStatus = 200
  adultMalformed = false
  parentHasCourse = false
})
mock.module('@/server/members', () => ({
  listMyCourses: async () => ({ status: 200, body: { viewMode: 'study', courses: [] } }),
  listParentCourses: async () => ({
    status: parentStatus,
    body: { viewMode: 'study', courses: [] },
  }),
  listCatalog: async () => ({ status: adultStatus, body: adultMalformed ? {} : { courses: [] } }),
  listParentCatalog: async () => ({
    status: parentStatus,
    body: {
      courses: parentHasCourse
        ? [
            {
              courseId: 'parent-course',
              courseSlug: 'para-pais',
              title: 'Curso disponível para pais',
            },
          ]
        : [],
    },
  }),
  listSavedCoursesReadonly: async () => ({ status: 200, body: { courses: [] } }),
  // Trilhas por faixa (U2): Aprender lê os filhos (as faixas e os guias); sem rosto, o padrão.
  listChildAvatarsReadonly: async () => null,
  // A venda avulsa do curso para pais (sem `salesOfferRef` nestes cenários).
  getSaleOfferReadonly: async () => null,
}))
mock.module('@/server/creative-tools', () => ({
  getCreativeToolsState: async () => {
    throw new Error('sem ferramenta neste cenário')
  },
}))
mock.module('@/server/family-course-credits-routes', () => ({
  readOwnCourseCredits: async () => null,
}))
mock.module('@/server/shell-context', () => ({
  shell: {
    hub: { getSpaceReadonly: async () => null },
    // Os adultos da família (o nome do outro adulto no Pacote); sem leitura, a frase genérica.
    payments: { listFamilySubscriptions: async () => ({ status: 503, body: null }) },
    // Trilhas por faixa (U2): as trilhas e as faixas de Aprender; sem leitura, só elas somem.
    members: { bandTracksReadonly: async () => null, ageBandsReadonly: async () => null },
  },
}))
// Sem sessão neste cenário: os guias das faixas dos filhos não aparecem.
mock.module('@/server/session', () => ({ getSession: async () => null }))
const aprender = (await import('../../src/app/(app)/aprender/page')).default
const pacote = (await import('../../src/app/(app)/pacote/page')).default

test('catálogo adulto vazio e fonte parental fora não anuncia catálogo vazio', async () => {
  parentStatus = 503
  const html = renderToStaticMarkup(await aprender())
  expect(html).toContain('Não deu para ler os cursos para responsáveis agora.')
  expect(html).not.toContain('Nenhum curso publicado ainda.')
})
test('vazio só é mostrado com as duas fontes disponíveis', async () => {
  parentStatus = 200
  expect(renderToStaticMarkup(await aprender())).toContain('Nenhum curso publicado ainda.')
})
test('pacote não anuncia bloqueio comercial enquanto acesso do curso é desconhecido', async () => {
  parentStatus = 503
  await expect(
    pacote({ searchParams: Promise.resolve({ curso: 'curso-parental' }) }),
  ).rejects.toThrow('consultar o acesso deste curso')
  parentStatus = 200
  adultStatus = 503
  await expect(
    pacote({ searchParams: Promise.resolve({ curso: 'curso-adulto' }) }),
  ).rejects.toThrow('consultar o acesso deste curso')
})

test('parental disponível continua visível quando o catálogo adulto falha', async () => {
  adultStatus = 503
  parentStatus = 200
  parentHasCourse = true
  const html = renderToStaticMarkup(await aprender())
  expect(html).toContain('Não deu para ler o catálogo de cursos agora.')
  expect(html).toContain('Curso disponível para pais')
  expect(html).not.toContain('Não deu para ler os cursos para responsáveis agora.')
  expect(html).not.toContain('Nenhum curso publicado ainda.')
})

test('pacote recusa contrato incompleto como indisponibilidade explícita', async () => {
  parentStatus = 200
  adultMalformed = true
  await expect(pacote({ searchParams: Promise.resolve({ curso: 'curso' }) })).rejects.toThrow(
    'consultar o acesso deste curso',
  )
})

mock.module('@/server/aprender-curso', () => ({
  readCurso: async () => ({ kind: 'nao-encontrado' }),
}))
const curso = (await import('../../src/app/(app)/cursos/[slug]/page')).default

test('um link público sem acesso orienta a pessoa sem pedir nova compra nem mostrar aulas', async () => {
  const { FAMILY_STANDALONE_COURSES } = await import(
    '@sistemazero/core/course/family-standalone-courses'
  )
  for (const { slug, title } of FAMILY_STANDALONE_COURSES) {
    const html = renderToStaticMarkup(await curso({ params: Promise.resolve({ slug }) }))
    expect(html).toContain(title)
    expect(html).toContain('e-mail da compra')
    expect(html).toContain('href="/conta/compras"')
    expect(html).toContain('href="/ajuda"')
    expect(html).not.toContain('/aulas/')
    expect(html).not.toContain('checkout')
  }
})

test('o nome de um curso desconhecido não é confirmado', async () => {
  await expect(curso({ params: Promise.resolve({ slug: 'curso-interno' }) })).rejects.toThrow('404')
})
