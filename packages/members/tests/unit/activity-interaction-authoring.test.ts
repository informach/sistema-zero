import { expect, test } from 'bun:test'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import {
  ACTIVITY_PIECES_CATALOG,
  createActivityPiecesInteraction,
} from '@sistemazero/core/activity-pieces/editorial'
import { interactiveFixture } from '../../../core/tests/support/activity-interactive-fixture'
import { activityInteractionAuthoringIssues } from '../../src/domain/activity-library/interaction-authoring'

function content(interaction: ReturnType<typeof createActivityPiecesInteraction>) {
  const base = interactiveFixture()
  return ActivityPublicationContentSchema.parse({
    ...base,
    variants: base.variants.map((variant) => ({
      ...variant,
      steps: variant.steps.map((step) => ({
        ...step,
        workspace: { kind: 'interactive', interaction },
      })),
    })),
  })
}

test('validação privada admite os quinze modelos e recusa começos já resolvidos sem alterar leitura legada', () => {
  for (const item of ACTIVITY_PIECES_CATALOG) {
    const definition = createActivityPiecesInteraction(item.id)
    expect(activityInteractionAuthoringIssues(content(definition))).toEqual([])
    const solved = content({
      ...definition,
      config: {
        ...definition.config,
        initialArrangement: definition.solution.referenceArrangement,
      },
    })
    expect(ActivityPublicationContentSchema.safeParse(solved).success).toBe(true)
    expect(activityInteractionAuthoringIssues(solved)).toMatchObject([
      {
        code: 'BASELINE_ALREADY_SATISFIES',
        path: [
          'variants',
          0,
          'steps',
          0,
          'workspace',
          'interaction',
          'config',
          'initialArrangement',
        ],
      },
    ])
  }
})

test('o impedimento usa geometria, inclusive uma solução diferente da referência', () => {
  const definition = createActivityPiecesInteraction('quatro-ts-quadrado')
  const arrangement = structuredClone(definition.solution.referenceArrangement)
  if (arrangement.tipo !== 'malha') throw new Error('Montagem incorreta')
  const [first, second] = definition.config.challenge.pecas
  if (!first || !second) throw new Error('Peças ausentes')
  const a = arrangement.poses[first.id]
  const b = arrangement.poses[second.id]
  if (!a || !b) throw new Error('Posições ausentes')
  arrangement.poses[first.id] = b
  arrangement.poses[second.id] = a
  expect(arrangement).not.toEqual(definition.solution.referenceArrangement)
  expect(
    activityInteractionAuthoringIssues(
      content({
        ...definition,
        config: { ...definition.config, initialArrangement: arrangement },
      }),
    )[0]?.code,
  ).toBe('BASELINE_ALREADY_SATISFIES')
})

test('rodadas Faísca: o catálogo passa e uma rodada que já começa resolvida é recusada', async () => {
  const { FAISCA_BASICO_ACTIVITIES } = await import('@sistemazero/core/activity-games/catalog')
  const faisca = (round: (typeof FAISCA_BASICO_ACTIVITIES)[number]['rounds'][number]) =>
    content({
      version: 1,
      kind: 'faisca_game',
      prompt: round.prompt,
      hints: round.hints,
      config: round.config,
      solution: round.solution,
    } as never)
  for (const activity of FAISCA_BASICO_ACTIVITIES)
    for (const round of activity.rounds)
      expect(activityInteractionAuthoringIssues(faisca(round))).toEqual([])
  const solved = faisca({
    prompt: 'Arrume o saquinho.',
    hints: [],
    config: { mechanic: 'sorteio', bag: ['estrela'], questions: [], arrange: 'estrela', draws: 0 },
    solution: { mechanic: 'sorteio', answers: [], explanation: 'Já estava certo.' },
  })
  expect(activityInteractionAuthoringIssues(solved)).toMatchObject([
    { code: 'BASELINE_ALREADY_SATISFIES' },
  ])
})

test('rodadas Faísca Intermediário: as 39 rodadas passam, inclusive os cartões de desafio', async () => {
  const { FAISCA_INTERMEDIARIO_ACTIVITIES } = await import(
    '@sistemazero/core/activity-games/catalog-intermediario'
  )
  let cards = 0
  for (const activity of FAISCA_INTERMEDIARIO_ACTIVITIES)
    for (const round of activity.rounds) {
      if (round.config.card) cards += 1
      const issues = activityInteractionAuthoringIssues(
        content({
          version: 1,
          kind: 'faisca_game',
          prompt: round.prompt,
          hints: round.hints,
          config: round.config,
          solution: round.solution,
        } as never),
      )
      expect(issues).toEqual([])
    }
  expect(cards).toBe(13)
})

