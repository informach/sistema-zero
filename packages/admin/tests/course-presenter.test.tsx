import { afterEach, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

const nextNavigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nextNavigation,
  useRouter: () => ({
    back: () => {},
    forward: () => {},
    prefetch: () => {},
    push: () => {},
    refresh: () => {},
    replace: () => {},
  }),
}))

const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { CourseFormDialog } = await import('../src/app/admin/membros/cursos/course-form-dialog')
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

/**
 * Quem apresenta o curso (16/12/2026, Mesa da família, lote 4): o nome e a foto ao lado da capa,
 * só nos cursos que o adulto lê; vão no PATCH (vazio apaga) e não vão no curso da criança.
 */
const PHOTO = 'https://media.sistemazero.com.br/admin/courses/helena.webp'
const course = (extra: Record<string, unknown>) =>
  ({
    id: '11111111-1111-1111-1111-111111111111',
    version: 2,
    slug: 'curso-adulto',
    title: 'Curso adulto',
    subtitle: null,
    description: null,
    coverImageUrl: null,
    salesPageUrl: null,
    salesOfferRef: null,
    status: 'draft',
    audience: 'adult',
    learner: 'child',
    level: 'iniciante',
    track: '2d',
    sequentialLock: true,
    videoBeforeActivity: false,
    studioUnlockBlocks: [],
    ...extra,
  }) as unknown as Parameters<typeof CourseFormDialog>[0]['editing']

async function render(editing: Parameters<typeof CourseFormDialog>[0]['editing']) {
  const sent: Record<string, unknown>[] = []
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (init?.method === 'PATCH') sent.push(JSON.parse(String(init.body)))
    const path = String(url)
    if (path.startsWith('/api/catalog/'))
      return Response.json({ items: [], total: 0, limit: 50, offset: 0 })
    return Response.json({})
  }) as unknown as typeof fetch
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(<CourseFormDialog open editing={editing} onClose={() => {}} onSaved={() => {}} />)
  })
  await act(async () => new Promise((r) => setTimeout(r, 0)))
  const save = async () => {
    const button = [...document.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Salvar',
    )
    await act(async () => button?.click())
    await act(async () => new Promise((r) => setTimeout(r, 0)))
  }
  const type = async (input: HTMLInputElement, value: string) => {
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      setter?.call(input, value)
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
  }
  return { sent, save, type, unmount: () => act(async () => root.unmount()) }
}

test('curso adulto: o nome e a foto aparecem ao lado da capa e vão no PATCH', async () => {
  const view = await render(course({ presenterName: 'Helena', presenterPhotoUrl: PHOTO }))
  try {
    const name = document.querySelector('#presenterName') as HTMLInputElement | null
    expect(name?.value).toBe('Helena')
    expect(name?.maxLength).toBe(80)
    expect(document.querySelector('#presenterPhoto') !== null).toBe(true)
    if (name) await view.type(name, '  Ana Souza  ')
    await view.save()
    expect(view.sent.length).toBe(1)
    expect([view.sent[0]?.presenterName, view.sent[0]?.presenterPhotoUrl]).toEqual([
      'Ana Souza',
      PHOTO,
    ])
  } finally {
    await view.unmount()
  }
})

test('o nome apagado vai como null', async () => {
  const view = await render(course({ presenterName: 'Helena', presenterPhotoUrl: null }))
  try {
    const name = document.querySelector('#presenterName') as HTMLInputElement | null
    if (name) await view.type(name, '   ')
    await view.save()
    expect([view.sent[0]?.presenterName, view.sent[0]?.presenterPhotoUrl]).toEqual([null, null])
  } finally {
    await view.unmount()
  }
})

test('curso da criança: sem os campos, e o PATCH não leva quem apresenta', async () => {
  const view = await render(course({ audience: 'kids', learner: 'child', slug: 'curso-kids' }))
  try {
    expect(document.querySelector('#presenterName') === null).toBe(true)
    await view.save()
    expect(view.sent.length).toBe(1)
    expect('presenterName' in (view.sent[0] ?? {})).toBe(false)
    expect('presenterPhotoUrl' in (view.sent[0] ?? {})).toBe(false)
  } finally {
    await view.unmount()
  }
})

test('curso para pais também mostra quem apresenta', async () => {
  const view = await render(course({ audience: 'kids', learner: 'parents', slug: 'curso-pais' }))
  try {
    expect(document.querySelector('#presenterName') !== null).toBe(true)
  } finally {
    await view.unmount()
  }
})
