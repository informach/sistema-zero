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

test('U4: a faixa, a área da trilha e as competências entram na ficha (e saem sem deixar resto)', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = (() =>
    Promise.resolve(
      new Response(
        JSON.stringify({
          // A faixa renomeada na autoria aparece com o nome novo na ficha.
          bands: [{ band: 'explorador', displayName: 'Exploradores' }],
          areas: [
            {
              slug: 'criacao-de-jogos',
              name: 'Criação de Jogos',
              fromBand: 'faisca',
              toBand: 'realizador',
              audience: 'learners',
              sortOrder: 0,
              archived: false,
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    )) as unknown as typeof fetch
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let value: EditableRecord | undefined = {
    levels: { from: 0, to: 0 },
    suggestedAges: null,
    primaryArea: null,
    secondaryAreas: [],
  }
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
  try {
    await act(async () => render())
    for (let i = 0; i < 4; i += 1)
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
    // A Realizador não é faixa de atividade da biblioteca.
    const bands = [...(select('record-band')?.options ?? [])].map((option) => option.value)
    expect(bands.includes('realizador')).toBe(false)
    const explorador = [...(select('record-band')?.options ?? [])].find(
      (option) => option.value === 'explorador',
    )
    expect(explorador?.textContent).toBe('Exploradores · 7 e 8 anos')
    await act(async () => choose(select('record-band')!, 'explorador'))
    await act(async () => choose(select('record-track-area')!, 'criacao-de-jogos'))
    const persistir = [...container.querySelectorAll('button[aria-pressed]')].find(
      (button) => button.textContent === 'Persistir diante do erro',
    ) as HTMLButtonElement
    await act(async () => persistir.click())
    expect(value).toMatchObject({
      ageBand: 'explorador',
      learningArea: 'criacao-de-jogos',
      socioSkills: ['persistir-diante-do-erro'],
    })
    expect(ActivityDraftRecordSchema.safeParse(value).success).toBe(true)
    await act(async () => choose(select('record-band')!, ''))
    await act(async () => persistir.click())
    expect('ageBand' in (value ?? {})).toBe(false)
    expect('socioSkills' in (value ?? {})).toBe(false)
  } finally {
    await act(async () => root.unmount())
    container.remove()
    globalThis.fetch = originalFetch
  }
})
