import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

// Guarda obrigatória: outro arquivo de teste pode ter registrado o happy-dom
// antes (a ordem de arquivos do bun varia por plataforma) e o register()
// repetido LANÇA "already been globally registered" como unhandled error.
if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

// `mock.module` vale para o processo inteiro do Bun, inclusive outros arquivos
// que estejam rodando em paralelo. Preserve o contrato completo de
// `next/navigation` e substitua somente o roteador usado por este componente.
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
beforeEach(() => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({}), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })) as unknown as typeof fetch
})
afterEach(() => {
  globalThis.fetch = originalFetch
})

const button = (label: string) =>
  [...document.querySelectorAll('button')].find((node) => node.textContent?.trim() === label)

async function mount(node: React.ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(node))
  return async () => {
    await act(async () => root.unmount())
    container.remove()
  }
}

/** Curso que o members devolve (lote FC1: sem `careerSlot`/`journeyRole`). */
const course = (overrides: Record<string, unknown> = {}) =>
  ({
    id: '11111111-1111-1111-1111-111111111111',
    version: 3,
    slug: 'cade-todo-mundo',
    title: 'Cadê Todo Mundo?',
    subtitle: null,
    description: null,
    coverImageUrl: null,
    salesPageUrl: null,
    status: 'draft',
    audience: 'kids',
    level: 'iniciante',
    track: '2d',
    sequentialLock: true,
    videoBeforeActivity: false,
    studioUnlockBlocks: [],
    ...overrides,
  }) as unknown as Parameters<typeof CourseFormDialog>[0]['editing']

