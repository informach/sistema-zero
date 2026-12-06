import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { newStep, newVariant } = await import('../src/lib/activity-library')
const { VariantEditor } = await import('../src/app/admin/bibliotecas/variant-editor')
type Variant = ReturnType<typeof newVariant>

/** Jogo de Treino (#37 C): as frases do Contar na etapa que reflete. */
test('a etapa que reflete edita as frases do Contar e esvaziar tira a chave', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let variant: Variant = {
    ...newVariant(),
    steps: [{ ...newStep(), title: 'Contar', workspace: { kind: 'reflection' } }],
  }
  const render = () =>
    root.render(
      <VariantEditor
        index={0}
        count={1}
        variant={variant}
        criterionOptions={[]}
        materials={[]}
        disabled={false}
        onChange={(change) => {
          const next = structuredClone(variant)
          change(next)
          variant = next
          render()
        }}
        onMove={() => {}}
        onRemove={() => {}}
      />,
    )
  const type = async (area: HTMLTextAreaElement, value: string) =>
    act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!
      setter.call(area, value)
      area.dispatchEvent(new Event('input', { bubbles: true }))
    })
  try {
    await act(async () => render())
    const step = variant.steps[0]!
    const area = container.querySelector<HTMLTextAreaElement>(
      `#step-${variant.id}-${step.id}-statements`,
    )
    expect(area !== null).toBe(true)
    await type(area!, 'Mudei a regra e o jogo mudou.\n\nTive uma ideia nova.\n')
    expect(variant.steps[0]?.workspace).toEqual({
      kind: 'reflection',
      statements: ['Mudei a regra e o jogo mudou.', 'Tive uma ideia nova.'],
    })
    await type(area!, '  \n')
    expect(variant.steps[0]?.workspace).toEqual({ kind: 'reflection' })
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})
