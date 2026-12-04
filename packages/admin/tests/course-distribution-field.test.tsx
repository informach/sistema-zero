import { afterEach, describe, expect, mock, test } from 'bun:test'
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
})

/**
 * Jornada única (J6): o cadastro do curso pede a origem. A Jornada compartilhada só vale para o
 * curso Kids gravado para a criança; a escolha que deixa de valer volta ao padrão do público.
 */
describe('origem do curso no cadastro', () => {
  test('escolhe a Jornada compartilhada, volta ao padrão no ao vivo e vai no POST', async () => {
    const sent: Record<string, unknown>[] = []
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      if (init?.method === 'POST') sent.push(JSON.parse(String(init.body)))
      return Response.json(String(url).includes('/journey/') ? { policy: {} } : {})
    }) as unknown as typeof fetch
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    const select = (id: string) => document.querySelector(`#${id}`) as HTMLSelectElement
    const choose = async (id: string, value: string) =>
      act(async () => {
        select(id).value = value
        select(id).dispatchEvent(new Event('change', { bubbles: true }))
      })
    try {
      await act(async () =>
        root.render(
          <CourseFormDialog
            open
            editing={null}
            prefill={{ audience: 'kids' }}
            journeyCourses={[]}
            onClose={() => {}}
            onSaved={() => {}}
          />,
        ),
      )
      expect(select('cdistribution').value).toBe('kids')
      const familia = [...select('cdistribution').options].find((o) => o.value === 'familia')
      expect(familia?.disabled).toBe(true)
      await choose('cdistribution', 'shared_journey')
      expect(select('cdistribution').value).toBe('shared_journey')
      // Ao vivo não é Jornada: a escolha volta ao específico do Kids.
      await choose('cmodality', 'live')
      expect(select('cdistribution').value).toBe('kids')
      // De volta a gravado, a escolha guardada volta a valer (sem escolher de novo).
      await choose('cmodality', 'recorded')
      expect(select('cdistribution').value).toBe('shared_journey')
      const title = document.querySelector('#title') as HTMLInputElement | null
      if (title)
        await act(async () => {
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
          setter?.call(title, 'Curso da Jornada')
          title.dispatchEvent(new Event('input', { bubbles: true }))
        })
      const save = [...document.querySelectorAll('button')].find(
        (button) => button.textContent?.trim() === 'Salvar',
      )
      await act(async () => save?.click())
      expect(sent.at(-1)?.distribution).toBe('shared_journey')
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })

  test('a cópia antiga da Jornada não mostra a escolha e não manda o campo', async () => {
    const sent: Record<string, unknown>[] = []
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH') sent.push(JSON.parse(String(init.body)))
      return Response.json(String(url).includes('/journey/') ? { policy: {} } : {})
    }) as unknown as typeof fetch
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    const copy = {
      id: '11111111-1111-4111-8111-111111111111',
      version: 2,
      slug: 'curso-adulto',
      title: 'Curso adulto',
      subtitle: null,
      description: null,
      coverImageUrl: null,
      salesPageUrl: null,
      status: 'published',
      audience: 'adult',
      level: 'iniciante',
      track: '2d',
      careerSlot: null,
      journeyRole: 'reward',
      sequentialLock: true,
      studioUnlockBlocks: [],
      origin: 'journey_copy',
      destination: 'familia',
    } as unknown as Parameters<typeof CourseFormDialog>[0]['editing']
    try {
      await act(async () =>
        root.render(
          <CourseFormDialog
            open
            editing={copy}
            journeyCourses={[]}
            onClose={() => {}}
            onSaved={() => {}}
          />,
        ),
      )
      expect(document.querySelector('#cdistribution') === null).toBe(true)
      expect(document.body.textContent).toContain('Cópia antiga de um curso da Jornada')
      const save = [...document.querySelectorAll('button')].find(
        (button) => button.textContent?.trim() === 'Salvar',
      )
      await act(async () => save?.click())
      expect(sent.length).toBe(1)
      expect('distribution' in (sent[0] ?? {})).toBe(false)
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })

  test('publicado, trocar a comunidade não muda a origem (o destino acompanha no banco)', async () => {
    globalThis.fetch = (async (url: string) =>
      Response.json(
        String(url).includes('/journey/') ? { policy: {} } : {},
      )) as unknown as typeof fetch
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    const select = (id: string) => document.querySelector(`#${id}`) as HTMLSelectElement
    const published = {
      id: '22222222-2222-4222-8222-222222222222',
      version: 1,
      slug: 'curso-kids',
      title: 'Curso Kids',
      subtitle: null,
      description: 'Descrição',
      coverImageUrl: 'https://exemplo.com/capa.png',
      salesPageUrl: null,
      status: 'published',
      audience: 'kids',
      level: 'iniciante',
      track: '2d',
      careerSlot: null,
      journeyRole: 'reward',
      sequentialLock: true,
      studioUnlockBlocks: [],
      origin: 'app_specific',
      destination: 'kids',
    } as unknown as Parameters<typeof CourseFormDialog>[0]['editing']
    try {
      await act(async () =>
        root.render(
          <CourseFormDialog
            open
            editing={published}
            journeyCourses={[]}
            onClose={() => {}}
            onSaved={() => {}}
          />,
        ),
      )
      expect(select('cdistribution').disabled).toBe(true)
      await act(async () => {
        select('caudience').value = 'adult'
        select('caudience').dispatchEvent(new Event('change', { bubbles: true }))
      })
      // Travado, a origem não muda sozinha (o Members aceita a troca de comunidade e o destino
      // do curso específico acompanha o público no banco).
      expect(select('cdistribution').value).toBe('kids')
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })
})
