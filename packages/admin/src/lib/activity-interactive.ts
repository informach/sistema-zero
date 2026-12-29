import type { ActivityInteractionDefinition } from '@sistemazero/core/activity-interactions'
import { INTERACTIVE_CRITERION_RULE_REF } from '@sistemazero/core/activity-library'
import {
  type DeepMutable,
  type EditableDraft,
  editDraft,
  newRequestId,
  newStep,
  newVariant,
} from './activity-library'

/** Um ponto de partida editável; a equipe define o objetivo antes de gerar a prévia. */
export function newInteraction(): DeepMutable<ActivityInteractionDefinition> {
  return {
    kind: 'ordering',
    version: 1,
    prompt: 'Organize os passos: primeiro planeje, depois construa e por último teste.',
    hints: ['O teste vem depois da construção.'],
    config: {
      steps: [
        { id: 'testar', label: 'Testar' },
        { id: 'planejar', label: 'Planejar' },
        { id: 'construir', label: 'Construir' },
      ],
    },
    solution: {
      mode: 'exact',
      order: ['planejar', 'construir', 'testar'],
      explanation: 'Planejar, construir e testar compõem a sequência pedida.',
    },
  }
}

export function addInteractiveVariant(content: EditableDraft): EditableDraft {
  return editDraft(content, (next) => {
    let criterion = next.criteria.find((item) => item.verification === 'interactive_check')
    if (!criterion) {
      criterion = {
        id: newRequestId(),
        statement: 'Organiza os passos conforme o enunciado.',
        scope: 'creator_action',
        verification: 'interactive_check',
        ruleRef: INTERACTIVE_CRITERION_RULE_REF,
        requiresAuthorialChange: false,
      }
      next.criteria.push(criterion)
      next.objectives.push({
        id: newRequestId(),
        observableResult: 'Planeja uma sequência e confere sua resposta.',
        criterionIds: [criterion.id],
      })
    }
    const variant = newVariant('interactive')
    variant.title = 'Resolver em casa'
    variant.devices = ['desktop', 'tablet', 'phone']
    variant.authorialContribution = 'A criança escolhe uma resposta, testa e pode revisá-la.'
    const step = newStep()
    step.title = 'Organize os passos'
    step.workspace = { kind: 'interactive', interaction: newInteraction() }
    step.criterionIds = [criterion.id]
    variant.steps.push(step)
    next.variants.push(variant)
  })
}
