import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityLabState,
  createActivityLabState,
  isActivityLabAnswered,
} from '@sistemazero/core/activity-labs'
import { createActivityLabInteraction } from '@sistemazero/core/activity-labs/editorial'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { ActivityLabFields } = await import(
  '../../src/components/activity-library/labs/activity-lab-fields'
)
const definition = createActivityLabInteraction({
  family: 'L01',
  mode: 'agrupar-e-contar',
  grade: 2,
  variant: 0,
})

async function session(initial = createActivityLabState(definition.config), hidden = false) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let state: ActivityLabState = initial
  const render = () =>
    root.render(
      <ActivityLabFields
        id="lab"
        config={definition.config}
        state={state}
        disabled={false}
        hideResults={hidden}
        onChange={(next) => {
          state = next
          render()
        }}
      />,
    )
  await act(async () => render())
  return {
    container,
    state: () => state,
    async click(label: string) {
      const find = () =>
        [...container.querySelectorAll<HTMLButtonElement>('button')].find(
          (item) =>
            item.getAttribute('aria-label') === label || item.textContent?.trim().endsWith(label),
        )
      let button = find()
      for (let attempt = 0; !button && attempt < 30; attempt++) {
        await act(async () => {
          await new Promise((resolve) => setTimeout(resolve, 10))
        })
        button = find()
      }
      if (!button) throw new Error(`Botão ausente: ${label}`)
      await act(async () => button.click())
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
    },
    async write(id: string, next: string) {
      const field = container.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)
      if (!field) throw new Error(`Campo ausente: ${id}`)
      const prototype =
        field.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
      const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
      if (!setter) throw new Error('Setter ausente.')
      await act(async () => {
        setter.call(field, next)
        field.dispatchEvent(new Event('input', { bubbles: true }))
      })
    },
    async close() {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

test('a investigação atravessa os cinco momentos e retoma o estado completo sem concluir por navegação', async () => {
  const ui = await session()
  let saved: ActivityLabState
  try {
    expect(ui.container.querySelector('[aria-label="Montagem do laboratório"]') === null).toBe(true)
    await ui.write('lab-prediction', 'Acho que haverá fichas fora dos grupos.')
    await ui.click('Experimentar')
    await ui.click('Aumentar Fichas em cada grupo')
    expect(ui.state().toolState.groupSize).toBe(5)
    await ui.click('Desfazer mudança')
    expect(ui.state().toolState.groupSize).toBe(4)
    await ui.click('Observar')
    await ui.write('lab-observation', 'Fiz quatro grupos completos e sobrou uma ficha.')
    await ui.click('Explicar')
    await ui.write('lab-explanation', 'Contei cada grupo uma vez e conferi o total.')
    await ui.write('lab-initial-answer', '4')
    expect(isActivityLabAnswered(definition.config, ui.state())).toBe(false)
    await ui.click('Novo caso')
    expect(ui.state().transferState.total).toBe(23)
    await ui.write('lab-transfer-answer', '5')
    expect(isActivityLabAnswered(definition.config, ui.state())).toBe(true)
    expect(ui.container.textContent).toContain('Use o botão abaixo para registrar os dois casos')
    saved = JSON.parse(JSON.stringify(ui.state()))
  } finally {
    await ui.close()
  }
  const resumed = await session(saved)
  try {
    expect(resumed.state()).toEqual(saved)
    expect(resumed.container.querySelector<HTMLInputElement>('#lab-transfer-answer')?.value).toBe(
      '5',
    )
    expect(resumed.container.textContent).toContain('Contei cada grupo uma vez')
  } finally {
    await resumed.close()
  }
})

test('a avaliação oculta resultados derivados e mantém controles e dados dos dois casos', async () => {
  const ui = await session(
    { ...createActivityLabState(definition.config), stage: 'investigate' },
    true,
  )
  try {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(ui.container.textContent).toContain('Fichas da primeira coleção: 17')
    expect(ui.container.textContent).not.toContain('4 grupos de 4 + 1 soltas')
    await ui.click('Aumentar Fichas em cada grupo')
    expect(ui.state().toolState.groupSize).toBe(5)
    await ui.click('Novo caso')
    expect(ui.container.textContent).toContain('Fichas da primeira coleção: 23')
    expect(ui.state().toolState.groupSize).toBe(5)
    expect(ui.state().transferState.groupSize).toBe(4)
  } finally {
    await ui.close()
  }
})
