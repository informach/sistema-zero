import { describe, expect, test } from 'bun:test'
import {
  CENA_VIVA_PREDICTION_SCENE,
  cenaVivaPredictionStageInicial,
  copiaDoPalcoDaPrevisao,
  isCenaVivaPredictionStage,
  isJeitoPredictionScene,
  isManifestQuiz,
  JEITO_PREDICTION_SCENE_IDS,
  JEITO_PREDICTION_SCENES,
  type ManifestQuiz,
  validatePredictionQuiz,
} from '../src/learning'

type PredictionScene = NonNullable<ManifestQuiz['questions'][number]['predictionScene']>

/** As cenas de previsão que o manifesto aceita (as mesmas do members, do member-shell e do Admin). */
const SCENES = [
  'garden-touch',
  'garden-count',
  'garden-repeat',
  'lighthouse-order',
  'lighthouse-memory',
  'lighthouse-door',
  'lighthouse-retest',
  'island-view',
  'island-position',
  'island-height',
  'island-retest',
  'moedas-poucas',
  'moedas-igual',
  'moedas-volta',
  'cabana-so-chave',
  'cabana-ou',
  'cabana-ordem',
  'ponte-a-tempo',
  'ponte-atrasado',
  'ponte-de-novo',
  'simbolos-ordem',
  'simbolos-fora',
  'simbolos-recomeca',
  'escudo-protege',
  'escudo-acabou',
  'escudo-renova',
  'escudo-sem-guarda',
  'triplo-juntos',
  'triplo-leque',
  'triplo-um',
  'triplo-grupos',
  'inimigo-meio',
  'inimigo-segue',
  'inimigo-acerta',
  'inimigo-limpeza',
  'chefao-um-tiro',
  'chefao-sem-retirada',
  'chefao-sem-guarda',
  'chefao-guarda',
  'arma-trancada',
  'arma-plasma',
  'arma-reinicio',
  'arma-placar',
  // ⭐ O Jogo do Meu Jeito reescrito (29/11/2026): a lista única de `scene/jeito/previsoes.ts`.
  ...JEITO_PREDICTION_SCENE_IDS,
] as const satisfies readonly PredictionScene[]

const quiz = (predictionScene: string): unknown => ({
  kind: 'quiz',
  passingScore: 100,
  questions: [
    {
      id: 'q',
      predictionScene,
      prompt: 'O que vai acontecer?',
      choices: [
        { id: 'a', label: 'Isto.' },
        { id: 'b', label: 'Aquilo.' },
      ],
      correctChoiceIds: ['a'],
    },
  ],
})

test.each(SCENES)('o manifesto aceita a cena de previsão %s', (scene) => {
  expect(isManifestQuiz(quiz(scene))).toBe(true)
  expect(validatePredictionQuiz([{ predictionScene: scene, correctChoiceIds: ['a'] }])).toBeNull()
})

test('cena de previsão desconhecida é recusada', () => {
  expect(isManifestQuiz(quiz('escudo-quebrado'))).toBe(false)
  expect(validatePredictionQuiz([{ predictionScene: 'escudo-quebrado' }])).toBe(
    'Cena da previsão inválida',
  )
})

test.each([
  'jardim-memory',
  'jardim-view',
  'jardim-height',
])('o manifesto recusa a cena de previsão retirada %s', (scene) => {
  expect(isManifestQuiz(quiz(scene))).toBe(false)
  expect(validatePredictionQuiz([{ predictionScene: scene, correctChoiceIds: ['a'] }])).toBe(
    'Cena da previsão inválida',
  )
})

test('as cenas de previsão do Meu Jeito: o prefixo, o nome no admin e a régua', () => {
  expect(JEITO_PREDICTION_SCENE_IDS).toEqual(Object.keys(JEITO_PREDICTION_SCENES) as never)
  expect(JEITO_PREDICTION_SCENE_IDS).toContain('jeito-folha-espremida')
  expect(JEITO_PREDICTION_SCENE_IDS).toContain('jeito-quadro-errado')
  expect(JEITO_PREDICTION_SCENE_IDS).toContain('jeito-caixa-da-nave')
  for (const id of [
    'jeito-caminho-aberto',
    'jeito-sem-contorno',
    'jeito-vetor-ampliado',
    'jeito-chama-na-frente',
    'jeito-so-pontas',
    'jeito-pedra-pula',
  ])
    expect(JEITO_PREDICTION_SCENE_IDS).toContain(id as never)
  for (const id of JEITO_PREDICTION_SCENE_IDS) {
    expect(id.startsWith('jeito-')).toBe(true)
    expect(JEITO_PREDICTION_SCENES[id].length).toBeGreaterThan(10)
    expect(isJeitoPredictionScene(id)).toBe(true)
  }
  expect(isJeitoPredictionScene('jeito-inventada')).toBe(false)
  expect(isJeitoPredictionScene('constructor')).toBe(false)
  expect(isManifestQuiz(quiz('jeito-inventada'))).toBe(false)
})

