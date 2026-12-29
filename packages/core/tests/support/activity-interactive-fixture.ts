import { randomUUID } from 'node:crypto'
import { ActivityInteractionDefinitionSchema } from '../../src/activity-interactions'
import {
  ActivityPublicationContentSchema,
  INTERACTIVE_CRITERION_RULE_REF,
} from '../../src/activity-library'

export function interactiveFixture() {
  const criterionId = randomUUID()
  const interaction = ActivityInteractionDefinitionSchema.parse({
    kind: 'ordering',
    version: 1,
    prompt: 'Organize os passos de uma criação.',
    hints: ['Pense no que você decide antes de construir.'],
    config: {
      steps: [
        { id: 'testar', label: 'Testar' },
        { id: 'planejar', label: 'Planejar' },
        { id: 'criar', label: 'Criar' },
      ],
    },
    solution: {
      mode: 'exact',
      order: ['planejar', 'criar', 'testar'],
      explanation: 'Primeiro planeje, depois crie e teste.',
    },
  })
  return ActivityPublicationContentSchema.parse({
    title: 'Os passos da criação',
    description: 'Um desafio curto para organizar uma sequência.',
    objectives: [
      {
        id: randomUUID(),
        observableResult: 'Organiza os passos de uma criação.',
        criterionIds: [criterionId],
      },
    ],
    criteria: [
      {
        id: criterionId,
        statement: 'Planeja, cria e testa na sequência indicada.',
        scope: 'creator_action',
        verification: 'interactive_check',
        ruleRef: INTERACTIVE_CRITERION_RULE_REF,
        requiresAuthorialChange: false,
      },
    ],
    skillsPracticed: ['sequencia'],
    curricularReferences: [],
    startingInstructions: 'Leia ou ouça os cartões e escolha uma ordem.',
    playtestProcedure: [],
    homeGuide: null,
    professionalGuide: null,
    homeGuidance: ['Converse sobre o motivo da escolha, sem antecipar a resposta.'],
    variants: [
      {
        id: randomUUID(),
        title: 'Organizar em casa',
        modality: 'interactive',
        audience: 'home',
        devices: ['desktop', 'tablet'],
        format: 'solve',
        authorialContribution: 'A criança escolhe e revisa uma sequência.',
        requiredChanges: [],
        baseline: null,
        solution: null,
        estimatedMinutes: 8,
        prerequisites: [],
        supports: ['Ler os cartões em voz alta.'],
        alternatives: ['Resolver os passos junto com um adulto.'],
        steps: [
          {
            id: randomUUID(),
            title: 'Organize os passos',
            learnerDocument: null,
            workspace: { kind: 'interactive', interaction },
            criterionIds: [criterionId],
            assets: [],
          },
        ],
      },
    ],
  })
}
