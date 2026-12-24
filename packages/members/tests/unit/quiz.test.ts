import { describe, expect, test } from 'bun:test'
import { JEITO_PREDICTION_SCENE_IDS } from '@sistemazero/core/learning'
import { falasDoQuiz } from '@sistemazero/core/learning/scene'
import type { QuizBlock } from '../../src/domain/course/lesson-block'
import {
  computeRetryAvailableAt,
  gradeQuizAttempt,
  QUIZ_RETRY_COOLDOWN_MS,
  type QuizAttemptSummary,
  toMemberFacingQuizContent,
  validateQuizAuthoring,
} from '../../src/domain/course/quiz'
import { LessonBlockContentSchema } from '../../src/interfaces/http/dtos'

const quiz: QuizBlock = {
  kind: 'quiz',
  passingScore: 100,
  questions: [
    {
      id: 'q1',
      prompt: '2 + 2?',
      choices: [
        { id: 'a', label: '3' },
        { id: 'b', label: '4' },
      ],
      correctChoiceIds: ['b'],
      explanation: 'Aritmética básica.',
    },
    {
      id: 'q2',
      prompt: 'Pares?',
      choices: [
        { id: 'a', label: '1' },
        { id: 'b', label: '2' },
        { id: 'c', label: '4' },
      ],
      correctChoiceIds: ['b', 'c'],
    },
  ],
}

describe('gradeQuizAttempt', () => {
  test('acerto total → 100 e aprovado', () => {
    const g = gradeQuizAttempt(quiz, { q1: ['b'], q2: ['b', 'c'] })
    expect(g.score).toBe(100)
    expect(g.passed).toBe(true)
    expect(g.questions.map((q) => q.correct)).toEqual([true, true])
  })

  test('multiselect exige o conjunto EXATO (parcial/extra = errada)', () => {
    expect(gradeQuizAttempt(quiz, { q1: ['b'], q2: ['b'] }).score).toBe(50)
    expect(gradeQuizAttempt(quiz, { q1: ['b'], q2: ['a', 'b', 'c'] }).score).toBe(50)
  })

  test('questão sem resposta conta como errada; respostas extras são ignoradas', () => {
    const g = gradeQuizAttempt(quiz, { q1: ['b'], inexistente: ['x'] })
    expect(g.score).toBe(50)
    expect(g.passed).toBe(false)
  })

  test('fixação (sem passingScore) → concluído ao enviar (não reprova)', () => {
    const semCorte: QuizBlock = { ...quiz, passingScore: undefined }
    // Sem nota de corte não há reprovação: passa ao enviar (qualquer nota) —
    // evita cooldown e credita XP uma vez (coerente com "só para treinar").
    expect(gradeQuizAttempt(semCorte, { q1: ['b'], q2: ['b'] }).passed).toBe(true)
    expect(gradeQuizAttempt(semCorte, { q1: ['a'], q2: [] }).passed).toBe(true)
    // O score real segue calculado (50%) e passingScore reportado é o default.
    expect(gradeQuizAttempt(semCorte, { q1: ['b'], q2: ['b'] }).score).toBe(50)
    expect(gradeQuizAttempt(semCorte, { q1: ['b'], q2: ['b'] }).passingScore).toBe(100)
  })

  test('passingScore parcial (50) aprova com metade', () => {
    const meio: QuizBlock = { ...quiz, passingScore: 50 }
    expect(gradeQuizAttempt(meio, { q1: ['b'], q2: [] }).passed).toBe(true)
  })

  test('correções carregam gabarito e explicação', () => {
    const g = gradeQuizAttempt(quiz, { q1: ['a'], q2: [] })
    expect(g.questions[0]).toMatchObject({
      questionId: 'q1',
      correct: false,
      correctChoiceIds: ['b'],
      explanation: 'Aritmética básica.',
    })
    expect(g.questions[1]?.explanation).toBeNull()
  })
})

describe('toMemberFacingQuizContent (anti-vazamento de gabarito)', () => {
  test('remove correctChoiceIds e explanation; mantém id/prompt/choices', () => {
    const m = toMemberFacingQuizContent(quiz)
    expect(JSON.stringify(m)).not.toContain('correctChoiceIds')
    expect(JSON.stringify(m)).not.toContain('explanation')
    expect(m.questions[0]).toEqual({
      id: 'q1',
      prompt: '2 + 2?',
      choices: [
        { id: 'a', label: '3' },
        { id: 'b', label: '4' },
      ],
    })
    expect(m.passingScore).toBe(100)
  })

  test('a voz da explicação fica no servidor e só volta na correção', () => {
    const falas = falasDoQuiz(quiz)
    const vozes = Object.fromEntries(
      falas.map((f) => [f.key, `https://cdn.test/aulas/voz/${f.questionId}-${f.slot}.mp3`]),
    )
    const comVoz: QuizBlock = {
      ...quiz,
      vozes,
      questions: quiz.questions.map((q) =>
        q.id === 'q1'
          ? {
              ...q,
              zappySpeech: {
                question: { sourceText: 'x', speechText: 'x' },
                explanation: { sourceText: 'Aritmética básica.', speechText: 'Conta de somar.' },
              },
            }
          : q,
      ),
    }
    const m = toMemberFacingQuizContent(comVoz)
    expect(JSON.stringify(m)).not.toContain('-explanation.mp3')
    expect(JSON.stringify(m)).not.toContain('Conta de somar')
    expect(Object.values(m.vozes ?? {}).sort()).toEqual([
      'https://cdn.test/aulas/voz/q1-question.mp3',
      'https://cdn.test/aulas/voz/q2-question.mp3',
    ])
    expect(m.questions[0]?.zappySpeech).toEqual({ question: { sourceText: 'x', speechText: 'x' } })
    const nota = gradeQuizAttempt({ ...quiz, vozes }, { q1: ['a'], q2: ['b', 'c'] })
    expect(nota.questions[0]?.explanationAudioUrl).toBe(
      'https://cdn.test/aulas/voz/q1-explanation.mp3',
    )
  })

  test('quiz sem passingScore expõe null (fixação, não bloqueia)', () => {
    expect(toMemberFacingQuizContent({ ...quiz, passingScore: undefined }).passingScore).toBeNull()
  })
})

