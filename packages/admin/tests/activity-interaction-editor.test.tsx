import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityInteractionDefinition,
  ActivityInteractionDefinitionSchema,
} from '@sistemazero/core/activity-interactions'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import { MISSAO_SABER_PILOT_ACTIVITIES } from '@sistemazero/core/activity-interactions/pilot'
import { ACTIVITY_QUESTION_TEMPLATES } from '../src/app/admin/bibliotecas/activity-question-templates'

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

test('new question formats have editable native fields and valid starting points', async () => {
  const editor = await mount(template('explicar-caminho'))
  try {
    for (const kind of ['choice', 'numeric', 'justification'] as const) {
      await editor.change('interaction-kind', kind)
      expect(editor.value()).toEqual(ACTIVITY_QUESTION_TEMPLATES[kind])
      expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(true)
    }
    await editor.change('interaction-sample-response', '')
    const explanation = editor.value()
    if (explanation.kind !== 'justification') throw new Error('Formato errado')
    expect(explanation.solution.sampleResponse).toBeUndefined()
    expect(ActivityInteractionDefinitionSchema.safeParse(explanation).success).toBe(true)
    await editor.change('interaction-rubric', 'Explica sua estratégia.\nConfere o resultado.')
    expect(editor.value().solution).toMatchObject({
      rubric: ['Explica sua estratégia.', 'Confere o resultado.'],
    })
  } finally {
    await editor.close()
  }
})

test('choice edits preserve identities and give feedback to the formerly correct choice', async () => {
  const editor = await mount(ACTIVITY_QUESTION_TEMPLATES.choice)
  try {
    await editor.change('interaction-correct-choice', 'sete')
    await editor.change('interaction-option-sete', 'Resposta revisada pela autora')
    const value = editor.value()
    if (value.kind !== 'choice') throw new Error('Formato errado')
    expect(value.config.choices[0]?.id).toBe('sete')
    expect(value.solution.feedbackByChoiceId.doze).toContain('Confira')
    expect(value.solution.feedbackByChoiceId.sete).toBeUndefined()
    expect(ActivityInteractionDefinitionSchema.safeParse(value).success).toBe(true)
  } finally {
    await editor.close()
  }
})

test('numeric authoring preserves decimal tolerance, units and targeted feedback', async () => {
  const editor = await mount(ACTIVITY_QUESTION_TEMPLATES.numeric)
  try {
    await editor.change('interaction-numeric-value', '2.5')
    await editor.change('interaction-numeric-tolerance', '0.01')
    await editor.change('interaction-numeric-unit', 'cm')
    await editor.change('interaction-unit-aliases', 'centímetro\ncentímetros')
    const value = editor.value()
    expect(ActivityInteractionDefinitionSchema.safeParse(value).success).toBe(true)
    expect(
      evaluateActivityInteraction(value, { kind: 'numeric', answer: '2,5 centímetros' }).result,
    ).toBe('passed')
    expect(
      evaluateActivityInteraction(value, { kind: 'numeric', answer: '6 cm' }).feedback,
    ).toContain('dividida')
  } finally {
    await editor.close()
  }
})

test('figures can be created and edited without JSON; invalid coordinates block the draft schema', async () => {
  const editor = await mount(ACTIVITY_QUESTION_TEMPLATES.numeric)
  try {
    await editor.change('interaction-figure-kind', 'graph')
    await editor.change('interaction-figure-series-0-points', '0; 1\n1,5; 3\n4; 4')
    expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(true)
    expect(editor.container.querySelectorAll('svg[role="img"]').length).toBe(1)
    await editor.change('interaction-figure-series-0-points', '0; 1\n6; 3')
    expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(false)
    expect(editor.container.textContent).toContain('Revise a figura')
    await editor.change('interaction-figure-kind', 'nets')
    expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(true)
    expect(editor.container.textContent).toContain('Ler os arranjos em texto')
    await editor.change('interaction-figure-kind', 'none')
    expect(editor.value().figure).toBeUndefined()
  } finally {
    await editor.close()
  }
})

