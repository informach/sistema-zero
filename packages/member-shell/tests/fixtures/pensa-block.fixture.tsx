import { afterEach, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { emptyPensaBoard } from '@sistemazero/core/pensa'

GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const React = await import('react')
const { createRoot } = await import('react-dom/client')
let root: ReturnType<typeof createRoot> | null = null
mock.module('next/dynamic', () => ({
  default: (loader: () => Promise<React.ComponentType<object>>) => {
    const Component = React.lazy(async () => ({ default: await loader() }))
    return (props: object) => (
      <React.Suspense fallback={null}>
        <Component {...props} />
      </React.Suspense>
    )
  },
}))
const { PensaBlockView } = await import('../../src/components/pensa/pensa-block')
const { LessonPlayerProvider } = await import('../../src/components/lesson-player-context')
afterEach(async () => {
  await React.act(async () => {
    root?.unmount()
  })
  root = null
  document.body.replaceChildren()
})

for (const band of AGE_BANDS) {
  test(`prévia ${band}: editor real somente leitura, sem conta nem armazenamento`, async () => {
    let calls = 0
    const previousFetch = globalThis.fetch
    globalThis.fetch = Object.assign(
      async () => {
        calls++
        throw Error('Prévia não pode acessar a conta')
      },
      { preconnect: previousFetch.preconnect },
    )
    const indexed = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
    Object.defineProperty(globalThis, 'indexedDB', {
      configurable: true,
      get() {
        calls++
        throw Error('Prévia não pode gravar no aparelho')
      },
    })
    try {
      const container = document.createElement('div')
      document.body.appendChild(container)
      root = createRoot(container)
      await React.act(async () => {
        root!.render(
          <LessonPlayerProvider
            value={{
              lessonId: '11111111-1111-4111-8111-111111111111',
              courseSlug: 'aula',
              viewerId: null,
              viewerWatermark: null,
              initialPositionSeconds: null,
              creatorBand: band,
              creatorPreferencesReadOnly: true,
            }}
          >
            <PensaBlockView
              blockId="22222222-2222-4222-8222-222222222222"
              blockRevision="r1"
              content={{
                kind: 'pensa',
                initialBoard: { ...emptyPensaBoard(), title: 'Começo do professor' },
              }}
              pensaState={null}
            />
          </LessonPlayerProvider>,
        )
      })
      for (let i = 0; i < 100 && !container.querySelector('nav button'); i++)
        await React.act(async () => {
          await new Promise((resolve) => setTimeout(resolve, 20))
        })
      expect(container.querySelector('h1')?.textContent).toBe('Começo do professor')
      expect(container.textContent).toContain('Este quadro está em modo de visualização.')
      // O nome só se lê, e nenhuma ferramenta que muda o quadro atende.
      const abertos = Array.from(
        container.querySelectorAll('input:not([disabled], [hidden]), textarea:not([disabled])'),
        (campo) => campo.outerHTML.replace(/class="[^"]*"/, ''),
      )
      expect(abertos).toEqual([])
      const ferramentas = Array.from(
        container.querySelectorAll<HTMLButtonElement>(
          'nav[aria-label="Ferramentas do quadro"] button',
        ),
      )
      expect(ferramentas.length).toBeGreaterThan(0)
      // "Ver lista" e "Encontrar" só leem.
      const ligadas = ferramentas.filter((botao) => !botao.disabled).map((b) => b.textContent)
      expect(ligadas.filter((nome) => nome !== 'Ver lista' && nome !== 'Encontrar')).toEqual([])
      expect(
        Array.from(container.querySelectorAll('button')).some((button) =>
          button.textContent?.includes('Enviar quadro'),
        ),
      ).toBe(false)
      expect(calls).toBe(0)
    } finally {
      globalThis.fetch = previousFetch
      if (indexed) Object.defineProperty(globalThis, 'indexedDB', indexed)
      else Reflect.deleteProperty(globalThis, 'indexedDB')
    }
  })
}
