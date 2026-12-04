import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
if (window.location.href === 'about:blank') {
  ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost/admin/membros/trilhas',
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
const { PlatformProvider } = await import('../src/components/admin/platform-provider')
const { getPlatform, setPlatform } = await import('../src/components/admin/platform-store')
const originalPlatform = getPlatform()
const { TrilhasClient } = await import('../src/app/admin/membros/trilhas/trilhas-client')
const { trackPreview, trackStatsLine } = await import('../src/lib/editorial-tracks')

/** Trilhas editoriais no admin (melhoria do admin, Lote 9). */
const VILAO = '11111111-1111-4111-8111-111111111111'
const TELAS = '22222222-2222-4222-8222-222222222222'
const originalFetch = globalThis.fetch

const familia = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Primeiros passos',
  objective: 'Ajudar a família a começar com calma.',
  audience: 'adult',
  featured: true,
  sortOrder: 0,
  archived: false,
  courses: [
    { courseId: VILAO, title: 'Vilão em aliado', status: 'published', position: 0 },
    { courseId: TELAS, title: 'Telas sem briga', status: 'draft', position: 1 },
  ],
  version: 2,
  updatedAt: '2026-12-04T12:00:00.000Z',
}
const kids = {
  ...familia,
  id: '44444444-4444-4444-8444-444444444444',
  name: 'Trilha do Kids',
  audience: 'kids',
}

const sent: { url: string; method: string; body: unknown }[] = []

function stub(routes: Record<string, unknown>) {
  sent.length = 0
  globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input)
    if (init?.method && init.method !== 'GET')
      sent.push({ url, method: init.method, body: JSON.parse(String(init.body ?? 'null')) })
    const key = Object.keys(routes)
      .sort((a, b) => b.length - a.length)
      .find((prefix) => url.startsWith(prefix))
    return Promise.resolve(
      new Response(JSON.stringify(key ? routes[key] : {}), {
        status: key ? 200 : 404,
        headers: { 'content-type': 'application/json' },
      }),
    )
  }) as typeof fetch
}

async function settle() {
  for (let i = 0; i < 6; i += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
}

async function montar(role: string) {
  setPlatform('adult')
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () =>
    root.render(
      <PlatformProvider initialPlatform="adult">
        <TrilhasClient currentRole={role} />
      </PlatformProvider>,
    ),
  )
  await settle()
  return { container, root }
}

function buttonNamed(name: string) {
  return [...document.querySelectorAll('button')].find(
    (button) => button.textContent?.trim() === name,
  ) as HTMLButtonElement
}

afterEach(() => {
  globalThis.fetch = originalFetch
  setPlatform(originalPlatform)
  document.body.innerHTML = ''
})