test('editing an imported illustration preserves its geometry and representation tools', async () => {
  const base = template('explicar-caminho')
  const figure = {
    kind: 'illustration' as const,
    title: 'Uma fila',
    description: 'Duas peças alinhadas numa única fila.',
    width: 800,
    height: 440,
    elements: [
      {
        shape: 'circle' as const,
        center: [150, 220] as const,
        radius: 25,
        color: 'teal' as const,
        outline: false,
      },
      {
        shape: 'circle' as const,
        center: [250, 220] as const,
        radius: 25,
        color: 'teal' as const,
        outline: false,
      },
    ],
  }
  const editor = await mount({ ...base, figure, representationTools: 'math-board' })
  try {
    await editor.change('interaction-figure-kind', 'illustration')
    await editor.change('interaction-figure-title', 'Compare a fila')
    expect(editor.value().figure).toEqual({ ...figure, title: 'Compare a fila' })
    expect(editor.value().representationTools).toBe('math-board')
    expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(true)
  } finally {
    await editor.close()
  }
})

// Cada cenário monta o seletor nativo com as rodadas de todas as faixas.
// Mesmo orçamento dos cenários do Avançado e do Explorador no DOM de teste.
test('jogo da Faísca: tipo próprio, as 39 rodadas prontas e o Jogar aqui com o avaliador', async () => {
  const { FAISCA_BASICO_ACTIVITIES } = await import('@sistemazero/core/activity-games/catalog')
  const editor = await mount(template('explicar-caminho'))
  try {
    await editor.change('interaction-kind', 'faisca_game')
    expect(editor.value().kind).toBe('faisca_game')
    expect(ActivityInteractionDefinitionSchema.safeParse(editor.value()).success).toBe(true)
    for (const activity of FAISCA_BASICO_ACTIVITIES)
      for (const [index, round] of activity.rounds.entries()) {
        await editor.change('interaction-faisca-round', `${activity.number}-${index + 1}`)
        const value = editor.value()
        expect(
          editor.container.querySelector<HTMLSelectElement>('#interaction-faisca-round')?.value,
        ).toBe('')
        expect(value).toMatchObject({
          kind: 'faisca_game',
          prompt: round.prompt,
          config: round.config,
          solution: round.solution,
        })
        expect(ActivityInteractionDefinitionSchema.safeParse(value).success).toBe(true)
      }
    // Números editáveis nas brincadeiras de contar; a resposta fora das cartas é recusada.
    await editor.change('interaction-faisca-round', '13-1')
    const cubos = editor.value()
    if (cubos.kind !== 'faisca_game' || cubos.solution.mechanic !== 'cubos3d')
      throw new Error('rodada de cubos esperada')
    const answer = cubos.solution.answer
    const wrong = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find(
      (n) => cubos.config.mechanic === 'cubos3d' && !(cubos.config.options ?? []).includes(n),
    )
    await editor.change('interaction-cubos-answer', String(wrong))
    expect(editor.container.querySelector('[role="alert"]')).not.toBeNull()
    await editor.change('interaction-cubos-answer', String(answer))
    expect(editor.container.querySelector('[role="alert"]')).toBeNull()
    // Jogar aqui: escolher a carta certa e conferir com o avaliador do servidor.
    const details = [...editor.container.querySelectorAll('details')].find((item) =>
      item.textContent?.includes('Jogar aqui e conferir'),
    )
    if (!details) throw new Error('Jogar aqui ausente')
    await act(async () => {
      details.open = true
      details.dispatchEvent(new Event('toggle'))
    })
    const card = details.querySelector<HTMLButtonElement>(`button[aria-label="${answer}"]`)
    if (!card) throw new Error('carta da resposta ausente')
    await act(async () => card.click())
    const check = [...details.querySelectorAll('button')].find((b) => b.textContent === 'Conferir')
    await act(async () => check?.click())
    expect(details.querySelector('[role="status"]')?.textContent).toContain('Acertou.')
  } finally {
    await editor.close()
  }
}, 30_000)

