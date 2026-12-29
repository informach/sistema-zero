import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { changeVariantStudio } = await import('../src/lib/activity-library')
const { VariantStudioFields } = await import('../src/app/admin/bibliotecas/variant-studio-fields')
type Studio = Parameters<typeof changeVariantStudio>[0]

test('changeVariantStudio keeps only what was chosen and drops an empty studio', () => {
  expect(changeVariantStudio(undefined, {})).toBeUndefined()
  expect(changeVariantStudio(undefined, { allowBlocks: [], assembler: false })).toBeUndefined()
  const chosen = changeVariantStudio(undefined, {
    level: 'iniciante-2d',
    allowExtensions: ['jogo-de-treino'],
  })
  expect(chosen).toEqual({ level: 'iniciante-2d', allowExtensions: ['jogo-de-treino'] })
  // Esvaziar uma lista tira a chave; tirar tudo tira o Estúdio da variante.
  expect(changeVariantStudio(chosen, { allowExtensions: [] })).toEqual({ level: 'iniciante-2d' })
  expect(changeVariantStudio(chosen, { level: undefined, allowExtensions: [] })).toBeUndefined()
  expect(changeVariantStudio(undefined, { assembler: true })).toEqual({ assembler: true })
})

test('the variant studio fields edit level, extensions and assembler', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let value = undefined as Studio
  const render = () =>
    root.render(
      <VariantStudioFields
        variantId="v1"
        value={value}
        onChange={(next) => {
          value = next
          render()
        }}
      />,
    )
  try {
    await act(async () => render())
    const level = container.querySelector<HTMLSelectElement>('#variant-v1-studio-level')
    expect(level !== null).toBe(true)
    expect(level?.value).toBe('')
    expect(level?.options[0]?.textContent).toBe('Paleta inteira')
    expect(level?.options.length).toBe(7)

    await act(async () => {
      const select = level!
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!
      setter.call(select, 'intermediario-3d')
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(value).toEqual({ level: 'intermediario-3d' })

    const extensions = container.querySelector<HTMLTextAreaElement>(
      '#variant-v1-studio-allow-extensions',
    )
    expect(extensions !== null).toBe(true)
    await act(async () => {
      const area = extensions!
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!
      setter.call(area, 'jogo-de-treino\n')
      area.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(value).toEqual({ level: 'intermediario-3d', allowExtensions: ['jogo-de-treino'] })

    await act(async () =>
      container.querySelector<HTMLInputElement>('#variant-v1-studio-assembler')!.click(),
    )
    expect(value?.assembler).toBe(true)

    await act(async () => {
      const select = level!
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!
      setter.call(select, '')
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(value).toEqual({ allowExtensions: ['jogo-de-treino'], assembler: true })
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})

test('a disabled variant locks every studio field', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  try {
    await act(async () =>
      root.render(
        <VariantStudioFields variantId="v2" value={undefined} disabled onChange={() => {}} />,
      ),
    )
    expect(container.querySelector('fieldset')?.disabled).toBe(true)
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})
