import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { PedagogicalClassification } from '@sistemazero/core/learning-difficulty'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { PedagogicalClassificationsEditor } = await import(
  '../src/components/admin/pedagogical-classifications-editor'
)

afterEach(() => {
  document.body.innerHTML = ''
})

async function mount(
  options: { allowRange?: boolean; disabled?: boolean; value?: PedagogicalClassification[] } = {},
) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let value = options.value ?? []
  const render = () =>
    root.render(
      <PedagogicalClassificationsEditor
        value={value}
        allowRange={options.allowRange}
        disabled={options.disabled ?? false}
        onChange={(next) => {
          value = next
          render()
        }}
      />,
    )
  await act(async () => render())
  const button = (text: string) =>
    [...container.querySelectorAll<HTMLButtonElement>('button')].find(
      (item) => item.textContent === text,
    )!
  const field = (label: string) => {
    const controlId = [...container.querySelectorAll<HTMLLabelElement>('label')].find(
      (item) => item.textContent === label,
    )?.htmlFor
    return controlId
      ? (document.getElementById(controlId) as
          | HTMLSelectElement
          | HTMLInputElement
          | HTMLTextAreaElement)
      : null
  }
  const fill = async (label: string, text: string) => {
    const control = field(label)!
    const proto =
      control.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : control.tagName === 'TEXTAREA'
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype
    await act(async () => {
      Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(control, text)
      control.dispatchEvent(
        new Event(control.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }),
      )
    })
  }
  return {
    container,
    button,
    field,
    fill,
    value: () => value,
    close: () => act(async () => root.unmount()),
  }
}

describe('classificação explícita de dificuldade', () => {
  test('pendente permanece sem faixa e dificuldade até uma decisão da autoria', async () => {
    const ui = await mount()
    try {
      expect(ui.container.textContent).toContain('A revisar')
      await act(async () => ui.button('Acrescentar classificação').click())
      expect(ui.field('Faixa de referência')?.value).toBe('')
      expect(ui.field('Dificuldade')?.value).toBe('')
      await act(async () => ui.button('Acrescentar ao formulário').click())
      expect(ui.value()).toEqual([])
      expect(ui.container.querySelector('[role="alert"]') !== null).toBe(true)
    } finally {
      await ui.close()
    }
  })

  test('curso conserva intervalo, tema e apoios; a proposta não se torna revisada ao preencher', async () => {
    const ui = await mount({ allowRange: true })
    try {
      await act(async () => ui.button('Acrescentar classificação').click())
      await ui.fill('Faixa de referência', 'explorador')
      await ui.fill('Tema desta classificação', 'Sequências')
      await ui.fill('Dificuldade de entrada', 'basic')
      await ui.fill('Dificuldade alcançada no percurso principal', 'intermediate')
      await ui.fill('Objetivo de aprendizagem', 'Prever e testar a ordem das ações.')
      await ui.fill(
        'Por que esta dificuldade nesta faixa?',
        'Combina relações já apresentadas e pede ajustar uma previsão.',
      )
      await ui.fill('Conhecimentos necessários (um por linha)', 'Reconhecer as ações dos cartões.')
      await ui.fill('Apoios disponíveis (um por linha)', 'Leitura acompanhada.\nCartões visuais.')
      await act(async () => ui.button('Acrescentar ao formulário').click())
      const saved = ui.value()[0]
      expect(saved?.ageBand).toBe('explorador')
      expect(saved?.difficulty).toEqual({ from: 'basic', to: 'intermediate' })
      expect(saved?.status).toBe('proposed')
      expect(saved?.supports).toEqual(['Leitura acompanhada.', 'Cartões visuais.'])
      expect(ui.container.textContent).toContain('Proposta · a revisar')
      await act(async () => ui.button('Editar classificação').click())
      await ui.fill('Estado da revisão', 'reviewed')
      await act(async () => ui.button('Aplicar ao formulário').click())
      expect(ui.value()[0]).toEqual({ ...saved!, status: 'reviewed' })
    } finally {
      await ui.close()
    }
  })

  test('equipe de leitura não acrescenta classificação', async () => {
    const ui = await mount({ disabled: true })
    try {
      expect(ui.button('Acrescentar classificação').disabled).toBe(true)
      await act(async () => ui.button('Acrescentar classificação').click())
      expect(ui.field('Faixa de referência')).toBeNull()
      expect(ui.value()).toEqual([])
    } finally {
      await ui.close()
    }
  })
})