describe('a Cena Viva no bloco de previsão (Explorador, 11/12/2026)', () => {
  const palco = {
    cenario: 'praia',
    elenco: [
      { quem: 'gato', coluna: 1, linha: 2 },
      { quem: 'estrela', coluna: 5, linha: 2 },
    ],
    estrelas: 0,
  }
  const comPalco = (predictionStage: unknown, predictionScene = 'cena-viva'): unknown => {
    const q = quiz(predictionScene) as { questions: Record<string, unknown>[] }
    return { ...q, questions: [{ ...q.questions[0], predictionStage }] }
  }

  test('o manifesto aceita a cena com o palco montado; sem palco, não', () => {
    expect(CENA_VIVA_PREDICTION_SCENE).toBe('cena-viva')
    expect(isManifestQuiz(comPalco(palco))).toBe(true)
    expect(isManifestQuiz(comPalco(cenaVivaPredictionStageInicial()))).toBe(true)
    expect(isManifestQuiz(quiz('cena-viva'))).toBe(false)
    expect(
      validatePredictionQuiz([{ predictionScene: 'cena-viva', correctChoiceIds: ['a'] }]),
    ).toBe(
      'Monte o palco da Cena Viva da previsão (cenário e ao menos um personagem, cada um numa casa)',
    )
    expect(
      validatePredictionQuiz([
        { predictionScene: 'cena-viva', predictionStage: palco, correctChoiceIds: ['a'] },
      ]),
    ).toBeNull()
  })

  test('o palco só vale com a cena da Cena Viva', () => {
    expect(isManifestQuiz(comPalco(palco, 'garden-touch'))).toBe(false)
    expect(validatePredictionQuiz([{ predictionStage: palco }])).toBe(
      'O palco da previsão só vale com a cena da Cena Viva',
    )
    expect(
      validatePredictionQuiz([{ predictionScene: 'jeito-espelho', predictionStage: palco }]),
    ).toBe('O palco da previsão só vale com a cena da Cena Viva')
  })

  test.each([
    ['cenário fora da lista', { ...palco, cenario: 'deserto' }],
    ['sem ninguém em cena', { ...palco, elenco: [] }],
    ['personagem fora da lista', { ...palco, elenco: [{ quem: 'dragao', coluna: 0, linha: 0 }] }],
    ['coluna fora do palco', { ...palco, elenco: [{ quem: 'gato', coluna: 6, linha: 0 }] }],
    ['linha fora do palco', { ...palco, elenco: [{ quem: 'gato', coluna: 0, linha: 4 }] }],
    ['casa quebrada', { ...palco, elenco: [{ quem: 'gato', coluna: 1.5, linha: 0 }] }],
    [
      'duas figuras na mesma casa',
      {
        ...palco,
        elenco: [
          { quem: 'gato', coluna: 1, linha: 1 },
          { quem: 'peixe', coluna: 1, linha: 1 },
        ],
      },
    ],
    [
      'o mesmo personagem duas vezes',
      {
        ...palco,
        elenco: [
          { quem: 'gato', coluna: 1, linha: 1 },
          { quem: 'gato', coluna: 2, linha: 1 },
        ],
      },
    ],
    ['estrelas acima de 3', { ...palco, estrelas: 4 }],
    ['luz com outro valor', { ...palco, escuro: false }],
    ['chave a mais', { ...palco, gabarito: 'b' }],
    ['chave a mais no ator', { ...palco, elenco: [{ quem: 'gato', coluna: 1, linha: 1, x: 3 }] }],
  ])('recusa o palco: %s', (_caso, errado) => {
    expect(isCenaVivaPredictionStage(errado)).toBe(false)
    expect(isManifestQuiz(comPalco(errado))).toBe(false)
  })

  test('a cópia leva só os campos do palco', () => {
    const copia = copiaDoPalcoDaPrevisao({
      ...palco,
      elenco: [{ quem: 'gato', coluna: 1, linha: 2, extra: true } as never],
    } as never)
    expect(copia).toEqual({
      cenario: 'praia',
      elenco: [{ quem: 'gato', coluna: 1, linha: 2 }],
      estrelas: 0,
    })
    expect(copiaDoPalcoDaPrevisao(cenaVivaPredictionStageInicial())).not.toHaveProperty('estrelas')
    const noEscuro = { ...cenaVivaPredictionStageInicial(), escuro: true as const }
    expect(isCenaVivaPredictionStage(noEscuro)).toBe(true)
    expect(copiaDoPalcoDaPrevisao(noEscuro)).toEqual(noEscuro)
  })
})
