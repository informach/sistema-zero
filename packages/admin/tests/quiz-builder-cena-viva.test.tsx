import { describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { validatePredictionQuiz } from '@sistemazero/core/learning'
import type { QuizValue } from '../src/lib/lesson-block-form'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { QuizBuilder } = await import(
  '../src/app/admin/membros/cursos/[courseId]/aulas/[lessonId]/quiz-builder'
)

/**
 * A Cena Viva no construtor de quiz (Explorador, 11/12/2026): escolher a cena monta o palco
 * inicial, o editor do palco muda o bloco e trocar para outra cena tira o palco.
 */
const BASE: QuizValue = {
  passingScore: 100,
  questions: [
    {
      id: 'q1',
      prompt: 'Antes de rodar: o que o gato vai fazer?',
      choices: [
        { id: 'a', label: 'Anda 1 casa' },
        { id: 'b', label: 'Anda 3 casas' },
      ],
      correctChoiceIds: ['b'],
    },
  ],
}

async function montar(inicial: QuizValue) {
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  let atual = inicial
  const desenhar = () =>
    root.render(
      <QuizBuilder
        value={atual}
        onChange={(proximo) => {
          atual = proximo
          desenhar()
        }}
      />,
    )
  await act(async () => desenhar())
  return {
    host,
    valor: () => atual,
    async escolher(id: string, valor: string) {
      const select = host.querySelector<HTMLSelectElement>(`#${CSS.escape(id)}`)
      if (!select) throw Error(`Seletor ausente: ${id}`)
      await act(async () => {
        select.value = valor
        select.dispatchEvent(new Event('change', { bubbles: true }))
      })
    },
    async fechar() {
      await act(async () => root.unmount())
      host.remove()
    },
  }
}

describe('o construtor de quiz com a Cena Viva', () => {
  test('escolher a Cena Viva monta o palco inicial, que a régua do core aceita', async () => {
    const ui = await montar(BASE)
    try {
      const opcao = [...ui.host.querySelectorAll('#prediction-q1 option')].find(
        (o) => (o as HTMLOptionElement).value === 'cena-viva',
      )
      expect(opcao?.textContent).toBe('Cena Viva: o palco parado antes de rodar')
      expect(ui.host.querySelector('[data-sz-cena-viva-editor]') === null).toBe(true)
      await ui.escolher('prediction-q1', 'cena-viva')
      const q = ui.valor().questions[0]
      expect(q?.predictionScene).toBe('cena-viva')
      expect(q?.predictionStage).toEqual({
        cenario: 'praia',
        elenco: [{ quem: 'gato', coluna: 1, linha: 2 }],
      })
      expect(validatePredictionQuiz(ui.valor().questions)).toBeNull()
      expect(ui.host.querySelector('[data-sz-cena-viva-editor]') !== null).toBe(true)
      // A prévia é a imagem que a criança vê.
      expect(
        ui.host.querySelector('[data-sz-cena-viva-editor] img')?.getAttribute('alt') ?? '',
      ).toContain('o gato na coluna 2, linha 3')
    } finally {
      await ui.fechar()
    }
  })

  test('o editor muda cenário, casa e placar; trocar de cena tira o palco', async () => {
    const ui = await montar(BASE)
    try {
      await ui.escolher('prediction-q1', 'cena-viva')
      await ui.escolher('prediction-stage-q1-cenario', 'noite')
      await ui.escolher('prediction-stage-q1-coluna-0', '4')
      await ui.escolher('prediction-stage-q1-estrelas', '2')
      expect(ui.valor().questions[0]?.predictionStage).toEqual({
        cenario: 'noite',
        elenco: [{ quem: 'gato', coluna: 4, linha: 2 }],
        estrelas: 2,
      })
      await ui.escolher('prediction-stage-q1-estrelas', '')
      expect(ui.valor().questions[0]?.predictionStage).not.toHaveProperty('estrelas')
      await ui.escolher('prediction-stage-q1-luz', 'apagada')
      expect(ui.valor().questions[0]?.predictionStage?.escuro).toBe(true)
      await ui.escolher('prediction-stage-q1-luz', 'acesa')
      expect(ui.valor().questions[0]?.predictionStage).not.toHaveProperty('escuro')
      await ui.escolher('prediction-q1', 'garden-touch')
      expect(ui.valor().questions[0]?.predictionStage).toBeUndefined()
      expect(validatePredictionQuiz(ui.valor().questions)).toBeNull()
      expect(ui.host.querySelector('[data-sz-cena-viva-editor]') === null).toBe(true)
    } finally {
      await ui.fechar()
    }
  })

  test('pôr personagem usa uma casa livre; duas figuras na mesma casa ganham o aviso', async () => {
    const ui = await montar(BASE)
    try {
      await ui.escolher('prediction-q1', 'cena-viva')
      const por = [...ui.host.querySelectorAll('button')].find((b) =>
        b.textContent?.includes('Pôr personagem'),
      )
      await act(async () => por?.click())
      const elenco = ui.valor().questions[0]?.predictionStage?.elenco ?? []
      expect(elenco).toEqual([
        { quem: 'gato', coluna: 1, linha: 2 },
        { quem: 'peixe', coluna: 0, linha: 2 },
      ])
      await ui.escolher('prediction-stage-q1-coluna-1', '1')
      expect(validatePredictionQuiz(ui.valor().questions)).toContain('Monte o palco da Cena Viva')
      const aviso = [...ui.host.querySelectorAll('[role="alert"]')].map((a) => a.textContent)
      expect(aviso).toContain('Duas figuras na mesma casa: mude a coluna ou a linha de uma delas.')
    } finally {
      await ui.fechar()
    }
  })
})