test('rodadas Faísca Avançado: as 39 rodadas passam, com as mecânicas novas e os cartões', async () => {
  const { FAISCA_AVANCADO_ACTIVITIES } = await import(
    '@sistemazero/core/activity-games/catalog-avancado'
  )
  const mechanics = new Set<string>()
  let cards = 0
  for (const activity of FAISCA_AVANCADO_ACTIVITIES)
    for (const round of activity.rounds) {
      mechanics.add(round.config.mechanic)
      if (round.config.card) cards += 1
      const issues = activityInteractionAuthoringIssues(
        content({
          version: 1,
          kind: 'faisca_game',
          prompt: round.prompt,
          hints: round.hints,
          config: round.config,
          solution: round.solution,
        } as never),
      )
      expect(issues).toEqual([])
    }
  expect(cards).toBe(13)
  for (const mechanic of [
    'filas',
    'malha',
    'molduras',
    'dominos',
    'regua',
    'contorno',
    'noites',
    'tocaaqui',
    'fotos',
    'moldes',
  ])
    expect([mechanic, mechanics.has(mechanic)]).toEqual([mechanic, true])
})

test('rodadas do Explorador Básico: as do catálogo passam e o avaliador é o activity-interactions-v15', async () => {
  const { EXPLORADOR_BASICO_ACTIVITIES } = await import(
    '@sistemazero/core/activity-games/catalog-explorador'
  )
  const { isExploradorGame } = await import('@sistemazero/core/activity-games')
  const { ACTIVITY_INTERACTION_EVALUATOR_RELEASE } = await import(
    '../../src/domain/activity-attempts/interactive-response'
  )
  // As mecânicas do Explorador Básico existem desde o v8 e as do Intermediário desde o v9; o v11
  // trouxe a numérica em branco das provas: a evidência gravada leva o release de agora.
  expect(ACTIVITY_INTERACTION_EVALUATOR_RELEASE).toBe('activity-interactions-v15')
  expect(EXPLORADOR_BASICO_ACTIVITIES).toHaveLength(32)
  const rounds = EXPLORADOR_BASICO_ACTIVITIES.flatMap((activity) => activity.rounds)
  expect(rounds).toHaveLength(32 * 3)
  for (const round of rounds) {
    expect(isExploradorGame(round.config)).toBe(true)
    const issues = activityInteractionAuthoringIssues(
      content({
        version: 1,
        kind: 'faisca_game',
        prompt: round.prompt,
        hints: round.hints,
        config: round.config,
        solution: round.solution,
      } as never),
    )
    expect([round.config.mechanic, issues]).toEqual([round.config.mechanic, []])
  }
})

test('rodadas do Explorador Intermediário: as do catálogo passam no avaliador do activity-interactions-v15', async () => {
  const { EXPLORADOR_INTERMEDIARIO_ACTIVITIES } = await import(
    '@sistemazero/core/activity-games/catalog-explorador-intermediario'
  )
  const { isExploradorGame } = await import('@sistemazero/core/activity-games')
  expect(EXPLORADOR_INTERMEDIARIO_ACTIVITIES).toHaveLength(32)
  const rounds = EXPLORADOR_INTERMEDIARIO_ACTIVITIES.flatMap((activity) => activity.rounds)
  expect(rounds).toHaveLength(32 * 3)
  for (const round of rounds) {
    expect(isExploradorGame(round.config)).toBe(true)
    const issues = activityInteractionAuthoringIssues(
      content({
        version: 1,
        kind: 'faisca_game',
        prompt: round.prompt,
        hints: round.hints,
        config: round.config,
        solution: round.solution,
      } as never),
    )
    expect([round.config.mechanic, issues]).toEqual([round.config.mechanic, []])
  }
})

test('rodadas do Explorador Avançado: as do catálogo passam no avaliador do activity-interactions-v15', async () => {
  const { EXPLORADOR_AVANCADO_ACTIVITIES } = await import(
    '@sistemazero/core/activity-games/catalog-explorador-avancado'
  )
  const { isExploradorGame } = await import('@sistemazero/core/activity-games')
  expect(EXPLORADOR_AVANCADO_ACTIVITIES).toHaveLength(32)
  const rounds = EXPLORADOR_AVANCADO_ACTIVITIES.flatMap((activity) => activity.rounds)
  expect(rounds).toHaveLength(32 * 3)
  for (const round of rounds) {
    expect(isExploradorGame(round.config)).toBe(true)
    const issues = activityInteractionAuthoringIssues(
      content({
        version: 1,
        kind: 'faisca_game',
        prompt: round.prompt,
        hints: round.hints,
        config: round.config,
        solution: round.solution,
      } as never),
    )
    expect([round.config.mechanic, issues]).toEqual([round.config.mechanic, []])
  }
})
