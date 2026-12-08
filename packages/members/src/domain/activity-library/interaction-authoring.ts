import type {
  ActivityPublicationContent,
  ActivityPublicationIssue,
} from '@sistemazero/core/activity-library'
import { isActivityPiecesSolved } from '@sistemazero/core/activity-pieces/evaluate'

/**
 * Regra privada da autoria nova. Não participa do schema público nem da leitura de revisões
 * antigas: o navegador recebe a geometria, nunca o avaliador ou a montagem de referência.
 */
export function activityInteractionAuthoringIssues(
  content: ActivityPublicationContent,
): readonly ActivityPublicationIssue[] {
  const issues: ActivityPublicationIssue[] = []
  content.variants.forEach((variant, variantIndex) => {
    variant.steps.forEach((step, stepIndex) => {
      if (step.workspace.kind !== 'interactive' || step.workspace.interaction.kind !== 'pieces')
        return
      const { config } = step.workspace.interaction
      if (isActivityPiecesSolved(config, config.initialArrangement))
        issues.push({
          code: 'BASELINE_ALREADY_SATISFIES',
          path: [
            'variants',
            variantIndex,
            'steps',
            stepIndex,
            'workspace',
            'interaction',
            'config',
            'initialArrangement',
          ],
          message:
            'A montagem inicial já resolve o desafio. Espalhe as peças antes de gerar uma prévia pronta para publicação.',
        })
    })
  })
  return issues.slice(0, 200)
}