describe('computeRetryAvailableAt', () => {
  const now = new Date('2026-06-04T12:00:00.000Z')
  const base: QuizAttemptSummary = {
    attemptsCount: 1,
    lastScore: 50,
    lastPassed: false,
    lastAttemptAt: now,
    everPassed: false,
  }

  test('reprovou agora → bloqueado por 5 min', () => {
    const at = computeRetryAvailableAt(base, now)
    expect(at?.getTime()).toBe(now.getTime() + QUIZ_RETRY_COOLDOWN_MS)
  })

  test('cooldown vencido → liberado', () => {
    const depois = new Date(now.getTime() + QUIZ_RETRY_COOLDOWN_MS + 1)
    expect(computeRetryAvailableAt(base, depois)).toBeNull()
  })

  test('nunca tentou / já aprovou / última aprovada → liberado', () => {
    expect(computeRetryAvailableAt(null, now)).toBeNull()
    expect(computeRetryAvailableAt({ ...base, everPassed: true }, now)).toBeNull()
    expect(computeRetryAvailableAt({ ...base, lastPassed: true }, now)).toBeNull()
  })
})

test.each([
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
  // ⭐ O Jogo do Meu Jeito reescrito (29/11/2026): a lista única do core.
  ...JEITO_PREDICTION_SCENE_IDS,
] as const)('%s preserves the scene without exposing the answer', (predictionScene) => {
  const authored: QuizBlock = {
    kind: 'quiz',
    questions: [{ ...quiz.questions[0]!, predictionScene }],
  }
  const member = toMemberFacingQuizContent(authored)
  expect(member.questions[0]?.predictionScene).toBe(predictionScene)
  expect(JSON.stringify(member)).not.toContain('correctChoiceIds')
  expect(JSON.stringify(member)).not.toContain('explanation')
  expect(gradeQuizAttempt(authored, { q1: ['b'] }).questions[0]?.correct).toBe(true)
})

describe('a Cena Viva no bloco de previsão (Explorador, 11/12/2026)', () => {
  const palco = {
    cenario: 'floresta' as const,
    elenco: [
      { quem: 'gato' as const, coluna: 0, linha: 2 },
      { quem: 'estrela' as const, coluna: 3, linha: 2 },
    ],
    estrelas: 1,
    escuro: true as const,
  }
  const comCena = (q: Partial<QuizBlock['questions'][number]>): QuizBlock => ({
    kind: 'quiz',
    passingScore: 100,
    questions: [{ ...quiz.questions[0]!, correctChoiceIds: ['b'], ...q }],
  })

  test('o palco vai para a criança inteiro e sem chave a mais; o gabarito, não', () => {
    const authored = comCena({
      predictionScene: 'cena-viva',
      predictionStage: { ...palco, extra: 'x' } as never,
    })
    const member = toMemberFacingQuizContent(authored)
    expect(member.questions[0]?.predictionScene).toBe('cena-viva')
    expect(member.questions[0]?.predictionStage).toEqual(palco)
    expect(JSON.stringify(member)).not.toContain('correctChoiceIds')
    expect(JSON.stringify(member)).not.toContain('explanation')
  })

  test('a borda declara a cena e o palco (sem isso o normalize do Elysia apagaria o palco)', () => {
    type Esquema = {
      properties?: Record<string, Esquema & { const?: unknown }>
      anyOf?: (Esquema & { const?: unknown })[]
      items?: Esquema
    }
    const variantes = (LessonBlockContentSchema as Esquema).anyOf ?? []
    const doQuiz = variantes.find((v) => v.properties?.kind?.const === 'quiz')
    const pergunta = doQuiz?.properties?.questions?.items?.properties
    expect((pergunta?.predictionScene?.anyOf ?? []).map((v) => v.const)).toContain('cena-viva')
    const doPalco = pergunta?.predictionStage?.properties
    expect(Object.keys(doPalco ?? {}).sort()).toEqual(['cenario', 'elenco', 'escuro', 'estrelas'])
    expect(Object.keys(doPalco?.elenco?.items?.properties ?? {}).sort()).toEqual([
      'coluna',
      'linha',
      'quem',
    ])
  })

  test('a autoria exige o palco na Cena Viva e recusa palco em outra cena', () => {
    expect(
      validateQuizAuthoring(comCena({ predictionScene: 'cena-viva', predictionStage: palco })),
    ).toBeNull()
    expect(validateQuizAuthoring(comCena({ predictionScene: 'cena-viva' }))).toContain(
      'Monte o palco da Cena Viva',
    )
    expect(
      validateQuizAuthoring(comCena({ predictionScene: 'garden-touch', predictionStage: palco })),
    ).toBe('O palco da previsão só vale com a cena da Cena Viva')
  })
})
