import {
  type ActivityPlayerView,
  ActivityPlayerViewSchema,
} from '@sistemazero/core/activity-attempts'
import type { LearnerActivityInteraction } from '@sistemazero/core/activity-interactions'
import { playerView } from './activity-player-view'

/** Apenas a projeção pública: esta fixture também entra na prova de navegador. */
export const questionInteractions = {
  choice: {
    version: 1,
    kind: 'choice',
    prompt: 'Uma caixa tem três grupos de quatro peças. Quantas peças há na caixa?',
    hints: ['Você pode desenhar os três grupos e contar as peças.'],
    config: {
      choices: [
        { id: 'sete', label: '7 peças' },
        { id: 'doze', label: '12 peças' },
        { id: 'dezesseis', label: '16 peças' },
      ],
    },
  },
  numeric: {
    version: 1,
    kind: 'numeric',
    prompt:
      'Uma fita de 3 metros será dividida em duas partes iguais. Quantos metros terá cada parte?',
    hints: ['Divida a medida total em duas partes do mesmo tamanho.'],
    config: {
      answerLabel: 'Comprimento de cada parte',
      acceptedForms: ['integer', 'decimal', 'fraction'],
      unit: { symbol: 'm' },
    },
  },
  justification: {
    version: 1,
    kind: 'justification',
    prompt: 'Como você pode conferir onde as retas se encontram?',
    hints: ['Compare um ponto que pertença às duas séries.'],
    figure: {
      kind: 'graph',
      title: 'Encontro das retas',
      description: 'As duas retas se encontram. A tabela apresenta os pontos de cada uma.',
      x: { label: 'x', min: 0, max: 4, step: 1 },
      y: { label: 'y', min: 0, max: 4, step: 1 },
      series: [
        {
          label: 'f',
          points: [
            [0, 0],
            [2, 2],
            [4, 4],
          ],
        },
        {
          label: 'g',
          points: [
            [0, 4],
            [2, 2],
            [4, 0],
          ],
        },
      ],
    },
    config: { answerLabel: 'Conte como pensou', maxLength: 1000 },
  },
} as const satisfies Record<'choice' | 'numeric' | 'justification', LearnerActivityInteraction>

export function questionPlayerView(
  kind: keyof typeof questionInteractions,
  mode: 'mastery' | 'practice' | 'assessment' = 'practice',
): ActivityPlayerView {
  const base = playerView()
  const stepId = base.content.steps[0]!.id
  return ActivityPlayerViewSchema.parse({
    ...base,
    activityTitle: 'Investigar e explicar',
    content: {
      ...base.content,
      title: 'Investigar e explicar',
      modality: 'interactive',
      format: 'solve',
      baseline: null,
      interactionPolicy: { mode },
      startingInstructions: 'Observe os dados, escolha um caminho e registre sua resposta.',
      steps: [
        {
          id: stepId,
          title: 'Vamos investigar',
          learnerDocument: null,
          criterionIds: [],
          assets: [],
          workspace: { kind: 'interactive', interaction: questionInteractions[kind] },
        },
      ],
    },
    steps: [{ stepId, stage: 'explore', latestRevision: 0, done: false }],
    checks: [],
    interactions: [],
    missing: [{ kind: 'interactive_response', stepId, criterionId: null }],
  })
}
