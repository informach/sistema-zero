import type {
  ActivityInteractionDefinition,
  ActivityInteractionFigure,
} from '../../src/activity-interactions'

export const questionGraph = {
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
} as const satisfies ActivityInteractionFigure

export const questionNets = {
  kind: 'nets',
  title: 'Compare os arranjos',
  description: 'Cada arranjo tem seis quadrados. Imagine como eles se dobram.',
  nets: [
    {
      label: 'A',
      cells: [
        [1, 0],
        [0, 1],
        [1, 1],
        [2, 1],
        [1, 2],
        [1, 3],
      ],
    },
    {
      label: 'B',
      cells: [
        [0, 0],
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1],
        [2, 1],
      ],
    },
  ],
} as const satisfies ActivityInteractionFigure

export const questionChoice = {
  version: 1,
  kind: 'choice',
  prompt: 'Qual arranjo pode formar um cubo?',
  hints: ['Imagine os quadrados subindo pelos lados da base.'],
  figure: questionNets,
  config: {
    choices: [
      { id: 'arranjo-a', label: 'Arranjo A' },
      { id: 'arranjo-b', label: 'Arranjo B' },
    ],
  },
  solution: {
    answerId: 'arranjo-a',
    feedbackByChoiceId: { 'arranjo-b': 'Observe se duas faces ocupariam o mesmo lugar.' },
    explanation: 'O arranjo A tem uma face para cada lado do cubo.',
  },
} as const satisfies ActivityInteractionDefinition

export const questionNumeric = {
  version: 1,
  kind: 'numeric',
  prompt: 'Qual é a metade de um metro?',
  hints: ['Divida um metro em duas partes iguais.'],
  config: {
    answerLabel: 'Comprimento',
    acceptedForms: ['decimal', 'fraction'],
    unit: { symbol: 'm' },
  },
  solution: {
    value: 0.5,
    tolerance: 0,
    unitAliases: ['metro', 'metros'],
    misreads: [{ value: 0.25, feedback: 'Você dividiu em quatro partes; agora pense em duas.' }],
    explanation: 'A metade de um metro mede 0,5 m, ou 1/2 m.',
  },
} as const satisfies ActivityInteractionDefinition

export const questionJustification = {
  version: 1,
  kind: 'justification',
  prompt: 'Como você pode conferir onde as retas se encontram?',
  hints: ['Compare um ponto que pertença às duas séries.'],
  figure: questionGraph,
  config: { answerLabel: 'Conte como pensou', maxLength: 1_000 },
  solution: {
    sampleResponse: 'Procurei o ponto (2, 2), que aparece nas duas séries.',
    rubric: ['Identifica um ponto comum.', 'Explica como conferiu as duas séries.'],
    explanation: 'Sua ideia foi registrada. Compare seu caminho com os pontos para reflexão.',
  },
} as const satisfies ActivityInteractionDefinition
