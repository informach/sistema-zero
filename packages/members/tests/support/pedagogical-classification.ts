import type { PedagogicalClassification } from '@sistemazero/core/learning-difficulty'

export function pedagogicalClassification(
  patch: Partial<PedagogicalClassification> = {},
): PedagogicalClassification {
  return {
    ageBand: 'explorador',
    topic: 'Sequência de ações',
    difficulty: { from: 'basic', to: 'intermediate' },
    status: 'proposed',
    rationale: 'O recurso relaciona a sequência escolhida ao resultado observado.',
    objective: 'Escolher e testar uma sequência de ações.',
    prerequisites: ['Reconhecer as ações representadas.'],
    supports: ['Leitura em voz alta dos cartões.'],
    rubricVersion: 1,
    ...patch,
  }
}
