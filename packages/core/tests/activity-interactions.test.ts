import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityInteractionDefinitionSchema,
  ActivityInteractionEvaluationSchema,
  createActivityInteractionState,
  LearnerActivityInteractionSchema,
  parseActivityInteractionState,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import { evaluateActivityInteraction } from '../src/activity-interactions/evaluate'
import { shortestActivityGridPath, traceActivityGridPath } from '../src/activity-interactions/grid'
import {
  createMissaoSaberDraft,
  findMissaoSaberPilotActivity,
  MISSAO_SABER_PILOT_ACTIVITIES,
  MISSAO_SABER_SOURCE_COMMIT,
} from '../src/activity-interactions/pilot'
import { ActivityPublicationContentSchema, diagnoseActivityDraft } from '../src/activity-library'
import { missaoSaberCurricularReferences } from '../src/missao-saber/pedagogical-review'

function interaction(id: string) {
  const activity = findMissaoSaberPilotActivity(`missao-saber-${id}`)
  if (!activity) throw new Error(`Modelo ausente: ${id}`)
  return activity.interaction
}

const ordering = interaction('explorador-explicar-caminho')
const precedence = interaction('inventor-passos-independentes')
const grid = interaction('inventor-desvie-bloqueio')
const cycle = interaction('explorador-bloco-repete')
const squares = interaction('construtor-figuras-crescem')
const machine = interaction('inventor-maquina-instrucoes')

describe('bounded interactive answers', () => {
  test('public projections contain instructions, never private solutions or provenance', () => {
    for (const activity of MISSAO_SABER_PILOT_ACTIVITIES) {
      const publicDefinition = toLearnerActivityInteraction(activity.interaction)
      expect(Object.hasOwn(publicDefinition, 'solution')).toBe(false)
      expect(Object.hasOwn(publicDefinition, 'provenance')).toBe(false)
      expect(
        LearnerActivityInteractionSchema.safeParse({
          ...publicDefinition,
          solution: activity.interaction.solution,
        }).success,
      ).toBe(false)
      expect(
        parseActivityInteractionState(
          publicDefinition,
          createActivityInteractionState(publicDefinition),
        ).kind,
      ).toBe(publicDefinition.kind)
    }
  })

  test('saving accepts unfinished work, but the checker never passes it', () => {
    const cases = [
      [ordering, { kind: 'ordering', order: [] }],
      [grid, { kind: 'grid_path', commands: [] }],
      [machine, { kind: 'pattern', answer: '' }],
    ] as const
    for (const [definition, state] of cases) {
      expect(parseActivityInteractionState(definition, state)).toEqual(state)
      expect(evaluateActivityInteraction(definition, state).result).toBe('not_yet')
    }
  })

  test('the payload cannot replace goals, configuration or results', () => {
    for (const extra of [
      { config: { target: { x: 0, y: 0 } } },
      { goal: 'reach' },
      { solution: { goal: 'reach' } },
      { result: 'passed' },
      { reflection: 'I know the answer' },
    ])
      expect(() =>
        parseActivityInteractionState(grid, {
          kind: 'grid_path',
          commands: [],
          ...extra,
        }),
      ).toThrow()
    expect(() => parseActivityInteractionState(grid, { kind: 'pattern', answer: '4' })).toThrow()
    expect(() =>
      parseActivityInteractionState(machine, { kind: 'pattern', answer: 'x'.repeat(81) }),
    ).toThrow()
    expect(() =>
      parseActivityInteractionState(grid, { kind: 'grid_path', commands: Array(61).fill('N') }),
    ).toThrow()
  })

  test('ordering validates identity, uniqueness and the entire fixed solution', () => {
    expect(
      evaluateActivityInteraction(ordering, {
        kind: 'ordering',
        order: ['comeco', 'trecho', 'viradas', 'chegada'],
      }).result,
    ).toBe('passed')
    expect(
      evaluateActivityInteraction(ordering, {
        kind: 'ordering',
        order: ['trecho', 'comeco', 'viradas', 'chegada'],
      }).result,
    ).toBe('not_yet')
    expect(() =>
      parseActivityInteractionState(ordering, {
        kind: 'ordering',
        order: ['comeco', 'comeco'],
      }),
    ).toThrow()
    expect(() =>
      parseActivityInteractionState(ordering, {
        kind: 'ordering',
        order: ['inventado'],
      }),
    ).toThrow()
  })

  test('independent steps accept every order that respects prerequisites', () => {
    for (const order of [
      ['comeco', 'fim', 'multiplicar', 'conferir'],
      ['fim', 'comeco', 'multiplicar', 'conferir'],
    ])
      expect(evaluateActivityInteraction(precedence, { kind: 'ordering', order }).result).toBe(
        'passed',
      )
    expect(
      evaluateActivityInteraction(precedence, {
        kind: 'ordering',
        order: ['multiplicar', 'fim', 'comeco', 'conferir'],
      }).result,
    ).toBe('not_yet')
    expect(
      ActivityInteractionDefinitionSchema.safeParse({
        ...precedence,
        solution: {
          mode: 'precedence',
          constraints: [
            ['comeco', 'fim'],
            ['fim', 'comeco'],
          ],
          explanation: 'Esta dependência circular precisa ser recusada.',
        },
      }).success,
    ).toBe(false)
  })

  test('grid checks collisions, final position and optimality from the fixed map', () => {
    if (grid.kind !== 'grid_path') throw new Error('Fixture inválida')
    expect(shortestActivityGridPath(grid.config)).toBe(9)
    const shortest = ['N', 'N', 'N', 'N', 'E', 'E', 'E', 'E', 'S'] as const
    expect(
      evaluateActivityInteraction(grid, { kind: 'grid_path', commands: shortest }).result,
    ).toBe('passed')
    const detour = ['N', 'S', ...shortest] as const
    expect(traceActivityGridPath(grid.config, detour).reached).toBe(true)
    expect(evaluateActivityInteraction(grid, { kind: 'grid_path', commands: detour }).result).toBe(
      'not_yet',
    )
    expect(traceActivityGridPath(grid.config, ['E'])).toMatchObject({
      valid: false,
      steps: 0,
      blockedAt: 0,
      blockedReason: 'obstacle',
    })
    expect(
      parseActivityInteractionState(grid, { kind: 'grid_path', commands: ['E'] }),
    ).toBeDefined()
    expect(evaluateActivityInteraction(grid, { kind: 'grid_path', commands: ['E'] }).result).toBe(
      'not_yet',
    )
    expect(() =>
      parseActivityInteractionState(
        {
          ...grid,
          config: { ...grid.config, allowedCommands: ['N'] },
        },
        { kind: 'grid_path', commands: ['E'] },
      ),
    ).toThrow()
  })

  test('patterns use an explicit rule and never execute answer text', () => {
    for (const [definition, answer] of [
      [cycle, 'circulo'],
      [squares, '16'],
      [machine, '14'],
    ] as const) {
      const evaluation = evaluateActivityInteraction(definition, { kind: 'pattern', answer })
      expect(evaluation.result).toBe('passed')
      expect(ActivityInteractionEvaluationSchema.safeParse(evaluation).success).toBe(true)
    }
    for (const answer of ['7*2', '14.0', '0xE', '12', 'globalThis.anything = true'])
      expect(evaluateActivityInteraction(machine, { kind: 'pattern', answer }).result).toBe(
        'not_yet',
      )
    expect(() =>
      parseActivityInteractionState(cycle, { kind: 'pattern', answer: 'figura-externa' }),
    ).toThrow()
  })

  test('invalid authored geometry and numeric rules fail as schema results, without throwing', () => {
    if (grid.kind !== 'grid_path' || machine.kind !== 'pattern' || cycle.kind !== 'pattern')
      throw new Error('Fixtures inválidas')
    const invalid = [
      { ...grid, config: { ...grid.config, maxCommands: 61 } },
      { ...grid, config: { ...grid.config, bounds: { minX: 0, maxX: 1000000, minY: 0, maxY: 5 } } },
      { ...grid, config: { ...grid.config, allowedCommands: ['S'] } },
      { ...cycle, solution: { mode: 'cycle', symbolIds: [], explanation: 'Sem bloco.' } },
      { ...machine, solution: { ...machine.solution, multiplier: 1000 } },
      { ...machine, config: { ...machine.config, terms: [{ input: 2, value: '999' }] } },
      { ...machine, config: { ...machine.config, terms: [{ input: 1000, value: '999' }] } },
    ]
    for (const definition of invalid)
      expect(ActivityInteractionDefinitionSchema.safeParse(definition).success).toBe(false)
  })
})

