import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { EXPLORADOR_BASICO_STOPS } from '../src/activity-games/explorador-basico'
import {
  ACTIVITY_LEARNING_NOTICE,
  type ActivityAssessmentStepFact,
  ActivityGuardianAssessmentHistoryItemSchema,
  ActivityGuardianLearningReportSchema,
  ActivityLearningReportSchema,
  activityAssessmentReport,
  CANGURU_SCORING,
  canguruQuestionPoints,
  canguruScore,
  exploradorLessonOf,
} from '../src/activity-learning'

const choices = [
  { id: 'a', label: '542' },
  { id: 'b', label: '524' },
  { id: 'c', label: '452' },
  { id: 'd', label: '11' },
  { id: 'e', label: '5042' },
  { id: 'blank', label: 'Deixar esta questão em branco' },
]
const step = (
  number: number,
  choiceId: string | null,
  change: Partial<ActivityAssessmentStepFact> = {},
): ActivityAssessmentStepFact => ({
  title: `Questão ${number}`,
  criterion: `Questão ${number}: Tema ${number}.`,
  skillKey: `explorador-aula-${String(number).padStart(2, '0')}`,
  problemFamilyKey: 'simulado-explorador:mirim-1-fase-1',
  kind: 'choice',
  choices,
  answerId: 'a',
  feedbackByChoiceId: {
    blank: 'Ficou em branco.',
    b: 'Trocou dezenas e unidades.',
    c: 'Trocou centenas e dezenas.',
    d: 'Somou os algarismos.',
    e: 'Tem um zero a mais.',
  },
  response:
    choiceId === null
      ? null
      : {
          result: choiceId === 'a' ? 'passed' : 'not_yet',
          submitted: true,
          choiceId,
          summary: `Alternativa registrada: ${choiceId}`,
          feedback: 'devolutiva guardada',
        },
  ...change,
})

test('por questão: tema do critério, aula, letra, texto, certa e o que o erro indica', () => {
  const report = activityAssessmentReport({
    startedAt: '2026-12-17T13:00:00.000Z',
    completedAt: '2026-12-17T13:41:30.000Z',
    steps: [step(1, 'a'), step(8, 'b'), step(9, 'blank'), step(13, null)],
  })
  expect(report).toMatchObject({
    format: 'explorador_simulado',
    total: 4,
    correct: 1,
    wrong: 1,
    blank: 2,
    recorded: 0,
    durationSeconds: 2490,
    canguru: null,
  })
  expect(report.questions[0]).toEqual({
    number: 1,
    theme: 'Tema 1',
    lesson: 1,
    outcome: 'correct',
    answer: { letter: 'A', text: '542' },
    correctLetter: 'A',
    errorHint: null,
    points: null,
  })
  expect(report.questions[1]).toMatchObject({
    number: 2,
    lesson: 8,
    outcome: 'wrong',
    answer: { letter: 'B', text: '524' },
    correctLetter: 'A',
    errorHint: 'Trocou dezenas e unidades.',
  })
  // O branco escolhido e a etapa sem resposta são "em branco": sem resposta e sem "o erro indica".
  for (const blank of report.questions.slice(2))
    expect(blank).toMatchObject({ outcome: 'blank', answer: null, errorHint: null })
  // O que fazer agora: as aulas das erradas e das brancas, na ordem do curso, com a ideia para casa.
  expect(report.practice.map((item) => item.lesson)).toEqual([8, 9, 13])
  const stop = EXPLORADOR_BASICO_STOPS.find((entry) => entry.number === 8)!
  expect(report.practice[0]).toEqual({
    lesson: 8,
    title: stop.title,
    skill: stop.skill ?? null,
    home: stop.home!,
  })
})

test('resposta salva sem envio conta como branco; sem tema no critério, vale o título da etapa', () => {
  const report = activityAssessmentReport({
    startedAt: '2026-12-17T13:00:00Z',
    completedAt: '2026-12-17T13:00:00Z',
    steps: [
      step(1, 'b', {
        criterion: 'Conferir a relação.',
        skillKey: 'sequencia',
        problemFamilyKey: 'outra-familia',
        response: {
          result: 'saved',
          submitted: false,
          choiceId: 'b',
          summary: '',
          feedback: '',
        },
      }),
    ],
  })
  expect(report.format).toBe('assessment')
  expect(report.questions[0]).toMatchObject({
    theme: 'Questão 1',
    lesson: null,
    outcome: 'blank',
    answer: null,
  })
  expect(report.practice).toEqual([])
})

