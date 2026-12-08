import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityInteractionDefinition,
  ActivityInteractionDefinitionSchema,
} from '@sistemazero/core/activity-interactions'
import {
  ACTIVITY_PIECES_CATALOG,
  createActivityPiecesInteraction,
} from '@sistemazero/core/activity-pieces/editorial'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { ActivityPiecesEditor } = await import('../src/app/admin/bibliotecas/activity-pieces-editor')

type PiecesDefinition = Extract<ActivityInteractionDefinition, { kind: 'pieces' }>

async function mount(initial: PiecesDefinition = createActivityPiecesInteraction('katamino-5x3')) {
  const parsed = ActivityInteractionDefinitionSchema.parse({
    ...initial,
    hints: ['Observe os cantos.'],
  })
  if (parsed.kind !== 'pieces') throw new Error('Modelo de peças esperado')
  let value: PiecesDefinition = parsed
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    root.render(
      <ActivityPiecesEditor
        id="piece"
        value={value}
        disabled={false}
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
      const element = container.querySelector<HTMLSelectElement | HTMLTextAreaElement>(`#${id}`)
      if (!element) throw new Error(`Campo ausente: ${id}`)
      const prototype =
        element.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLTextAreaElement.prototype
      const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
      if (!setter) throw new Error('Setter ausente')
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

test('o editor oferece os quinze desafios, conserva dicas e permite editar a devolutiva', async () => {
  const editor = await mount()
  try {
    for (const item of ACTIVITY_PIECES_CATALOG) {
      await editor.change('piece-pieces-challenge', item.id)
      expect(editor.value().config.challenge.id).toBe(item.id)
      expect(editor.value().hints).toEqual(['Observe os cantos.'])
      expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(true)
    }
    await editor.change(
      'piece-pieces-explanation',
      'Você conferiu os cantos e reorganizou as peças.',
    )
    expect(editor.value().solution.explanation).toBe(
      'Você conferiu os cantos e reorganizou as peças.',
    )
  } finally {
    await editor.close()
  }
})

test('a posição inicial é editável sem alterar a referência privada', async () => {
  const editor = await mount()
  try {
    const reference = structuredClone(editor.value().solution)
    const before = structuredClone(editor.value().config.initialArrangement)
    const details = editor.container.querySelector('details')
    if (!details) throw new Error('Editor de posição ausente')
    await act(async () => {
      details.open = true
      details.dispatchEvent(new Event('toggle'))
    })
    const first = editor.value().config.challenge.pecas[0]
    const button = (text: string) =>
      [...editor.container.querySelectorAll<HTMLButtonElement>('button')].find(
        (entry) => entry.textContent === text,
      )
    if (!first) throw new Error('Peça ausente')
    await act(async () => button(first.nome)?.click())
    await act(async () => button('Direita')?.click())
    expect(editor.value().config.initialArrangement.poses[first.id]?.x).toBe(
      (before.poses[first.id]?.x ?? 0) + 1,
    )
    expect(editor.value().solution).toEqual(reference)
    expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(true)
  } finally {
    await editor.close()
  }
})

test('início resolvido avisa sobre a publicação e conserva o rascunho editável', async () => {
  const initial = createActivityPiecesInteraction('katamino-5x3')
  const editor = await mount({
    ...initial,
    config: { ...initial.config, initialArrangement: initial.solution.referenceArrangement },
  })
  try {
    expect(editor.container.querySelector('details')?.open).toBe(false)
    expect(editor.container.querySelector('[role="alert"]')?.textContent).toContain(
      'antes de gerar a prévia para publicação',
    )
    expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(true)
  } finally {
    await editor.close()
  }
})
