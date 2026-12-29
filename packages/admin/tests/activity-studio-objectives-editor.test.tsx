import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { SectionJavaScriptProjectCheck } from '@sistemazero/core/learning'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { ActivityStudioObjectivesEditor } = await import(
  '../src/components/editor/game-objectives-editor'
)

test('the activity objectives editor shows the identification and no extra challenge', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let value: SectionJavaScriptProjectCheck[] = [
    { id: 'objetivo-1', label: 'O projeto usa uma repetição.', rule: { type: 'usesLoop' } },
  ]
  const render = () =>
    root.render(
      <ActivityStudioObjectivesEditor
        value={value}
        onChange={(next) => {
          value = next
          render()
        }}
      />,
    )
  try {
    await act(async () => render())
    expect(container.textContent?.includes('desafio extra')).toBe(false)
    const idInput = () =>
      [...container.querySelectorAll('label')]
        .find((label) => label.textContent?.startsWith('Identificação'))
        ?.querySelector('input') ?? null
    expect(idInput() !== null).toBe(true)
    await act(async () => {
      const input = idInput()!
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
      setter.call(input, 'usa repeticao')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    // Sem espaços: a identificação vira o `studio-objective:<id>` do critério.
    expect(value[0]?.id).toBe('usarepeticao')
    await act(async () =>
      [...container.querySelectorAll('button')]
        .find((button) => button.textContent === 'Adicionar objetivo')!
        .click(),
    )
    expect(value.map((item) => item.id)).toEqual(['usarepeticao', 'objetivo-2'])
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})
