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
