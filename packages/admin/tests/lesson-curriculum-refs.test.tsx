import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { LessonCurriculumRefs } = await import('../src/components/editor/lesson-curriculum-refs')
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

const LESSON = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'

/**
 * E6 (Sistema Zero Escola): as referências da BNCC no painel Dados do editor de aula. Lê a lista,
 * acrescenta uma linha, recusa o código fora da BNCC com a frase do core (sem chamar o servidor) e
 * grava a lista inteira com o código normalizado.
 */
describe('as referências da BNCC no editor de aula', () => {
  test('lê, recusa o código torto antes do servidor e grava a lista inteira', async () => {
    const sent: unknown[] = []
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        const body = JSON.parse(String(init.body)) as { refs: { code: string; text: string }[] }
        sent.push(body)
        return Response.json({ refs: body.refs.map((ref, position) => ({ ...ref, position })) })
      }
      return Response.json({
        refs: [{ code: 'EF05MA01', text: 'Ler e ordenar números naturais.', position: 0 }],
      })
    }) as unknown as typeof fetch
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    const button = (label: string) =>
      [...container.querySelectorAll('button')].find((b) => b.textContent?.trim() === label)
    const type = async (element: HTMLInputElement | HTMLTextAreaElement, value: string) =>
      act(async () => {
        const proto =
          element instanceof HTMLTextAreaElement
            ? HTMLTextAreaElement.prototype
            : HTMLInputElement.prototype
        Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(element, value)
        element.dispatchEvent(new Event('input', { bubbles: true }))
      })
    try {
      await act(async () => root.render(<LessonCurriculumRefs lessonId={LESSON} canWrite />))
      await act(async () => {})
      const codes = () => [...container.querySelectorAll('input')] as HTMLInputElement[]
      expect(codes().map((input) => input.value)).toEqual(['EF05MA01'])
      expect(container.textContent).toContain('Referências da BNCC (1)')
      await act(async () => button('Adicionar referência')?.click())
      const [, code] = codes()
      const texts = [...container.querySelectorAll('textarea')] as HTMLTextAreaElement[]
      if (!code || !texts[1]) throw new Error('a linha nova deveria existir')
      await type(code, 'EF5MA1')
      await type(texts[1], 'Resolver problemas com números.')
      await act(async () => button('Salvar referências')?.click())
      expect(sent).toEqual([])
      expect(container.querySelector('[role="alert"]')?.textContent).toContain('não segue a BNCC')
      await type(code, 'ef05ma02')
      await act(async () => button('Salvar referências')?.click())
      expect(sent).toEqual([
        {
          refs: [
            { code: 'EF05MA01', text: 'Ler e ordenar números naturais.' },
            { code: 'EF05MA02', text: 'Resolver problemas com números.' },
          ],
        },
      ])
      expect(container.textContent).toContain('Referências salvas.')
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })

  test('quem só lê vê a lista sem os botões de mudar', async () => {
    globalThis.fetch = (async () => Response.json({ refs: [] })) as unknown as typeof fetch
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    try {
      await act(async () =>
        root.render(<LessonCurriculumRefs lessonId={LESSON} canWrite={false} />),
      )
      await act(async () => {})
      expect(container.textContent).toContain('Nenhuma referência ainda.')
      expect(container.querySelectorAll('button')).toHaveLength(0)
    } finally {
      await act(async () => root.unmount())
      container.remove()
    }
  })
})
