import { expect, mock, test } from 'bun:test'
import type { NativeCourseCollectionView, SessionUser } from '@sistemazero/member-shell/lib/types'
import { renderToStaticMarkup } from 'react-dom/server'

// Dublês de transporte nesta prova SSR; a autoridade real é qualificada separadamente no backend.
mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
  notFound: () => {
    throw new Error('not-found')
  },
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`)
  },
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
  usePathname: () => '/cursos',
  useSearchParams: () => new URLSearchParams(),
}))
const privateReads: string[] = []
const noPrivate = async () => {
  privateReads.push('leitura pessoal')
  throw new Error('Prévia não consulta fatos pessoais.')
}
let collection: NativeCourseCollectionView | null = {
  viewMode: 'content_preview',
  courses: [
    {
      courseId: '11111111-1111-4111-8111-111111111111',
      courseSlug: 'curso-publicado',
      title: 'Conteúdo publicado',
      subtitle: null,
      description: null,
      coverImageUrl: null,
      audience: 'kids',
      level: 'noob',
      track: '2d',
      careerSlot: null,
      journeyRole: 'core',
      salesPageUrl: null,
      createdAt: '2026-12-02T12:00:00.000Z',
    },
  ],
}
let collectionReads = 0
const list = async () => {
  collectionReads++
  return { status: 200, body: collection }
}
const members = new Proxy(
  { listMyCourses: list, listParentCourses: list },
  {
    get(target, key) {
      return key === 'listMyCourses'
        ? target.listMyCourses
        : key === 'listParentCourses'
          ? target.listParentCourses
          : noPrivate
    },
  },
)
mock.module('@/server/shell', () => ({
  shell: {
    members,
    auth: new Proxy({}, { get: () => noPrivate }),
    hub: new Proxy({}, { get: () => noPrivate }),
    gateway: new Proxy({}, { get: () => noPrivate }),
    institutionEnrollments: new Proxy({}, { get: () => noPrivate }),
  },
}))
const user: SessionUser = {
  id: '22222222-2222-4222-8222-222222222222',
  email: '',
  firstName: 'Equipe',
  lastName: '',
  role: 'admin',
  status: 'active',
  kids: {
    kind: 'parent',
    sessionId: '33333333-3333-4333-8333-333333333333',
    authenticatedAt: Date.now(),
  },
}
mock.module('@/server/session', () => ({ getSession: async () => user }))
mock.module('@/lib/env', () => ({
  getEnv: () => ({ FUNNEL_URL: null, LESSON_DRAFTS_ENABLED: true }),
}))
mock.module('@/server/parent-course-offers', () => ({ loadParentSaleOffers: noPrivate }))
const pages = [
  { name: 'in\u00edcio', run: async () => (await import('../../src/app/(app)/page')).default() },
  {
    name: 'cat\u00e1logo',
    run: async () => (await import('../../src/app/(app)/cursos/page')).default(),
  },
  {
    name: 'trilha',
    run: async () =>
      (await import('../../src/app/(app)/cursos/trilha/[level]/page')).default({
        params: Promise.resolve({ level: 'noob' }),
      }),
  },
  {
    name: 'maestria',
    run: async () =>
      (await import('../../src/app/(app)/maestrias/[areaId]/page')).default({
        params: Promise.resolve({ areaId: 'area' }),
      }),
  },
  {
    name: 'cursos dos pais',
    run: async () => (await import('../../src/app/pais/cursos/page')).default(),
  },
]
for (const page of pages)
  test(`${page.name}: coleção de prévia não lê nem representa fatos de aluno`, async () => {
    privateReads.length = 0
    collectionReads = 0
    const html = renderToStaticMarkup(await page.run())
    expect(html).toContain('Prévia de cursos da equipe')
    expect(html).toContain('Conteúdo publicado')
    expect(html).toContain('/curso-publicado')
    expect(html).not.toContain('role="progressbar"')
    expect(privateReads).toEqual([])
    expect(collectionReads).toBe(1)
  })
test('coleção sem modo não é convertida em estudo vazio', async () => {
  collection = null
  privateReads.length = 0
  const first = pages[0]
  if (!first) throw new Error('A prova exige uma página.')
  const error = await first.run().then(
    () => null,
    (error: unknown) => error,
  )
  expect(error).toBeInstanceOf(Error)
  expect(privateReads).toEqual([])
})

test('falha da lista parental mostra indisponibilidade sem inferir falta de curso', async () => {
  collection = null
  privateReads.length = 0
  const page = pages.find((page) => page.name === 'cursos dos pais')
  if (!page) throw new Error('A prova exige a página parental.')
  const html = renderToStaticMarkup(await page.run())
  expect(html).toContain('Não foi possível consultar seus cursos agora')
  expect(html).not.toContain('Nenhum curso')
  expect(privateReads).toEqual([])
})