test('outros tipos de questão usam o resumo e a devolutiva registrados pelo avaliador', () => {
  const numeric = (result: string): ActivityAssessmentStepFact => ({
    ...step(2, null),
    kind: 'numeric',
    choices: null,
    answerId: null,
    feedbackByChoiceId: null,
    response: {
      result,
      submitted: true,
      choiceId: null,
      summary: 'Resposta registrada: 12.',
      feedback: 'Somou em vez de completar.',
    },
  })
  const report = activityAssessmentReport({
    startedAt: '2026-12-17T13:00:00Z',
    completedAt: '2026-12-17T13:10:00Z',
    steps: [numeric('not_yet'), numeric('passed'), numeric('recorded')],
  })
  expect(report.questions.map((item) => item.outcome)).toEqual(['wrong', 'correct', 'recorded'])
  expect(report.questions[0]).toMatchObject({
    answer: { letter: null, text: 'Resposta registrada: 12.' },
    errorHint: 'Somou em vez de completar.',
    correctLetter: null,
  })
  expect(report.questions[1]?.errorHint).toBeNull()
})

test('Canguru: base 24, certa soma os pontos, erro desconta 25% e branco vale zero', () => {
  expect(CANGURU_SCORING).toEqual({ base: 24, wrongPenalty: 0.25 })
  expect(canguruQuestionPoints('simulado-explorador:adaptado-canguru-p:4pts')).toBe(4)
  expect(canguruQuestionPoints('simulado-explorador:mirim-1-fase-1')).toBeNull()
  expect(exploradorLessonOf('explorador-aula-07')).toBe(7)
  expect(exploradorLessonOf('explorador-aula-00')).toBeNull()
  expect(exploradorLessonOf('aula-07')).toBeNull()
  const family = (points: number) => `simulado-explorador:adaptado-canguru-p:${points}pts`
  const report = activityAssessmentReport({
    startedAt: '2026-12-17T13:00:00Z',
    completedAt: '2026-12-17T13:50:00Z',
    steps: [
      step(1, 'a', { problemFamilyKey: family(3) }),
      step(2, 'c', { problemFamilyKey: family(4) }),
      step(3, 'blank', { problemFamilyKey: family(5) }),
      step(4, 'b', { problemFamilyKey: family(5) }),
    ],
  })
  // 24 + 3 − 1 − 0 − 1,25 = 24,75 de 24 + 17 = 41.
  expect(report.canguru).toEqual({ base: 24, points: 24.75, maximum: 41 })
  expect(report.questions.map((item) => item.points)).toEqual([3, 4, 5, 5])
  expect(report.format).toBe('explorador_simulado')
  // Sem os pontos em todas as questões, não há conta do Canguru.
  expect(
    canguruScore([
      { outcome: 'correct', points: 3 },
      { outcome: 'correct', points: null },
    ]),
  ).toBeNull()
  expect(canguruScore([])).toBeNull()
})

test('o relatório só cabe no item encerrado e nunca no contrato da criança', () => {
  const report = activityAssessmentReport({
    startedAt: '2026-12-17T13:00:00Z',
    completedAt: '2026-12-17T13:20:00Z',
    steps: [step(1, 'b')],
  })
  const item = {
    attemptId: randomUUID(),
    activityId: randomUUID(),
    revisionId: randomUUID(),
    revisionNumber: 1,
    libraryId: randomUUID(),
    title: 'Simulado · Mirim 1 · 1ª fase',
    mode: 'exam',
    state: 'completed',
    startedAt: '2026-12-17T13:00:00Z',
    completedAt: '2026-12-17T13:20:00Z',
    novelty: 'fresh',
    items: 1,
    submittedItems: 1,
    correctItems: 0,
    recordedExplanations: 0,
    withSupport: false,
    withAccessSupport: false,
    openedHints: 0,
  }
  expect(ActivityGuardianAssessmentHistoryItemSchema.safeParse({ ...item, report }).success).toBe(
    true,
  )
  // Compatível: o item de antes (sem relatório) continua valendo na rota do responsável.
  expect(ActivityGuardianAssessmentHistoryItemSchema.safeParse(item).success).toBe(true)
  expect(
    ActivityGuardianAssessmentHistoryItemSchema.safeParse({
      ...item,
      state: 'active',
      completedAt: null,
      correctItems: null,
      recordedExplanations: null,
      report,
    }).success,
  ).toBe(false)
  const page = (items: unknown[]) => ({
    generatedAt: '2026-12-17T14:00:00Z',
    notice: ACTIVITY_LEARNING_NOTICE,
    skills: [],
    assessments: { items, next: null },
  })
  expect(ActivityGuardianLearningReportSchema.safeParse(page([{ ...item, report }])).success).toBe(
    true,
  )
  // O contrato da criança é estrito: um relatório que escapasse reprova a leitura inteira.
  expect(ActivityLearningReportSchema.safeParse(page([{ ...item, report }])).success).toBe(false)
  expect(ActivityLearningReportSchema.safeParse(page([item])).success).toBe(true)
  // As contagens precisam bater com as questões.
  expect(
    ActivityGuardianAssessmentHistoryItemSchema.safeParse({
      ...item,
      report: { ...report, correct: 1 },
    }).success,
  ).toBe(false)
})