describe('trilhas', () => {
  test('a prévia mostra só os publicados e conta os escondidos', () => {
    const vilao = { courseId: VILAO, title: 'Vilão em aliado', status: 'published' as const }
    const telas = { courseId: TELAS, title: 'Telas sem briga', status: 'draft' as const }
    expect(trackPreview([vilao, telas])).toEqual({ visible: [vilao], hidden: 1 })
    expect(
      trackStatsLine({ trackId: familia.id, started: 14, continued: null, courses: [] }, 'adult'),
    ).toBe(
      'Começaram: 14 pessoas · Seguiram para outro curso da trilha: não exibido por privacidade',
    )
  })

  test('a lista segue o público, mostra cursos e números, e quem só lê vê os botões apagados', async () => {
    stub({
      '/api/editorial/tracks': { tracks: [familia, kids] },
      [`/api/editorial/tracks/${familia.id}/stats`]: {
        trackId: familia.id,
        started: 14,
        continued: null,
        courses: [],
      },
      '/api/members/courses': { items: [], total: 0 },
    })
    const { container, root } = await montar('staff')
    const text = container.textContent ?? ''
    expect(text).toContain('Primeiros passos')
    expect(text.includes('Trilha do Kids')).toBe(false)
    expect(text).toContain('2 cursos (1 publicado)')
    expect(text).toContain('Começaram: 14 pessoas')
    expect(buttonNamed('Nova trilha').disabled).toBe(true)
    expect(buttonNamed('Arquivar').disabled).toBe(true)
    expect(container.querySelector('[role="note"]')?.textContent).toContain('Só leitura')
    await act(async () => root.unmount())
  })

  test('o editor mostra "Como a família vê" sem o curso em rascunho', async () => {
    stub({
      '/api/editorial/tracks': { tracks: [familia] },
      [`/api/editorial/tracks/${familia.id}/stats`]: {
        trackId: familia.id,
        started: null,
        continued: null,
        courses: [],
      },
      '/api/members/courses': { items: [], total: 0 },
    })
    const { root } = await montar('admin')
    await act(async () => buttonNamed('Editar').click())
    await settle()
    const previa = document.querySelector('[aria-labelledby="trilha-previa"]')
    expect(previa?.textContent).toContain('Vilão em aliado')
    expect(previa?.textContent?.includes('Telas sem briga')).toBe(false)
    expect(previa?.textContent).toContain('1 curso da lista ainda não está publicado')
    await act(async () => root.unmount())
  })

  test('falha ao carregar mostra o aviso, não uma lista vazia', async () => {
    stub({ '/api/members/courses': { items: [], total: 0 } })
    const { container, root } = await montar('admin')
    expect(container.textContent).toContain('as trilhas')
    expect(container.textContent?.includes('Nenhuma trilha ainda')).toBe(false)
    await act(async () => root.unmount())
  })

  test('quem só lê abre a trilha sem poder salvar nem mexer', async () => {
    stub({
      '/api/editorial/tracks': { tracks: [familia] },
      [`/api/editorial/tracks/${familia.id}/stats`]: {
        trackId: familia.id,
        started: null,
        continued: null,
        courses: [],
      },
      '/api/members/courses': { items: [], total: 0 },
    })
    const { root } = await montar('staff')
    await act(async () => buttonNamed('Ver').click())
    await settle()
    expect(buttonNamed('Salvar')).toBeUndefined()
    expect((document.querySelector('#trilha-nome') as HTMLInputElement).disabled).toBe(true)
    expect(buttonNamed('Tirar').disabled).toBe(true)
    await act(async () => root.unmount())
  })

  test('Subir e Descer mandam a ordem inteira numa operação só, dentro do mesmo grupo', async () => {
    const segunda = {
      ...familia,
      id: '55555555-5555-4555-8555-555555555555',
      name: 'Segunda trilha',
      featured: false,
      sortOrder: 1,
    }
    const terceira = {
      ...familia,
      id: '66666666-6666-4666-8666-666666666666',
      name: 'Terceira trilha',
      featured: false,
      sortOrder: 2,
    }
    const stats = (id: string) => ({ trackId: id, started: null, continued: null, courses: [] })
    stub({
      '/api/editorial/track-order': { tracks: [] },
      '/api/editorial/tracks': { tracks: [terceira, segunda, familia] },
      [`/api/editorial/tracks/${familia.id}/stats`]: stats(familia.id),
      [`/api/editorial/tracks/${segunda.id}/stats`]: stats(segunda.id),
      [`/api/editorial/tracks/${terceira.id}/stats`]: stats(terceira.id),
      '/api/members/courses': { items: [], total: 0 },
    })
    const { container, root } = await montar('admin')
    const nomes = [...container.querySelectorAll('h2')].map((h) => h.textContent ?? '')
    expect(nomes[0]).toContain('Primeiros passos')
    const subir = [...container.querySelectorAll('button')].filter(
      (button) => button.textContent?.trim() === 'Subir',
    ) as HTMLButtonElement[]
    // A de destaque não troca com as outras; a segunda não sobe acima do destaque.
    expect(subir.map((button) => button.disabled)).toEqual([true, true, false])
    await act(async () => subir[2]?.click())
    await settle()
    expect(sent).toEqual([
      {
        url: '/api/editorial/track-order',
        method: 'PUT',
        body: { audience: 'adult', trackIds: [familia.id, terceira.id, segunda.id] },
      },
    ])
    await act(async () => root.unmount())
  })

  test('a trilha da Família reúne cursos adultos e parentais, mantendo oficinas fora', async () => {
    stub({
      '/api/editorial/tracks': { tracks: [] },
      '/api/members/courses': {
        items: [
          {
            id: VILAO,
            title: 'Vilão em aliado',
            audience: 'adult',
            status: 'published',
            modality: 'recorded',
            learner: 'child',
          },
          {
            id: TELAS,
            title: 'Oficina ao vivo',
            audience: 'adult',
            status: 'published',
            modality: 'live',
            learner: 'child',
          },
          {
            id: familia.id,
            title: 'Curso para pais',
            audience: 'kids',
            status: 'published',
            modality: 'recorded',
            learner: 'parents',
          },
        ],
        total: 3,
      },
    })
    const { root } = await montar('admin')
    await act(async () => buttonNamed('Nova trilha').click())
    await settle()
    const opcoes = [...document.querySelectorAll('#trilha-acrescentar option')].map(
      (option) => option.textContent,
    )
    expect(opcoes).toEqual([
      'Escolha',
      'Curso para pais (Publicado)',
      'Vilão em aliado (Publicado)',
    ])
    await act(async () => root.unmount())
  })
})