async function click(container: HTMLElement, id: string) {
  const element = container.querySelector<HTMLInputElement>(`#${id}`)
  if (!element) throw new Error(`Campo ausente: ${id}`)
  await act(async () => element.click())
}

function faiscaValid(value: ActivityInteractionDefinition) {
  if (value.kind !== 'faisca_game') return false
  return ActivityInteractionDefinitionSchema.safeParse(value).success
}

test('jogo da Faísca: os modelos das quatro brincadeiras novas do Intermediário valem', async () => {
  const { FaiscaGameConfigSchema, faiscaGameSolutionIssue } = await import(
    '@sistemazero/core/activity-games'
  )
  const editor = await mount(template('explicar-caminho'))
  try {
    await editor.change('interaction-kind', 'faisca_game')
    for (const mechanic of ['espelho', 'roda', 'casas', 'combinacoes'] as const) {
      await editor.change('interaction-faisca-round', `novo-${mechanic}`)
      const value = editor.value()
      if (value.kind !== 'faisca_game') throw new Error('jogo da Faísca esperado')
      expect(value.config.mechanic).toBe(mechanic)
      expect(FaiscaGameConfigSchema.safeParse(value.config).success).toBe(true)
      expect(faiscaGameSolutionIssue(value.config, value.solution)).toBeNull()
      expect(faiscaValid(value)).toBe(true)
      expect(editor.container.querySelector('[role="alert"]')).toBeNull()
    }
  } finally {
    await editor.close()
  }
}, 30_000)

test('jogo da Faísca: o cartão de desafio liga, fica válido depois de preenchido e desliga', async () => {
  const editor = await mount(template('explicar-caminho'))
  try {
    await editor.change('interaction-kind', 'faisca_game')
    // Roda: começa na segunda (1) e anda 2 dias: quarta (3).
    await editor.change('interaction-faisca-round', 'novo-roda')
    const before = editor.value()
    await click(editor.container, 'interaction-card')
    const on = editor.value()
    if (on.kind !== 'faisca_game') throw new Error('jogo da Faísca esperado')
    expect(on.config.card?.options).toHaveLength(5)
    expect(on.solution.card?.reasons).toHaveLength(5)
    // Cartas de bolinhas não apontam um dia: ainda não vale.
    expect(faiscaValid(on)).toBe(false)
    expect(editor.container.querySelector('[role="alert"]')).not.toBeNull()
    for (const index of [0, 1, 2, 3, 4])
      await editor.change(`interaction-card-option-${index}-kind`, 'dia')
    await editor.change('interaction-card-option-4-day', '6')
    await click(editor.container, 'interaction-card-answer-D')
    for (const index of [0, 1, 2, 4])
      await editor.change(`interaction-card-reason-${index}`, 'Conte de novo a partir de segunda.')
    const filled = editor.value()
    if (filled.kind !== 'faisca_game') throw new Error('jogo da Faísca esperado')
    expect(
      filled.config.card?.options.map((option) => option.kind === 'dia' && option.day),
    ).toEqual([0, 1, 2, 3, 6])
    expect(filled.solution.card?.answer).toBe(3)
    expect(faiscaValid(filled)).toBe(true)
    expect(editor.container.querySelector('[role="alert"]')).toBeNull()
    // A alternativa certa pode ficar sem porquê; uma errada sem porquê é recusada.
    await editor.change('interaction-card-reason-0', '')
    expect(faiscaValid(editor.value())).toBe(false)
    await editor.change('interaction-card-reason-0', 'Domingo é antes de segunda.')
    // Desligar tira o cartão das duas metades: volta ao que era.
    await click(editor.container, 'interaction-card')
    const off = editor.value()
    if (off.kind !== 'faisca_game') throw new Error('jogo da Faísca esperado')
    expect('card' in off.config).toBe(false)
    expect('card' in off.solution).toBe(false)
    expect(editor.value()).toEqual(before)
  } finally {
    await editor.close()
  }
}, 30_000)

