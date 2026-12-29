import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { CourseBandMarkingsView } from '@sistemazero/core/band-authoring'
import { ageBandSettingsViews } from '@sistemazero/core/band-authoring'

if (typeof document === 'undefined') GlobalRegistrator.register()
if (window.location.href === 'about:blank') {
  ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost/admin/membros/cursos/c',
  )
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  value: true,
  writable: true,
  configurable: true,
})
const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')
const { CourseBandPanel, bnccOrigin, markingsDraft } = await import(
  '../src/app/admin/membros/cursos/[courseId]/course-band-panel'
)
const { courseTabOf } = await import('../src/lib/course-tabs')

/** Editor do curso › Faixa e marcações (trilhas por faixa, U4: prancha Adm-Item). */
const COURSE = '11111111-1111-4111-8111-111111111111'
const SUPPORT = '22222222-2222-4222-8222-222222222222'
const originalFetch = globalThis.fetch

const view: CourseBandMarkingsView = {
  courseId: COURSE,
  ageBand: 'explorador',
  allAges: false,
  primaryArea: 'criacao-de-jogos',
  supportCourse: { id: SUPPORT, title: 'Moedas no caminho', ageBand: 'faisca' },
  bncc: [
    { code: 'EF03CI02', text: 'Do curso.', from: 'course', lessons: [] },
    { code: 'EF03CO02', text: 'Das aulas.', from: 'lessons', lessons: [2, 3] },
  ],
  socioSkills: ['persistir-diante-do-erro'],
}

function serve(calls: { url: string; method: string; body: string }[] = []) {
  globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
    const url = String(input)
    calls.push({ url, method: init?.method ?? 'GET', body: String(init?.body ?? '') })
    const body = url.includes('/band-markings')
      ? init?.method === 'PUT'
        ? { ...view, ...JSON.parse(String(init.body)), supportCourse: null, bncc: view.bncc }
        : view
      : url.startsWith('/api/members/faixas')
        ? {
            bands: ageBandSettingsViews(new Map()),
            areas: [
              {
                slug: 'criacao-de-jogos',
                name: 'Criação de Jogos',
                fromBand: 'faisca',
                toBand: 'realizador',
                audience: 'learners',
                sortOrder: 0,
                archived: false,
              },
            ],
          }
        : {
            items: [{ id: SUPPORT, title: 'Moedas no caminho' }],
            total: 1,
            limit: 100,
            offset: 0,
          }
    return Promise.resolve(
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    )
  }) as typeof fetch
}

async function montar(canWrite = true) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () =>
    root.render(<CourseBandPanel courseId={COURSE} audience="kids" canWrite={canWrite} />),
  )
  for (let i = 0; i < 6; i += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  return { container, root }
}

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('Faixa e marcações do curso (U4)', () => {
  test('a aba vem pelo endereço; o rascunho leva só a BNCC do curso todo', () => {
    expect(courseTabOf('faixa')).toBe('faixa')
    expect(markingsDraft(view)).toEqual({
      ageBand: 'explorador',
      allAges: false,
      primaryArea: 'criacao-de-jogos',
      supportCourseId: SUPPORT,
      bnccCodes: ['EF03CI02'],
      socioSkills: ['persistir-diante-do-erro'],
    })
    expect(bnccOrigin({ from: 'lessons', lessons: [2, 3] })).toBe('aulas 2 e 3')
    expect(bnccOrigin({ from: 'lessons', lessons: [3] })).toBe('aula 3')
    expect(bnccOrigin({ from: 'course', lessons: [] })).toBe('curso todo')
  })

  test('o formulário preserva as classificações por faixa e permite limpar explicitamente', () => {
    const classifications = [
      {
        ageBand: 'explorador' as const,
        topic: 'Sequências',
        difficulty: { from: 'basic' as const, to: 'intermediate' as const },
        status: 'proposed' as const,
        objective: 'Prever e testar a ordem das ações.',
        rationale: 'Combinar relações conhecidas e revisar uma previsão.',
        prerequisites: ['Reconhecer as ações dos cartões.'],
        supports: ['Leitura acompanhada.'],
        rubricVersion: 1 as const,
      },
    ]
    expect(
      markingsDraft({ ...view, pedagogicalClassifications: classifications })
        .pedagogicalClassifications,
    ).toEqual(classifications)
    expect(
      markingsDraft({ ...view, pedagogicalClassifications: [] }).pedagogicalClassifications,
    ).toEqual([])
    expect(markingsDraft(view).pedagogicalClassifications).toBeUndefined()
  })

  test('mostra a faixa, a área, o apoio, a BNCC do curso e das aulas e as competências', async () => {
    serve()
    const { container, root } = await montar()
    const text = container.textContent ?? ''
    expect(text).toContain('EF03CI02')
    expect(text).toContain('do curso')
    expect(text).toContain('Das aulas. · aulas 2 e 3')
    const faixa = container.querySelector<HTMLSelectElement>('#curso-faixa')
    expect(faixa?.value).toBe('explorador')
    const persistir = [...container.querySelectorAll('button[aria-pressed]')].find(
      (button) => button.textContent === 'Persistir diante do erro',
    )
    expect(persistir?.getAttribute('aria-pressed')).toBe('true')
    await act(async () => root.unmount())
  })

  test('salvar manda o corpo do PUT com a competência marcada', async () => {
    const calls: { url: string; method: string; body: string }[] = []
    serve(calls)
    const { container, root } = await montar()
    const pedir = [...container.querySelectorAll('button[aria-pressed]')].find(
      (button) => button.textContent === 'Pedir ajuda',
    )
    await act(async () => (pedir as HTMLButtonElement).click())
    const salvar = [...container.querySelectorAll('button')].find(
      (button) => button.textContent === 'Salvar faixa e marcações',
    )
    await act(async () => (salvar as HTMLButtonElement).click())
    for (let i = 0; i < 4; i += 1)
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
    const put = calls.find((call) => call.method === 'PUT')
    expect(put?.url).toBe(`/api/members/courses/${COURSE}/band-markings`)
    // O curso de apoio sai dos cursos gravados da criança, lidos página por página.
    const list = calls.find((call) => call.url.startsWith('/api/members/courses?'))
    const params = new URL(list?.url ?? '/', 'http://admin.test').searchParams
    expect([params.get('modality'), params.get('learner'), params.get('offset')]).toEqual([
      'recorded',
      'child',
      '0',
    ])
    expect(JSON.parse(put?.body ?? '{}').socioSkills).toEqual([
      'persistir-diante-do-erro',
      'pedir-ajuda',
    ])
    await act(async () => root.unmount())
  })

  test('sem faixa avisa que o curso não aparece em trilha; só leitura não salva', async () => {
    serve()
    globalThis.fetch = ((orig) =>
      ((input: string | URL | Request, init?: RequestInit) =>
        String(input).includes('/band-markings')
          ? Promise.resolve(
              new Response(JSON.stringify({ ...view, ageBand: null }), {
                status: 200,
                headers: { 'content-type': 'application/json' },
              }),
            )
          : orig(input, init)) as typeof fetch)(globalThis.fetch)
    const { container, root } = await montar(false)
    expect(container.textContent).toContain(
      'Sem faixa, o curso não aparece em nenhuma trilha para as crianças.',
    )
    const salvar = [...container.querySelectorAll('button')].some(
      (button) => button.textContent === 'Salvar faixa e marcações',
    )
    expect(salvar).toBe(false)
    await act(async () => root.unmount())
  })
})
