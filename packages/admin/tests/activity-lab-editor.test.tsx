import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityInteractionDefinition,
  ActivityInteractionDefinitionSchema,
} from '@sistemazero/core/activity-interactions'
import { createActivityLabInteraction } from '@sistemazero/core/activity-labs/editorial'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { waitFor } = await import('@testing-library/react')
const { ActivityLabEditor } = await import('../src/app/admin/bibliotecas/activity-lab-editor')

async function editor(disabled = false) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let value: Extract<ActivityInteractionDefinition, { kind: 'lab' }> = createActivityLabInteraction(
    {
      family: 'L01',
      mode: 'agrupar-e-contar',
      grade: 2,
      variant: 0,
    },
  )
  const render = () =>
    root.render(
      <ActivityLabEditor
        id="lab"
        value={value}
        disabled={disabled}
        onChange={(next) => {
          value = next
          render()
        }}
      />,
    )
  await act(async () => render())
  return {
    container,
    value: () => value,
    async change(id: string, next: string) {
      const field = container.querySelector<HTMLSelectElement | HTMLTextAreaElement>(`#${id}`)
      if (!field) throw new Error(`Campo ausente: ${id}`)
      const prototype =
        field.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLTextAreaElement.prototype
      const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
      if (!setter) throw new Error('Setter ausente.')
      await act(async () => {
        setter.call(field, next)
        field.dispatchEvent(
          new Event(field.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }),
        )
      })
    },
    async click(text: string) {
      const button = [...container.querySelectorAll<HTMLButtonElement>('button')].find(
        (item) => item.textContent?.trim() === text,
      )
      if (!button) throw new Error(`Botão ausente: ${text}`)
      await act(async () => button.click())
    },
    async close() {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

test('o editor escolhe todas as famílias e prepara modos básicos e avançados sem JSON livre', async () => {
  const ui = await editor()
  try {
    expect(ui.container.querySelector('#lab-lab-family')?.children.length).toBe(19)
    await ui.change('lab-lab-family', 'L15')
    await ui.change('lab-lab-mode', 'inducao-somas-desigualdades')
    await ui.change('lab-lab-grade', '11')
    expect(ActivityInteractionDefinitionSchema.safeParse(ui.value()).success).toBe(true)
    expect(ui.value().config.launch).toEqual({
      family: 'L15',
      mode: 'inducao-somas-desigualdades',
      grade: 11,
      variant: 0,
    })
    expect(ui.value().config.transfer.launch.variant).toBe(1)
    await ui.change('lab-lab-variant', '1')
    expect(ui.value().config.transfer.launch.variant).toBe(0)
    expect(ui.container.querySelector('textarea[aria-label="JSON"]') === null).toBe(true)
  } finally {
    await ui.close()
  }
})

test('textos e rubricas de cada caso continuam independentes ao editar e exportar', async () => {
  const ui = await editor()
  try {
    const originalMain = structuredClone(ui.value().config.activity)
    const originalRubric = [...ui.value().solution.rubric]
    await ui.click('Novo caso')
    await ui.change('lab-lab-prediction', 'O que muda com estes números?')
    await ui.change('lab-lab-prompt', 'Organize a nova coleção e registre o que percebeu.')
    await ui.change('lab-lab-rubric', 'Compara os dois casos.\nExplica uma mudança que testou.')
    expect(ui.value().config.activity).toEqual(originalMain)
    expect(ui.value().solution.rubric).toEqual(originalRubric)
    expect(ui.value().config.transfer.activity.prediction).toBe('O que muda com estes números?')
    expect(ui.value().solution.transferRubric).toEqual([
      'Compara os dois casos.',
      'Explica uma mudança que testou.',
    ])
    expect(
      ActivityInteractionDefinitionSchema.safeParse(JSON.parse(JSON.stringify(ui.value()))).success,
    ).toBe(true)
  } finally {
    await ui.close()
  }
})

test('a prévia permite editar a montagem inicial com os mesmos controles do aluno', async () => {
  const ui = await editor()
  try {
    const details = ui.container.querySelector('details')
    if (!details) throw new Error('Prévia ausente.')
    await act(async () => {
      details.open = true
      details.dispatchEvent(new Event('toggle'))
    })
    await waitFor(() => {
      expect(
        ui.container.querySelector('button[aria-label="Aumentar Fichas em cada grupo"]') !== null,
      ).toBe(true)
    })
    const increase = ui.container.querySelector<HTMLButtonElement>(
      'button[aria-label="Aumentar Fichas em cada grupo"]',
    )
    expect(increase !== null).toBe(true)
    await act(async () => increase?.click())
    expect(ui.value().config.initialState.groupSize).toBe(5)
    expect(ui.value().config.transfer.initialState.groupSize).toBe(4)
    expect(ActivityInteractionDefinitionSchema.safeParse(ui.value()).success).toBe(true)
  } finally {
    await ui.close()
  }
})

test('a autoria em leitura mantém todos os controles sob o fieldset desabilitado', async () => {
  const ui = await editor(true)
  try {
    expect(ui.container.querySelector('fieldset')?.disabled).toBe(true)
  } finally {
    await ui.close()
  }
})