test('jogo da Faísca: seção opcional desligada some da configuração', async () => {
  const { FAISCA_BASICO_ACTIVITIES } = await import('@sistemazero/core/activity-games/catalog')
  const key = (mechanic: string) => {
    for (const activity of FAISCA_BASICO_ACTIVITIES)
      for (const [index, round] of activity.rounds.entries())
        if (round.config.mechanic === mechanic) return `${activity.number}-${index + 1}`
    throw new Error(`rodada ausente: ${mechanic}`)
  }
  const editor = await mount(template('explicar-caminho'))
  try {
    await editor.change('interaction-kind', 'faisca_game')
    // Balança com melancias: liga melons + cesta (e tira o limite de passadas).
    await editor.change('interaction-faisca-round', key('balanca'))
    const balanca = editor.value()
    await click(editor.container, 'interaction-balanca-melons')
    const melons = editor.value()
    if (melons.kind !== 'faisca_game' || melons.config.mechanic !== 'balanca')
      throw new Error('balança esperada')
    expect(melons.config.melons).toEqual({ count: 1, weight: 3 })
    expect(melons.config.basket).toBe(6)
    expect('maxMoves' in melons.config).toBe(false)
    await click(editor.container, 'interaction-balanca-melons')
    const back = editor.value()
    if (back.kind !== 'faisca_game') throw new Error('jogo da Faísca esperado')
    expect('melons' in back.config).toBe(false)
    expect('basket' in back.config).toBe(false)
    if (balanca.kind === 'faisca_game' && !('maxMoves' in balanca.config))
      expect(back).toEqual(balanca)
    // Cubos com caixa a completar: liga e desliga sem deixar rastro.
    await editor.change('interaction-faisca-round', key('cubos3d'))
    const cubos = editor.value()
    await click(editor.container, 'interaction-cubos-target')
    const target = editor.value()
    if (target.kind !== 'faisca_game' || target.config.mechanic !== 'cubos3d')
      throw new Error('cubos esperados')
    expect(target.config.target).toEqual([2, 2, 2])
    await click(editor.container, 'interaction-cubos-target')
    expect(editor.value()).toEqual(cubos)
    // Caminho: paradas obrigatórias ligam e desligam.
    await editor.change('interaction-faisca-round', key('caminho'))
    const caminho = editor.value()
    await click(editor.container, 'interaction-caminho-waypoints')
    const withStops = editor.value()
    if (withStops.kind !== 'faisca_game' || withStops.config.mechanic !== 'caminho')
      throw new Error('caminho esperado')
    expect(withStops.config.waypoints).toHaveLength(1)
    await click(editor.container, 'interaction-caminho-waypoints')
    expect(editor.value()).toEqual(caminho)
  } finally {
    await editor.close()
  }
}, 30_000)