describe('cadastro de curso', () => {
  test('sem a Jornada: nada a consultar antes de salvar e nenhum campo de posição', async () => {
    const urls: string[] = []
    globalThis.fetch = (async (url: string) => {
      urls.push(String(url))
      return Response.json({})
    }) as unknown as typeof fetch
    const unmount = await mount(
      <CourseFormDialog
        open
        editing={null}
        prefill={{ audience: 'kids' }}
        onClose={() => {}}
        onSaved={() => {}}
      />,
    )
    try {
      expect(button('Salvar')?.disabled).toBe(false)
      expect(document.querySelector('#journey-slot') === null).toBe(true)
      expect(document.body.textContent?.includes('Posição na Jornada')).toBe(false)
      expect(document.body.textContent?.includes('política da jornada')).toBe(false)
      expect(urls.some((url) => url.includes('/journey/'))).toBe(false)
    } finally {
      await unmount()
    }
  })

  test.each([
    ['kids', 'kids'],
    ['adult', 'adult'],
  ])('novo curso respeita a audiência %s do contexto', async (_label, audience) => {
    const unmount = await mount(
      <CourseFormDialog
        open
        editing={null}
        prefill={{ audience }}
        onClose={() => {}}
        onSaved={() => {}}
      />,
    )
    try {
      expect((document.querySelector('#cdistribution') as HTMLSelectElement | null)?.value).toBe(
        audience === 'adult' ? 'familia' : 'kids',
      )
      expect(document.querySelector('#journey-slot') === null).toBe(true)
    } finally {
      await unmount()
    }
  })

  test('curso novo vai ao servidor sem posição nem papel na Jornada', async () => {
    const posts: Record<string, unknown>[] = []
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') posts.push(JSON.parse(String(init.body)))
      return Response.json({})
    }) as unknown as typeof fetch
    const unmount = await mount(
      <CourseFormDialog
        open
        editing={null}
        prefill={{ audience: 'kids' }}
        onClose={() => {}}
        onSaved={() => {}}
      />,
    )
    try {
      const title = document.querySelector('#title') as HTMLInputElement
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(
          title,
          'Curso novo',
        )
        title.dispatchEvent(new Event('input', { bubbles: true }))
      })
      const seal = document.querySelector<HTMLButtonElement>('button[aria-label="Foguete"]')
      await act(async () => seal?.click())
      expect(seal?.getAttribute('aria-pressed')).toBe('true')
      await act(async () => button('Salvar')?.click())
      await act(async () => new Promise((r) => setTimeout(r, 0)))
      expect(posts).toHaveLength(1)
      expect(posts[0]).toMatchObject({
        trailBadge: 'rocket',
        audience: 'kids',
        slug: 'curso-novo',
        title: 'Curso novo',
      })
      expect(posts[0]).not.toHaveProperty('careerSlot')
      expect(posts[0]).not.toHaveProperty('journeyRole')
    } finally {
      await unmount()
    }
  })

  test('curso antigo que um members anterior ainda devolve com posição: o PATCH não manda os campos', async () => {
    // Lote FC1: o members ignora os campos e ele mesmo tira a posição antiga ao salvar.
    const patches: Record<string, unknown>[] = []
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH') patches.push(JSON.parse(String(init.body)))
      return Response.json({})
    }) as unknown as typeof fetch
    const unmount = await mount(
      <CourseFormDialog
        open
        editing={course({ careerSlot: 3, journeyRole: 'positioned' })}
        onClose={() => {}}
        onSaved={() => {}}
      />,
    )
    try {
      const modality = document.querySelector('#cmodality') as HTMLSelectElement
      await act(async () => {
        modality.value = 'live'
        modality.dispatchEvent(new Event('change', { bubbles: true }))
      })
      await act(async () => button('Salvar')?.click())
      await act(async () => new Promise((r) => setTimeout(r, 0)))
      await act(async () => button('Salvar mesmo assim')?.click())
      await act(async () => new Promise((r) => setTimeout(r, 0)))
      expect(patches).toHaveLength(1)
      expect(patches[0]).toMatchObject({ modality: 'live', version: 3 })
      expect(patches[0]).not.toHaveProperty('careerSlot')
      expect(patches[0]).not.toHaveProperty('journeyRole')
    } finally {
      await unmount()
    }
  })

  test('curso de hoje não manda posição nem papel no PATCH', async () => {
    const patches: Record<string, unknown>[] = []
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH') patches.push(JSON.parse(String(init.body)))
      return Response.json({})
    }) as unknown as typeof fetch
    const unmount = await mount(
      <CourseFormDialog
        open
        editing={course({ trailBadge: 'games' })}
        onClose={() => {}}
        onSaved={() => {}}
      />,
    )
    try {
      expect(
        document
          .querySelector('button[aria-label="Controle de jogo"]')
          ?.getAttribute('aria-pressed'),
      ).toBe('true')
      await act(async () => button('Automático')?.click())
      await act(async () => button('Salvar')?.click())
      await act(async () => new Promise((r) => setTimeout(r, 0)))
      expect(patches).toHaveLength(1)
      expect(patches[0]?.trailBadge).toBeNull()
      expect(patches[0]).not.toHaveProperty('careerSlot')
      expect(patches[0]).not.toHaveProperty('journeyRole')
    } finally {
      await unmount()
    }
  })

  test('"Assistir ao vídeo antes da atividade": nasce desmarcada, carrega a do curso e vai no PATCH', async () => {
    const enviados: Record<string, unknown>[] = []
    const fetchOriginal = globalThis.fetch
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH') enviados.push(JSON.parse(String(init.body)))
      return Response.json({})
    }) as unknown as typeof fetch
    const caixa = () => document.querySelector('#cvideobeforeactivity') as HTMLInputElement
    try {
      const container = document.createElement('div')
      document.body.append(container)
      const root = createRoot(container)
      await act(async () => {
        root.render(
          <CourseFormDialog
            open
            editing={null}
            prefill={{ audience: 'kids' }}
            onClose={() => {}}
            onSaved={() => {}}
          />,
        )
      })
      // Padrão DESLIGADO: é só para os cursos de quem está começando.
      expect(caixa().checked).toBe(false)
      await act(async () => root.unmount())

      const curso = {
        id: '11111111-1111-1111-1111-111111111111',
        version: 3,
        slug: 'cade-todo-mundo',
        title: 'Cadê Todo Mundo?',
        subtitle: null,
        description: null,
        coverImageUrl: null,
        salesPageUrl: null,
        status: 'draft',
        audience: 'kids',
        level: 'iniciante',
        track: '2d',
        sequentialLock: true,
        videoBeforeActivity: true,
        studioUnlockBlocks: [],
      } as unknown as Parameters<typeof CourseFormDialog>[0]['editing']
      const root2 = createRoot(container)
      await act(async () => {
        root2.render(
          <CourseFormDialog open editing={curso} onClose={() => {}} onSaved={() => {}} />,
        )
      })
      expect(caixa().checked).toBe(true)
      await act(async () => caixa().click())
      const salvar = [...document.querySelectorAll('button')].find(
        (b) => b.textContent?.trim() === 'Salvar',
      )
      await act(async () => salvar?.click())
      await act(async () => new Promise((r) => setTimeout(r, 0)))
      expect(enviados).toHaveLength(1)
      expect(enviados[0]?.videoBeforeActivity).toBe(false)
      // Curso de um members anterior à carga horária: o formulário manda o padrão de 1 hora.
      expect(enviados[0]?.workloadHours).toBe(1)
      expect(enviados[0]?.version).toBe(3)
      await act(async () => root2.unmount())
      container.remove()
    } finally {
      globalThis.fetch = fetchOriginal
    }
  })
})
