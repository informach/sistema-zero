import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityInteractionDefinition,
  ActivityInteractionDefinitionSchema,
} from '@sistemazero/core/activity-interactions'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import { MISSAO_SABER_PILOT_ACTIVITIES } from '@sistemazero/core/activity-interactions/pilot'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { ActivityInteractionEditor } = await import(
  '../src/app/admin/bibliotecas/activity-interaction-editor'
)

function template(suffix: string): ActivityInteractionDefinition {
  const match = MISSAO_SABER_PILOT_ACTIVITIES.find((item) => item.id.endsWith(suffix))
  if (!match) throw new Error(`Modelo ausente: ${suffix}`)
  return match.interaction
}

async function mount(initial: ActivityInteractionDefinition, disabled = false) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let value = initial
  const render = () =>
    root.render(
      <ActivityInteractionEditor
        id="interaction"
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
    async change(id: string, text: string) {
      const element = container.querySelector<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >(`#${id}`)
      if (!element) throw new Error(`Campo ausente: ${id}`)
      const prototype =
        element.tagName === 'SELECT'
          ? HTMLSelectElement.prototype
          : element.tagName === 'TEXTAREA'
            ? HTMLTextAreaElement.prototype
            : HTMLInputElement.prototype
      const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
      if (!setter) throw new Error('Setter indisponível')
      await act(async () => {
        setter.call(element, text)
        element.dispatchEvent(
          new Event(element.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }),
        )
      })
    },
    async close() {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

test('all nine models can populate the same native editor without a JSON field', async () => {
  const editor = await mount(template('explicar-caminho'))
  try {
    for (const model of MISSAO_SABER_PILOT_ACTIVITIES) {
      await editor.change('interaction-template', model.id)
      expect(editor.value()).toEqual(model.interaction)
      expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(true)
      expect(editor.container.querySelector<HTMLTextAreaElement>('#interaction-hints')?.value).toBe(
        model.interaction.hints.join('\n'),
      )
    }
    expect(editor.container.querySelector('textarea[aria-label="JSON"]') === null).toBe(true)
  } finally {
    await editor.close()
  }
})

test('ordering authors can change the private order and use prerequisite checking', async () => {
  const initial = template('explicar-caminho')
  const editor = await mount(initial)
  try {
    await editor.change('interaction-ordering-mode', 'precedence')
    expect(editor.value().kind).toBe('ordering')
    expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(true)
    expect(
      evaluateActivityInteraction(editor.value(), {
        kind: 'ordering',
        order: ['comeco', 'trecho', 'viradas', 'chegada'],
      }).result,
    ).toBe('passed')
    expect(initial.solution).toEqual(template('explicar-caminho').solution)
    await editor.change('interaction-card-comeco', 'Comece pela posição inicial')
    expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(true)
  } finally {
    await editor.close()
  }
})

test('map editing updates the configuration and explains an impossible route', async () => {
  const editor = await mount(template('de-as-instrucoes'))
  try {
    const cell = editor.container.querySelector<HTMLButtonElement>(
      'button[aria-label="Coluna 1, linha 0, livre"]',
    )
    expect(cell !== null).toBe(true)
    await act(async () => cell?.click())
    const value = editor.value()
    if (value.kind !== 'grid_path') throw new Error('Modelo errado')
    expect(value.config.obstacles).toEqual([{ x: 1, y: 0 }])
    await editor.change('interaction-goal', 'shortest')
    expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(true)
    const up = [...editor.container.querySelectorAll('label')]
      .find((label) => label.textContent?.includes('↑ Cima'))
      ?.querySelector<HTMLInputElement>('input')
    await act(async () => up?.click())
    expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(false)
    expect(editor.container.querySelector('[role="alert"]')?.textContent).toContain('alcançável')
  } finally {
    await editor.close()
  }
})

test('pattern parameter edits regenerate examples with the same rule as assessment', async () => {
  const editor = await mount(template('maquina-instrucoes'))
  try {
    await editor.change('interaction-multiplier', '3')
    const value = editor.value()
    if (value.kind !== 'pattern') throw new Error('Modelo errado')
    expect(value.config.terms.map((term) => term.value)).toEqual(['12', '15', '18'])
    expect(ActivityInteractionDefinitionSchema.safeParse(value).success).toBe(true)
    expect(evaluateActivityInteraction(value, { kind: 'pattern', answer: '21' }).result).toBe(
      'passed',
    )
    expect(evaluateActivityInteraction(value, { kind: 'pattern', answer: '14' }).result).toBe(
      'not_yet',
    )
  } finally {
    await editor.close()
  }
})

test('read-only editing disables the complete native fieldset', async () => {
  const editor = await mount(template('de-as-instrucoes'), true)
  try {
    expect(editor.container.querySelector('fieldset')?.disabled).toBe(true)
  } finally {
    await editor.close()
  }
})