test('jogo da Faísca: as 39 rodadas do Avançado carregam, valem e o cartão confere em Jogar aqui', async () => {
  const { FAISCA_AVANCADO_ACTIVITIES } = await import(
    '@sistemazero/core/activity-games/catalog-avancado'
  )
  const editor = await mount(template('explicar-caminho'))
  try {
    await editor.change('interaction-kind', 'faisca_game')
    for (const activity of FAISCA_AVANCADO_ACTIVITIES)
      for (const [index, round] of activity.rounds.entries()) {
        await editor.change('interaction-faisca-round', `av-${activity.number}-${index + 1}`)
        const value = editor.value()
        expect(value).toMatchObject({
          kind: 'faisca_game',
          prompt: round.prompt,
          config: round.config,
          solution: round.solution,
        })
        expect(faiscaValid(value)).toBe(true)
        // O desenho e as regras do Avançado vêm da rodada pronta: o aviso aparece. A pergunta de três
        // cartas é a mesma brincadeira em todos os níveis.
        if (round.config.mechanic !== 'pergunta')
          expect(editor.container.textContent).toContain('Brincadeira do Avançado')
      }
    // Cartão do jogo 1 (carros de três): a errada explica, a certa passa.
    const first = FAISCA_AVANCADO_ACTIVITIES[0]?.rounds[2]
    if (!first?.solution.card) throw new Error('cartão do jogo 1 ausente')
    await editor.change('interaction-faisca-round', 'av-1-3')
    const details = [...editor.container.querySelectorAll('details')].find((item) =>
      item.textContent?.includes('Jogar aqui e conferir'),
    )
    if (!details) throw new Error('Jogar aqui ausente')
    await act(async () => {
      details.open = true
      details.dispatchEvent(new Event('toggle'))
    })
    const conferir = () =>
      [...details.querySelectorAll('button')].find((b) => b.textContent === 'Conferir')
    const wrong = first.solution.card.answer === 0 ? 1 : 0
    await editor.change('interaction-try-choice', String(wrong))
    await act(async () => conferir()?.click())
    expect(details.querySelector('[role="status"]')?.textContent).toContain('Ainda não.')
    expect(details.querySelector('[role="status"]')?.textContent).toContain(
      first.solution.card.reasons[wrong] ?? '',
    )
    await editor.change('interaction-try-choice', String(first.solution.card.answer))
    await act(async () => conferir()?.click())
    expect(details.querySelector('[role="status"]')?.textContent).toContain('Acertou.')
  } finally {
    await editor.close()
  }
}, 30_000)

test('jogo do Explorador: as rodadas prontas do catálogo carregam, valem e o cartão aceita formas e setas', async () => {
  const { EXPLORADOR_BASICO_ACTIVITIES } = await import(
    '@sistemazero/core/activity-games/catalog-explorador'
  )
  const { FAISCA_BASICO_ACTIVITIES } = await import('@sistemazero/core/activity-games/catalog')
  const { cardKindsFor } = await import(
    '../src/app/admin/bibliotecas/activity-faisca-game-intermediario'
  )
  const editor = await mount(template('explicar-caminho'))
  try {
    await editor.change('interaction-kind', 'faisca_game')
    // Um tipo só para os dois perfis.
    expect(
      editor.container.querySelector('#interaction-kind option[value="faisca_game"]')?.textContent,
    ).toBe('Jogo (Faísca e Explorador)')
    const grupos = [
      ...editor.container.querySelectorAll<HTMLOptGroupElement>(
        '#interaction-faisca-round optgroup',
      ),
    ].filter(
      (grupo) =>
        grupo.label.startsWith('Explorador ') &&
        !grupo.label.startsWith('Explorador Intermediário') &&
        !grupo.label.startsWith('Explorador Avançado'),
    )
    expect(grupos.map((grupo) => grupo.label)).toEqual(
      EXPLORADOR_BASICO_ACTIVITIES.map(
        (activity) => `Explorador ${activity.number}. ${activity.title}`,
      ),
    )
    let rodadas = 0
    for (const activity of EXPLORADOR_BASICO_ACTIVITIES)
      for (const [index, round] of activity.rounds.entries()) {
        await editor.change('interaction-faisca-round', `ex-${activity.number}-${index + 1}`)
        const value = editor.value()
        expect(value).toMatchObject({
          kind: 'faisca_game',
          prompt: round.prompt,
          config: round.config,
          solution: round.solution,
        })
        expect(faiscaValid(value)).toBe(true)
        // O brinquedo vem da rodada pronta: o aviso do Explorador aparece.
        expect(editor.container.textContent).toContain('Brincadeira do Explorador')
        if (value.kind !== 'faisca_game') throw new Error('jogo esperado')
        expect(cardKindsFor(value.config)).toEqual([
          'numero',
          'forma',
          'seta',
          'dia',
          'peca',
          'figura',
          'folha',
          'caixa',
          'bota',
          'texto',
        ])
        rodadas++
      }
    expect(rodadas).toBe(EXPLORADOR_BASICO_ACTIVITIES.length * 3)
    // Na Faísca, formas e setas continuam fora do cartão.
    const ninhos = FAISCA_BASICO_ACTIVITIES[0]?.rounds[0]?.config
    if (!ninhos) throw new Error('rodada da Faísca ausente')
    expect(cardKindsFor(ninhos)).not.toContain('forma')
    expect(cardKindsFor(ninhos)).not.toContain('seta')
  } finally {
    await editor.close()
  }
  // 96 rodadas abertas uma a uma no editor: passa dos 5 s de costume.
}, 30_000)

