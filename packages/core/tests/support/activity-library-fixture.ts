import { randomUUID } from 'node:crypto'
import {
  type ActivityPublicationContent,
  ActivityPublicationContentSchema,
} from '../../src/activity-library'

export function first<T>(values: readonly T[]): T {
  const value = values[0]
  if (value === undefined) throw new Error('Fixture editorial sem item.')
  return value
}
export function required<T>(value: T | null): T {
  if (value === null) throw new Error('Guia de teste ausente.')
  return value
}
export function fixture(): ActivityPublicationContent {
  const criterionId = randomUUID(),
    projectStepId = randomUUID()
  const baseline = {
    kind: 'project',
    tool: 'studio',
    materialId: randomUUID(),
    sha256: 'a'.repeat(64),
    formatVersion: 'test-format',
  }
  return ActivityPublicationContentSchema.parse({
    title: 'Construir um pequeno desafio',
    description:
      'Ficha sintética para testar o contrato editorial, sem conteúdo curricular publicado.',
    objectives: [
      {
        id: randomUUID(),
        observableResult: 'O projeto responde à regra que a criança construiu.',
        criterionIds: [criterionId],
      },
    ],
    criteria: [
      {
        id: criterionId,
        statement: 'A regra autoral muda uma ação observável do projeto.',
        verification: 'native_check',
        scope: 'artifact',
        requiresAuthorialChange: true,
        ruleRef: 'studio-objective:regra-autoral',
      },
    ],
    skillsPracticed: ['synthetic-skill'],
    curricularReferences: [
      {
        framework: 'BNCC',
        code: 'synthetic-code',
        sourceDocument: 'synthetic-curriculum-document',
      },
    ],
    startingInstructions: 'Abra o projeto base para construir sua regra.',
    playtestProcedure: ['Execute o projeto e observe a regra criada.'],
    homeGuide: { kind: 'home_guide', materialId: randomUUID(), sha256: 'b'.repeat(64) },
    professionalGuide: {
      kind: 'professional_guide',
      materialId: randomUUID(),
      sha256: 'c'.repeat(64),
    },
    variants: [
      {
        id: randomUUID(),
        title: 'Construção em casa',
        audience: 'home',
        devices: ['desktop', 'tablet'],
        format: 'complete',
        authorialContribution: 'A criança adiciona uma regra ao projeto base.',
        requiredChanges: ['Criar a regra que altera a ação.'],
        baseline,
        solution: { ...baseline, materialId: randomUUID(), sha256: 'd'.repeat(64) },
        estimatedMinutes: 25,
        prerequisites: [],
        supports: ['Dividir a regra em duas partes.'],
        alternatives: ['Fazer uma pausa e retomar o mesmo projeto.'],
        studioObjectives: [
          {
            id: 'regra-autoral',
            label: 'O projeto usa uma repetição.',
            rule: { type: 'usesLoop' },
          },
        ],
        steps: [
          {
            id: projectStepId,
            title: 'Construir a regra',
            learnerDocument: {
              kind: 'learner_document',
              materialId: randomUUID(),
              sha256: 'e'.repeat(64),
            },
            workspace: {
              kind: 'project',
              tool: 'studio',
              start: { kind: 'material', project: baseline },
              importFromSteps: [],
            },
            criterionIds: [criterionId],
            assets: [],
          },
          {
            id: randomUUID(),
            title: 'Experimentar o que criou',
            learnerDocument: {
              kind: 'learner_document',
              materialId: randomUUID(),
              sha256: 'f'.repeat(64),
            },
            workspace: { kind: 'playtest', projectStepId },
            criterionIds: [criterionId],
            assets: [],
          },
        ],
      },
    ],
  })
}
export function withVariant(content: ActivityPublicationContent, change: Record<string, unknown>) {
  return { ...content, variants: [{ ...first(content.variants), ...change }] }
}
export function withStep(
  content: ActivityPublicationContent,
  index: number,
  change: Record<string, unknown>,
) {
  return withVariant(content, {
    steps: first(content.variants).steps.map((step, position) =>
      position === index ? { ...step, ...change } : step,
    ),
  })
}
