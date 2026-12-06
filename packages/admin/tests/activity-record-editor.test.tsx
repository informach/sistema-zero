import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { ActivityDraftRecordSchema } from '@sistemazero/core/activity-library'
import type { EditableRecord } from '../src/lib/activity-library'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { ActivityRecordEditor } = await import('../src/app/admin/bibliotecas/activity-record-editor')

function choose(select: HTMLSelectElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!
  setter.call(select, value)
  select.dispatchEvent(new Event('change', { bubbles: true }))
}

test('a ficha nasce sem área, mantém a faixa em ordem e tira a principal das secundárias', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let value: EditableRecord | undefined
  const render = () =>
    root.render(
      <ActivityRecordEditor
        record={value}
        disabled={false}
        onChange={(next) => {
          value = next
          render()
        }}
      />,
    )
  const select = (id: string) => container.querySelector<HTMLSelectElement>(`#${id}`)
  const checkbox = (text: string) =>
    [...container.querySelectorAll('label')]
      .find((label) => label.textContent?.includes(text))
      ?.querySelector('input') ?? null
  try {
    await act(async () => render())
    expect(select('record-level-from') === null).toBe(true)
    await act(async () => checkbox('Esta atividade tem ficha')!.click())
    expect(value).toEqual({
      levels: { from: 0, to: 0 },
      suggestedAges: null,
      primaryArea: null,
      secondaryAreas: [],
    })
    // Rascunho sem área principal é aceito; a prévia é que aponta a falta.
    expect(ActivityDraftRecordSchema.safeParse(value).success).toBe(true)

    await act(async () => choose(select('record-level-from')!, '3'))
    expect(value?.levels).toEqual({ from: 3, to: 3 })
    await act(async () => choose(select('record-level-to')!, '4'))
    await act(async () => choose(select('record-level-from')!, '2'))
    expect(value?.levels).toEqual({ from: 2, to: 4 })

    await act(async () => checkbox('Indicar idade sugerida')!.click())
    expect(value?.suggestedAges).toEqual({ from: 6, to: 8 })

    await act(async () => checkbox('Medidas (Matemática)')!.click())
    await act(async () => checkbox('Repetição (Pensamento Computacional)')!.click())
    expect(value?.secondaryAreas).toEqual(['ma-medidas', 'pc-repeticao'])
    await act(async () => choose(select('record-primary-area')!, 'ma-medidas'))
    expect(value?.primaryArea).toBe('ma-medidas')
    expect(value?.secondaryAreas).toEqual(['pc-repeticao'])
    expect(checkbox('Medidas (Matemática)') === null).toBe(true)

    await act(async () => checkbox('Esta atividade tem ficha')!.click())
    expect(value).toBeUndefined()
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})
