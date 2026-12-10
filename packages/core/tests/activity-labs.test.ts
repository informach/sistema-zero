import { describe, expect, test } from 'bun:test'
import {
  ActivityInteractionDefinitionSchema,
  LearnerActivityInteractionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import { evaluateActivityInteraction } from '../src/activity-interactions/evaluate'
import { ACTIVITY_LAB_CATALOG, ACTIVITY_LAB_SOURCE_COMMIT } from '../src/activity-labs/catalog'
import { countCases } from '../src/activity-labs/client/reasoning/combinatorics'
import { getActivityLabClient } from '../src/activity-labs/client/registry'
import { createActivityLabInteraction } from '../src/activity-labs/editorial'
import { getActivityLabEngine } from '../src/activity-labs/engine/registry'
import { evaluateActivityLab } from '../src/activity-labs/evaluate'
import {
  ActivityLabConfigSchema,
  ActivityLabLaunchSchema,
  type ActivityLabState,
  createActivityLabState,
  isActivityLabAnswered,
  parseActivityLabState,
} from '../src/activity-labs/schemas'
import {
  ActivityLabToolStateSchema,
  parseActivityLabToolState,
} from '../src/activity-labs/state-value'

function counting() {
  return createActivityLabInteraction({
    family: 'L01',
    mode: 'agrupar-e-contar',
    grade: 2,
    variant: 0,
  })
}

function completeCounting(): ActivityLabState {
  return {
    ...createActivityLabState(counting().config),
    stage: 'transfer',
    prediction: 'Acho que vão sobrar fichas.',
    observation: 'Formei grupos de quatro.',
    explanation: 'Contei cada grupo uma vez e deixei a sobra de lado.',
    answer: '4',
    transferAnswer: '5',
  }
}

describe('laboratórios integrados ao contrato de atividades', () => {
  test('preserva as 19 famílias e os 379 modos, com dois casos válidos em todos os anos aceitos', () => {
    expect(ACTIVITY_LAB_CATALOG).toHaveLength(19)
    expect(ACTIVITY_LAB_CATALOG.reduce((sum, family) => sum + family.modes.length, 0)).toBe(379)
    let contexts = 0
    for (const family of ACTIVITY_LAB_CATALOG) {
      const ids = family.modes.map((mode) => mode.id).sort()
      expect(new Set(ids).size).toBe(ids.length)
      expect([...getActivityLabEngine(family.family).modes].sort()).toEqual(ids)
      expect([...getActivityLabClient(family.family).modes].sort()).toEqual(ids)
      for (const mode of family.modes) {
        for (const grade of mode.grades) {
          for (const variant of [0, 1] as const) {
            const definition = createActivityLabInteraction({
              family: family.family,
              mode: mode.id,
              grade,
              variant,
            })
            const state = createActivityLabState(definition.config)
            const restored = parseActivityLabState(
              definition.config,
              JSON.parse(JSON.stringify(state)),
            )
            expect(restored).toEqual(state)
            expect(definition.provenance.commit).toBe(ACTIVITY_LAB_SOURCE_COMMIT)
            expect(definition.config.transfer.launch.variant).not.toBe(variant)
            expect({
              prompt: definition.config.activity.prompt,
              state: definition.config.initialState,
            }).not.toEqual({
              prompt: definition.config.transfer.activity.prompt,
              state: definition.config.transfer.initialState,
            })
            const publicDefinition = toLearnerActivityInteraction(definition)
            expect(LearnerActivityInteractionSchema.safeParse(publicDefinition).success).toBe(true)
            expect(Object.hasOwn(publicDefinition, 'solution')).toBe(false)
            expect(JSON.stringify(publicDefinition)).not.toContain('"rubric"')
            expect(isActivityLabAnswered(definition.config, restored)).toBe(false)
            contexts++
          }
        }
      }
    }
    expect(contexts).toBe(8_314)
  }, 15_000)

  test('rejeita modo, ano, versão e combinação de casos que não pertencem à revisão', () => {
    const definition = counting()
    expect(ActivityInteractionDefinitionSchema.safeParse(definition).success).toBe(true)
    expect(
      ActivityLabLaunchSchema.safeParse({ ...definition.config.launch, mode: 'nao-existe' })
        .success,
    ).toBe(false)
    expect(
      ActivityLabLaunchSchema.safeParse({ ...definition.config.launch, family: 'L20' }).success,
    ).toBe(false)
    expect(
      ActivityLabLaunchSchema.safeParse({ ...definition.config.launch, grade: 1 }).success,
    ).toBe(false)
    expect(
      ActivityLabLaunchSchema.safeParse({ ...definition.config.launch, variant: 2 }).success,
    ).toBe(false)
    expect(
      ActivityInteractionDefinitionSchema.safeParse({
        ...definition,
        solution: { ...definition.solution, engineVersion: 'latest' },
      }).success,
    ).toBe(false)
    expect(
      ActivityLabConfigSchema.safeParse({
        ...definition.config,
        transfer: { ...definition.config.transfer, launch: definition.config.launch },
      }).success,
    ).toBe(false)
    expect(
      ActivityLabConfigSchema.safeParse({
        ...definition.config,
        activity: { ...definition.config.activity, choices: ['resposta inventada', 'outra'] },
      }).success,
    ).toBe(false)
    expect(LearnerActivityInteractionSchema.safeParse(definition).success).toBe(false)
  })

  test('salvar e retomar preserva previsões, montagens, respostas e caso atual sem marcar conclusão', () => {
    const definition = counting()
    const state: ActivityLabState = {
      ...completeCounting(),
      stage: 'observe',
      toolState: { ...definition.config.initialState, total: 28 },
    }
    const restored = parseActivityLabState(definition.config, JSON.parse(JSON.stringify(state)))
    expect(restored).toEqual(state)
    expect(isActivityLabAnswered(definition.config, restored)).toBe(false)
    const initial = createActivityLabState(definition.config)
    initial.toolState.total = 32
    expect(definition.config.initialState.total).toBe(17)
    expect(initial.transferState.total).toBe(23)
  })

  test('avalia as duas montagens no servidor e não transforma reflexão em nota automática', () => {
    const definition = counting()
    const complete = completeCounting()
    expect(isActivityLabAnswered(definition.config, complete)).toBe(true)
    const result = evaluateActivityInteraction(definition, complete)
    expect(result.result).toBe('recorded')
    expect(result.review?.rubric).toEqual(definition.solution.rubric)
    expect(result.review?.transferRubric).toEqual(definition.solution.transferRubric)
    expect(
      evaluateActivityLab(definition.config, definition.solution, { ...complete, answer: '999' })
        .result,
    ).toBe('not_yet')
    expect(
      evaluateActivityLab(definition.config, definition.solution, {
        ...complete,
        transferAnswer: '999',
      }).result,
    ).toBe('not_yet')
    expect(
      evaluateActivityLab(definition.config, definition.solution, { ...complete, explanation: '' })
        .result,
    ).toBe('not_yet')
    expect(() =>
      parseActivityLabState(definition.config, { ...complete, result: 'passed' }),
    ).toThrow()
    expect(() => parseActivityLabState(definition.config, { ...complete, correct: true })).toThrow()
  })

  test('mantém pontos de revisão distintos para uma prova aberta e seu novo caso', () => {
    const definition = createActivityLabInteraction({
      family: 'L15',
      mode: 'impossibilidade',
      grade: 9,
      variant: 0,
    })
    const solution = {
      ...definition.solution,
      rubric: ['Revisão privada do primeiro caso'],
      transferRubric: ['Revisão privada do novo caso'],
    }
    const state: ActivityLabState = {
      ...createActivityLabState(definition.config),
      stage: 'transfer',
      prediction: 'Talvez seja impossível.',
      observation: 'Comparei os estados.',
      explanation: 'Ainda estou conferindo meu argumento.',
      answer: 'Este é meu primeiro argumento.',
      transferAnswer: 'Este é meu argumento no novo caso.',
    }
    const result = evaluateActivityLab(definition.config, solution, state)
    expect(result.result).toBe('recorded')
    expect(result.review).toEqual({
      rubric: solution.rubric,
      transferRubric: solution.transferRubric,
    })
  })
})

describe('limites de estado dos laboratórios', () => {
  test('preserva a lista completa de 1.296 arranjos suportada pela ferramenta de contagem', () => {
    const definition = createActivityLabInteraction({
      family: 'L12',
      mode: 'arranjo-combinacao',
      grade: 10,
      variant: 0,
    })
    const state = {
      kind: 'arrangement' as const,
      size: 6,
      take: 4,
      ordered: true,
      repeat: true,
      selected: [] as string[],
    }
    state.selected = countCases(definition.config.launch, state).map((item) => item.id)
    expect(state.selected).toHaveLength(1_296)
    expect(parseActivityLabToolState(definition.config.launch, state)).toEqual(state)
    expect(() =>
      parseActivityLabToolState(definition.config.launch, {
        ...state,
        selected: [...state.selected, 'inexistente'],
      }),
    ).toThrow()
  })

  test('recusa estado de outro modo, propriedades ocultas e valores fora da ferramenta', () => {
    const definition = counting()
    const initial = definition.config.initialState
    expect(() =>
      parseActivityLabToolState(definition.config.launch, { ...initial, total: -1 }),
    ).toThrow()
    expect(() =>
      parseActivityLabToolState(definition.config.launch, { ...initial, total: 101 }),
    ).toThrow()
    expect(() =>
      parseActivityLabToolState(definition.config.launch, { ...initial, expected: 4 }),
    ).toThrow()
    expect(() =>
      parseActivityLabToolState(definition.config.launch, { coordinates: [2, 4] }),
    ).toThrow()
    const fractions = createActivityLabInteraction({
      family: 'L02',
      mode: 'partes-iguais',
      grade: 4,
      variant: 0,
    })
    expect(() =>
      parseActivityLabToolState(fractions.config.launch, {
        ...fractions.config.initialState,
        first: {
          ...(fractions.config.initialState.first as Record<string, unknown>),
          solution: '1/2',
        },
      }),
    ).toThrow()
  })

  test('recusa protótipos, ciclos, números não finitos e estruturas excessivas antes do motor', () => {
    const cycle: Record<string, unknown> = {}
    cycle.self = cycle
    const invalid = [
      cycle,
      { value: Number.NaN },
      { value: Number.POSITIVE_INFINITY },
      { value: () => 1 },
      { value: new Date() },
      { value: 'x'.repeat(4_001) },
      { value: Array.from({ length: 1_301 }, () => 1) },
      { value: Object.fromEntries(Array.from({ length: 4_001 }, (_, index) => [`v${index}`, 1])) },
      JSON.parse('{"__proto__":{"polluted":true}}'),
      Object.create({ trusted: true }),
    ]
    for (const state of invalid)
      expect(ActivityLabToolStateSchema.safeParse(state).success).toBe(false)
    expect(
      ActivityLabToolStateSchema.safeParse({
        data: Array.from({ length: 12 }, () => 'á'.repeat(2_000)),
      }).success,
    ).toBe(false)
    expect(
      ActivityLabToolStateSchema.safeParse({ total: 12, flags: [true, false], note: null }).success,
    ).toBe(true)
  })
})
