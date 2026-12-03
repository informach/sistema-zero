import { expect, test } from 'bun:test'
import {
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