describe('editorial pilot import', () => {
  test('nine drafts preserve source/version and need the normal editorial publication flow', () => {
    expect(MISSAO_SABER_PILOT_ACTIVITIES).toHaveLength(9)
    for (const band of ['explorador', 'construtor', 'inventor'])
      expect(
        MISSAO_SABER_PILOT_ACTIVITIES.filter((activity) => activity.recommendedAgeBand === band),
      ).toHaveLength(3)
    for (const template of MISSAO_SABER_PILOT_ACTIVITIES) {
      const draft = createMissaoSaberDraft(template.id, randomUUID)
      expect(ActivityPublicationContentSchema.safeParse(draft).success).toBe(true)
      expect(diagnoseActivityDraft(draft, { curriculumFramework: null }).issues).toEqual([])
      expect(draft.curricularReferences.length).toBeGreaterThan(0)
      expect(draft.curricularReferences).toEqual(
        missaoSaberCurricularReferences('informach.missao-saber', template.id),
      )
      expect(draft.record?.levels).toEqual(template.levels)
      expect(draft.record?.ageBand).toBe(template.recommendedAgeBand)
      expect(draft.variants.map((variant) => variant.audience)).toEqual(['home', 'professional'])
      expect(template.interaction.provenance?.commit).toBe(MISSAO_SABER_SOURCE_COMMIT)
      expect(
        draft.criteria.every((criterion) => criterion.verification === 'interactive_check'),
      ).toBe(true)
      expect(
        draft.variants.every((variant) =>
          variant.steps.every((step) => step.workspace?.kind === 'interactive'),
        ),
      ).toBe(true)
    }
    expect(precedence.provenance?.sourceVersion).toBe(2)
    expect(() => createMissaoSaberDraft('ausente', randomUUID)).toThrow()
  })
})