test('jogo do Explorador Intermediário: as 96 rodadas prontas do catálogo carregam e valem', async () => {
  const { EXPLORADOR_INTERMEDIARIO_ACTIVITIES } = await import(
    '@sistemazero/core/activity-games/catalog-explorador-intermediario'
  )
  const editor = await mount(template('explicar-caminho'))
  try {
    await editor.change('interaction-kind', 'faisca_game')
    const grupos = [
      ...editor.container.querySelectorAll<HTMLOptGroupElement>(
        '#interaction-faisca-round optgroup',
      ),
    ].filter((grupo) => grupo.label.startsWith('Explorador Intermediário'))
    expect(grupos.map((grupo) => grupo.label)).toEqual(
      EXPLORADOR_INTERMEDIARIO_ACTIVITIES.map(
        (activity) => `Explorador Intermediário ${activity.number}. ${activity.title}`,
      ),
    )
    let rodadas = 0
    for (const activity of EXPLORADOR_INTERMEDIARIO_ACTIVITIES)
      for (const [index, round] of activity.rounds.entries()) {
        await editor.change('interaction-faisca-round', `exi-${activity.number}-${index + 1}`)
        const value = editor.value()
        expect(value).toMatchObject({
          kind: 'faisca_game',
          prompt: round.prompt,
          config: round.config,
          solution: round.solution,
        })
        expect(faiscaValid(value)).toBe(true)
        expect(editor.container.textContent).toContain('Brincadeira do Explorador')
        rodadas++
      }
    expect(rodadas).toBe(96)
  } finally {
    await editor.close()
  }
  // 96 rodadas abertas uma a uma no editor: passa dos 5 s de costume.
}, 30_000)

test('jogo do Explorador Avançado: as 96 rodadas prontas do catálogo carregam e valem', async () => {
  const { EXPLORADOR_AVANCADO_ACTIVITIES } = await import(
    '@sistemazero/core/activity-games/catalog-explorador-avancado'
  )
  const editor = await mount(template('explicar-caminho'))
  try {
    await editor.change('interaction-kind', 'faisca_game')
    const grupos = [
      ...editor.container.querySelectorAll<HTMLOptGroupElement>(
        '#interaction-faisca-round optgroup',
      ),
    ].filter((grupo) => grupo.label.startsWith('Explorador Avançado'))
    expect(grupos.map((grupo) => grupo.label)).toEqual(
      EXPLORADOR_AVANCADO_ACTIVITIES.map(
        (activity) => `Explorador Avançado ${activity.number}. ${activity.title}`,
      ),
    )
    let rodadas = 0
    for (const activity of EXPLORADOR_AVANCADO_ACTIVITIES)
      for (const [index, round] of activity.rounds.entries()) {
        await editor.change('interaction-faisca-round', `exa-${activity.number}-${index + 1}`)
        const value = editor.value()
        expect(value).toMatchObject({
          kind: 'faisca_game',
          prompt: round.prompt,
          config: round.config,
          solution: round.solution,
        })
        expect(faiscaValid(value)).toBe(true)
        expect(editor.container.textContent).toContain('Brincadeira do Explorador')
        rodadas++
      }
    expect(rodadas).toBe(96)
  } finally {
    await editor.close()
  }
  // 96 rodadas abertas uma a uma no editor: passa dos 5 s de costume.
}, 30_000)
