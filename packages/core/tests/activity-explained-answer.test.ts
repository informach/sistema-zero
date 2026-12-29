import { expect, test } from 'bun:test'
import {
  examAnswerKeyBelongsTo,
  examDrawingKey,
  examVoiceFormatOf,
  examVoiceKey,
  parseActivityInteractionState,
} from '../src/activity-interactions'
import {
  evaluateActivityInteraction,
  isActivityInteractionAnswered,
} from '../src/activity-interactions/evaluate'

const owner = {
  profileId: '11111111-1111-4111-8111-111111111111',
  attemptId: '22222222-2222-4222-8222-222222222222',
  stepId: '33333333-3333-4333-8333-333333333333',
}
const outro = { ...owner, attemptId: '44444444-4444-4444-8444-444444444444' }

const definicao = {
  version: 1,
  kind: 'justification',
  prompt: 'Mesas quadradas são juntadas em fila.\n\nc) Alguma fila acomoda exatamente 35 pessoas?',
  hints: [],
  config: { answerLabel: 'Explique do seu jeito', maxLength: 4000 },
  solution: {
    sampleResponse: 'Não: toda fila tem um número par de cadeiras.',
    rubric: ['10 pontos: explica o par.', '0 ponto: em branco.'],
    explanation: 'As cadeiras vêm de 2 em 2.',
  },
} as const

test('as chaves do desenho e da fala ficam na pasta do perfil, por tentativa e passo', () => {
  expect(examDrawingKey(owner)).toBe(
    `creations/${owner.profileId}/simulado/${owner.attemptId}/${owner.stepId}/desenho.png`,
  )
  const fala = examVoiceKey(owner, 'webm')
  expect(fala.endsWith('/fala.webm')).toBe(true)
  expect(examVoiceFormatOf(fala)).toBe('webm')
  expect(examAnswerKeyBelongsTo(examDrawingKey(owner), 'drawing', owner)).toBe(true)
  expect(examAnswerKeyBelongsTo(examDrawingKey(owner), 'drawing', outro)).toBe(false)
  expect(examAnswerKeyBelongsTo(examDrawingKey(owner), 'voice', owner)).toBe(false)
  expect(examAnswerKeyBelongsTo(`${examDrawingKey(owner)}.png`, 'drawing', owner)).toBe(false)
  expect(() => examDrawingKey({ ...owner, stepId: '../x' })).toThrow()
})

test('a resposta explicada vale com texto, desenho ou fala; o branco só vale vazio', () => {
  const desenho = parseActivityInteractionState(definicao, {
    kind: 'justification',
    answer: '',
    drawing: { key: examDrawingKey(owner), width: 640, height: 400, bytes: 12_000 },
  })
  expect(isActivityInteractionAnswered(definicao, desenho)).toBe(true)
  expect(evaluateActivityInteraction(definicao, desenho).result).toBe('recorded')

  const fala = parseActivityInteractionState(definicao, {
    kind: 'justification',
    answer: '',
    voice: { key: examVoiceKey(owner, 'm4a'), seconds: 12.5, bytes: 90_000 },
  })
  expect(evaluateActivityInteraction(definicao, fala).result).toBe('recorded')

  const branco = parseActivityInteractionState(definicao, {
    kind: 'justification',
    answer: '',
    blank: true,
  })
  expect(isActivityInteractionAnswered(definicao, branco)).toBe(true)
  expect(evaluateActivityInteraction(definicao, branco)).toMatchObject({
    result: 'not_yet',
    feedback: 'Ficou em branco.',
  })

  expect(() =>
    parseActivityInteractionState(definicao, { kind: 'justification', answer: 'não', blank: true }),
  ).toThrow()
  expect(() =>
    parseActivityInteractionState(definicao, {
      kind: 'justification',
      answer: '',
      drawing: { key: 'creations/x/desenho.png', width: 640, height: 400, bytes: 1 },
    }),
  ).toThrow()
  const vazio = parseActivityInteractionState(definicao, { kind: 'justification', answer: ' ' })
  expect(isActivityInteractionAnswered(definicao, vazio)).toBe(false)
})
