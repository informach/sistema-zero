import type { ActivityInteractionDefinition } from '@sistemazero/core/activity-interactions'

/** Pontos de partida editoriais; os gabaritos nunca são importados pelo player. */
export const ACTIVITY_QUESTION_TEMPLATES = {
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
    solution: {
      answerId: 'doze',
      feedbackByChoiceId: {
        sete: 'Somar 3 e 4 não conta as quatro peças de cada grupo. Experimente desenhar os três grupos.',
        dezesseis: 'Confira quantos grupos foram colocados na caixa.',
      },
      explanation: 'São 4 + 4 + 4 peças, ou 3 × 4: ao todo, 12 peças.',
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
    solution: {
      value: 1.5,
      tolerance: 0,
      unitAliases: ['metro', 'metros'],
      misreads: [
        {
          value: 6,
          feedback:
            'A fita está sendo dividida. Cada parte deve ser menor que os 3 metros iniciais.',
        },
      ],
      explanation:
        'Dividir 3 metros em duas partes iguais resulta em 1,5 metro por parte. A fração 3/2 representa a mesma medida.',
    },
  },
  justification: {
    version: 1,
    kind: 'justification',
    prompt: 'Como você explicaria a uma pessoa que 3/2 e 1,5 representam a mesma quantidade?',
    hints: ['Você pode usar uma divisão ou imaginar uma unidade e mais meia unidade.'],
    config: { answerLabel: 'Conte como você pensou', maxLength: 2000 },
    solution: {
      sampleResponse:
        'Ao dividir 3 por 2, cada parte recebe 1 unidade e mais meia unidade. Por isso, 3/2 = 1,5.',
      rubric: ['Relaciona a fração à divisão de 3 por 2.', 'Explica o papel da meia unidade.'],
      explanation:
        'Sua explicação ficou guardada. Compare seu caminho com os pontos de referência e pense no que acrescentaria.',
    },
  },
} as const satisfies Record<'choice' | 'numeric' | 'justification', ActivityInteractionDefinition>
