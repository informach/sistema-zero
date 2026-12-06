import { beforeEach, expect, mock, test } from 'bun:test'
import { type AdultJourneyView, projectAdultJourney } from '@sistemazero/core/journey'
import { renderToStaticMarkup } from 'react-dom/server'
import { creatorSceneFixture } from '../../../member-shell/qa/creator-journey-fixtures'

const fixture = creatorSceneFixture('adult', 'fresh')
const current = () =>
  projectAdultJourney({ schemaVersion: 1, stages: [], curriculum: fixture.curriculum }, 1, [])
let journey: AdultJourneyView | null = current()
mock.module('@/server/members', () => ({
  // This fixture exercises adult courses; the independent parental sources are available and empty.
  listParentCatalog: async () => ({ status: 200, body: { courses: [] } }),
  listParentCourses: async () => ({ status: 200, body: { viewMode: 'study', courses: [] } }),
  listCatalog: async () => ({ status: 200, body: { courses: fixture.catalog.slice(0, 8) } }),
  listMyCourses: async () => ({ status: 200, body: { viewMode: 'study', courses: [] } }),
  listSavedCoursesReadonly: async () => ({ status: 200, body: { courses: [] } }),
  listPublishedTracksReadonly: async () => [],
}))
mock.module('@/server/shell', () => ({
  shell: { members: { getGamificationReadonly: async () => ({ status: 200, body: { journey } }) } },
}))
// Quem está vendo: a régua da trava pergunta se a pessoa é da equipe.
let session: { role: string } | null = { role: 'customer' }
mock.module('@/server/session', () => ({ getSession: async () => session }))
mock.module('@/server/family-children', () => ({ readFamilyChildren: async () => [] }))
mock.module('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/cursos',
  useRouter: () => ({ replace() {}, push() {} }),
  notFound: () => {
    throw new Error('NOT_FOUND')
  },
  redirect: (href: string) => {
    throw new Error(`REDIRECT:${href}`)
  },
}))
const { default: StagePage } = await import('../../src/app/(app)/criar/jornada/etapa/[id]/page')
const { default: JourneyPage } = await import('../../src/app/(app)/criar/jornada/page')
const { default: CatalogPage } = await import('../../src/app/(app)/aprender/page')
beforeEach(() => {
  journey = current()
  session = { role: 'customer' }
})

test('a stage not reached yet is locked by its address; the team still opens it', async () => {
  const locked = renderToStaticMarkup(
    await StagePage({ params: Promise.resolve({ id: 'hacker' }) }),
  )
  expect(locked).toContain('Esta etapa ainda está bloqueada')
  // A trilha da etapa trancada não aparece (o próximo passo embaixo é o da etapa atual).
  expect(locked).not.toContain('aria-labelledby="cursos"')
  session = { role: 'admin' }
  const open = renderToStaticMarkup(await StagePage({ params: Promise.resolve({ id: 'hacker' }) }))
  expect(open).toContain('Cursos da trilha')
  expect(open).not.toContain('Esta etapa ainda está bloqueada')
  const map = renderToStaticMarkup(await JourneyPage({ searchParams: Promise.resolve({}) }))
  expect(map).toContain('/criar/jornada/etapa/hacker')
  expect(map).toContain('href="/criar/jornada/maestrias"')
})

test('the post uses both base courses and mission/power requirements, without the old Mural gate', async () => {
  const html = renderToStaticMarkup(await StagePage({ params: Promise.resolve({ id: 'noob' }) }))
  expect(html).toContain('Cursos da trilha')
  expect(html).toContain('Missão')
  expect(html).toContain('Poderes')
  expect(html).toContain('Nesta etapa você ganha')
  expect(html).toContain('Publicar no Mural é opcional')
  expect(html).not.toContain('Concluir e publicar o jogo no Mural')
  expect(html).toContain('sz-band')
})

test('historical stages retain the new remote unlock tiles, including both preserved Molda bands', async () => {
  journey = projectAdultJourney(
    {
      schemaVersion: 1,
      stages: [
        {
          id: 'legacy',
          title: 'Minha etapa',
          requirements: [{ courseId: fixture.catalog[0]!.courseId!, milestone: 'complete' }],
          capabilities: ['molda', 'molda-intermediate', 'molda-professional'],
        },
      ],
    },
    1,
    [],
  )
  const html = renderToStaticMarkup(await StagePage({ params: Promise.resolve({ id: 'legacy' }) }))
  expect(html).toContain('Ao concluir, libera')
  expect(html).toContain('Molda intermediário')
  expect(html).toContain('Molda profissional')
  expect(html).toContain('Onde você está na jornada')
})

test('Criar jogos → Jornada shows the curriculum map; Aprender keeps the tracks for everyone', async () => {
  const html = renderToStaticMarkup(await JourneyPage({ searchParams: Promise.resolve({}) }))
  expect(html).toContain('aria-label="Etapas da jornada"')
  expect(html).toContain('aria-current="page"')
  // A Lenda só leva às Maestrias quando alcançada (a trava das etapas, 26/10/2026).
  expect(html).not.toContain('href="/criar/jornada/maestrias"')
  expect(html).toContain('/criar/jornada/etapa/noob')
  // A Jornada não se repete no Aprender: lá ficam as trilhas e o catálogo.
  const catalog = renderToStaticMarkup(await CatalogPage())
  expect(catalog.includes('aria-label="Etapas da jornada"')).toBe(false)
  expect(catalog.includes('href="/aprender/trilhas/2d"')).toBe(true)
  journey = null
  const legacy = renderToStaticMarkup(await JourneyPage({ searchParams: Promise.resolve({}) }))
  expect(legacy).toContain('Sua Jornada ainda não abriu')
  expect(legacy.includes('aria-label="Seu próximo passo na jornada"')).toBe(false)
})

test('Lenda goes to masteries and a nonexistent curriculum post stays 404', async () => {
  await expect(StagePage({ params: Promise.resolve({ id: 'lenda' }) })).rejects.toThrow(
    'REDIRECT:/criar/jornada/maestrias',
  )
  await expect(StagePage({ params: Promise.resolve({ id: 'missing' }) })).rejects.toThrow(
    'NOT_FOUND',
  )
})
