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
  activityAssessmentResultsRevision,
  assessmentSections,
  CANGURU_SCORING,
  canguruQuestionPoints,
  canguruScore,
  exploradorLessonOf,
  obmepItemOf,
  obmepSecondPhaseScore,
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
    activeSeconds: null,
    readAloud: null,
    flagged: null,
    checked: null,
    clockShown: null,
    grade: null,
  })
  expect(report.markedQuestions).toBeNull()
  expect(report.checkedQuestions).toBeNull()
  expect(report.clockShownQuestions).toBeNull()
  expect(report.obmep).toBeNull()
  expect(report.sections).toEqual([{ number: 1, from: 1, to: 4, activeSeconds: null }])
  expect(report.readQuestions).toBeNull()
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
    answer: { letter: null, text: '12' },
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

test('trechos: um só até 5, senão três iguais ou quase iguais', () => {
  expect(assessmentSections(0)).toEqual([])
  expect(assessmentSections(4)).toEqual([{ number: 1, from: 1, to: 4 }])
  expect(assessmentSections(15).map((t) => [t.from, t.to])).toEqual([
    [1, 5],
    [6, 10],
    [11, 15],
  ])
  expect(assessmentSections(24).map((t) => [t.from, t.to])).toEqual([
    [1, 8],
    [9, 16],
    [17, 24],
  ])
  expect(assessmentSections(7).map((t) => [t.from, t.to])).toEqual([
    [1, 3],
    [4, 5],
    [6, 7],
  ])
})

const medido = (number: number, choiceId: string, activeSeconds: number, readAloud: number) => {
  const base = step(number, choiceId)
  return step(number, choiceId, {
    response: base.response ? { ...base.response, activeSeconds, readAloud } : null,
  })
}

test('tempo por trecho e leituras pedidas, com a questão pulada contando o tempo dela', () => {
  const steps = Array.from({ length: 15 }, (_, i) =>
    medido(i + 1, i === 3 ? 'blank' : 'a', 60, i < 6 ? 1 : 0),
  )
  const report = activityAssessmentReport({
    startedAt: '2026-12-17T13:00:00.000Z',
    completedAt: '2026-12-17T13:41:30.000Z',
    steps,
  })
  expect(report.sections.map((t) => t.activeSeconds)).toEqual([300, 300, 300])
  expect(report.readQuestions).toBe(6)
  expect(report.readAloudTotal).toBe(6)
  expect(report.questions[3]).toMatchObject({ outcome: 'blank', activeSeconds: 60, readAloud: 1 })
  // Sem a medição de uma questão, o trecho dela fica sem tempo (nunca um tempo menor que o real).
  const semUma = activityAssessmentReport({
    startedAt: '2026-12-17T13:00:00.000Z',
    completedAt: '2026-12-17T13:41:30.000Z',
    steps: steps.map((fact, i) => (i === 7 ? step(8, 'a') : fact)),
  })
  expect(semUma.sections.map((t) => t.activeSeconds)).toEqual([300, null, 300])
})

test('agregado da revisão: acerto, branco, erro típico, tempo médio e leituras, sem ninguém', () => {
  const tentativa = (escolhas: string[], seconds: number, reads: number) => ({
    steps: escolhas.map((choiceId, i) => medido(i + 1, choiceId, seconds, reads)),
  })
  const revision = activityAssessmentResultsRevision({
    revisionNumber: 2,
    attempts: [
      tentativa(['a', 'b', 'blank', 'a'], 30, 0),
      tentativa(['a', 'b', 'a', 'c'], 50, 1),
      tentativa(['b', 'c', 'a', 'a'], 40, 2),
    ],
  })
  expect(revision.deliveries).toBe(3)
  expect(revision.total).toBe(4)
  expect(revision.averageCorrect).toBeCloseTo((2 + 2 + 2) / 3)
  expect(revision.sections).toEqual([{ number: 1, from: 1, to: 4, averageActiveSeconds: 160 }])
  const q2 = revision.questions[1]
  expect(q2?.correctRate).toBe(0)
  expect(q2?.typicalError).toEqual({
    letter: 'B',
    text: '524',
    rate: 2 / 3,
    hint: 'Trocou dezenas e unidades.',
  })
  expect(q2?.choices.find((c) => c.letter === 'C')?.count).toBe(1)
  expect(revision.questions[2]?.blankRate).toBeCloseTo(1 / 3)
  expect(revision.questions[0]?.averageActiveSeconds).toBe(40)
  expect(revision.questions[0]?.readRate).toBeCloseTo(2 / 3)
  expect(JSON.stringify(revision)).not.toMatch(/profile|attempt|[0-9a-f]{8}-[0-9a-f]{4}-/)
})

const numerica = (
  number: number,
  answer: string | null,
  extra: Record<string, unknown> = {},
): ActivityAssessmentStepFact => ({
  title: `Questão ${number}`,
  criterion: `Questão ${number}: Tema ${number}.`,
  skillKey: `construtor-aula-${String(number).padStart(2, '0')}`,
  problemFamilyKey: 'simulado-construtor:mirim-2-fase-2',
  kind: 'numeric',
  choices: null,
  answerId: null,
  feedbackByChoiceId: null,
  response:
    answer === null
      ? {
          result: 'not_yet',
          submitted: true,
          choiceId: null,
          summary: 'Ficou em branco.',
          feedback: 'Ficou em branco.',
          blank: true,
          ...extra,
        }
      : {
          result: answer === '55' ? 'passed' : 'not_yet',
          submitted: true,
          choiceId: null,
          summary: `Resposta registrada: ${answer}.`,
          feedback: answer === '89' ? 'Somou em vez de tirar as 17.' : 'Confira a conta.',
          ...extra,
        },
})

test('numérica: em branco, certa, errada e a bandeirinha no relatório', () => {
  const report = activityAssessmentReport({
    startedAt: '2026-12-17T13:00:00.000Z',
    completedAt: '2026-12-17T13:20:00.000Z',
    steps: [
      numerica(1, '55', { flagged: true }),
      numerica(2, '89', { flagged: false }),
      numerica(3, null),
    ],
  })
  expect(report.questions.map((q) => q.outcome)).toEqual(['correct', 'wrong', 'blank'])
  expect(report.questions[1]?.errorHint).toBe('Somou em vez de tirar as 17.')
  expect(report.questions[0]?.flagged).toBe(true)
  expect(report.markedQuestions).toBe(1)
})

test('agregado da numérica: o erro típico é a resposta errada mais repetida', () => {
  const revision = activityAssessmentResultsRevision({
    revisionNumber: 1,
    attempts: [
      { steps: [numerica(1, '89')] },
      { steps: [numerica(1, '89')] },
      { steps: [numerica(1, '55')] },
      { steps: [numerica(1, null)] },
    ],
  })
  const q = revision.questions[0]
  expect(q?.correctRate).toBe(1 / 4)
  expect(q?.blankRate).toBe(1 / 4)
  expect(q?.choices).toEqual([])
  expect(q?.typicalError).toEqual({
    letter: null,
    text: '89',
    rate: 2 / 4,
    hint: 'Somou em vez de tirar as 17.',
  })
})

test('régua: 20 questões (1ª fase da OBMEP) em quatro trechos de 5; os outros totais seguem iguais', () => {
  expect(assessmentSections(20).map((t) => [t.from, t.to])).toEqual([
    [1, 5],
    [6, 10],
    [11, 15],
    [16, 20],
  ])
  expect(assessmentSections(18)).toHaveLength(3)
  expect(assessmentSections(30).map((t) => t.to - t.from + 1)).toEqual([10, 10, 10])
  const report = activityAssessmentReport({
    startedAt: '2026-12-18T13:00:00.000Z',
    completedAt: '2026-12-18T15:00:00.000Z',
    steps: Array.from({ length: 20 }, (_, i) =>
      step(i + 1, 'a', {
        skillKey: `inventor-aula-${String(i + 1).padStart(2, '0')}`,
        problemFamilyKey: 'simulado-inventor:obmep-1-fase-1',
      }),
    ),
  })
  expect(report.sections).toHaveLength(4)
})

test('Inventor: "conferi", "vou verificar" e o relógio à vista no relatório', () => {
  const inventor = (n: number, choiceId: string, support: Record<string, unknown>) =>
    step(n, choiceId, {
      skillKey: `inventor-aula-${String(n).padStart(2, '0')}`,
      problemFamilyKey: 'simulado-inventor:obmep-1-fase-1',
      response: {
        result: choiceId === 'a' ? 'passed' : 'not_yet',
        submitted: true,
        choiceId,
        summary: `Alternativa registrada: ${choiceId}`,
        feedback: '',
        ...support,
      },
    })
  const report = activityAssessmentReport({
    startedAt: '2026-12-18T13:00:00.000Z',
    completedAt: '2026-12-18T13:30:00.000Z',
    steps: [
      inventor(1, 'a', { checked: true, flagged: false, clockShown: true }),
      inventor(2, 'b', { checked: true, flagged: false, clockShown: false }),
      inventor(3, 'a', { checked: false, flagged: true }),
      inventor(4, 'c', { checked: false, flagged: true }),
    ],
  })
  expect(report.questions.map((q) => q.checked)).toEqual([true, true, false, false])
  expect(report.questions[0]?.lesson).toBeNull()
  expect(report).toMatchObject({
    checkedQuestions: 2,
    checkedCorrect: 1,
    markedQuestions: 2,
    markedCorrect: 1,
    clockShownQuestions: 1,
    obmep: null,
  })
})

const item = (
  question: number,
  letra: 'a' | 'b' | 'c',
  result: 'passed' | 'not_yet' | 'recorded' | null,
  grade?: number,
): ActivityAssessmentStepFact => ({
  title: `Questão ${question} · item ${letra}`,
  criterion: `Questão ${question}: Mesas e cadeiras (item ${letra}).`,
  skillKey: 'inventor-aula-09',
  problemFamilyKey: `simulado-inventor:obmep-1-fase-2:q${question}:${letra}`,
  kind: letra === 'c' ? 'justification' : 'numeric',
  choices: null,
  answerId: null,
  feedbackByChoiceId: null,
  response:
    result === null
      ? {
          result: 'not_yet',
          submitted: true,
          choiceId: null,
          summary: '',
          feedback: 'Ficou em branco.',
          blank: true,
        }
      : {
          result,
          submitted: true,
          choiceId: null,
          summary: 'Resposta registrada: 10.',
          feedback: '',
        },
  ...(grade === undefined ? {} : { grade }),
})

test('2ª fase da OBMEP: a e b na hora, c pela nota do responsável', () => {
  expect(obmepItemOf('simulado-inventor:obmep-1-fase-2:q2:c')).toEqual({ question: 2, item: 'c' })
  expect(obmepItemOf('simulado-inventor:obmep-1-fase-1')).toBeNull()
  const report = activityAssessmentReport({
    startedAt: '2026-12-18T13:00:00.000Z',
    completedAt: '2026-12-18T15:00:00.000Z',
    steps: [
      item(1, 'a', 'passed'),
      item(1, 'b', 'not_yet'),
      item(1, 'c', 'recorded', 6),
      item(2, 'a', 'passed'),
      item(2, 'b', 'passed'),
      item(2, 'c', 'recorded'),
    ],
  })
  expect(report.questions.map((q) => q.outcome)).toEqual([
    'correct',
    'wrong',
    'recorded',
    'correct',
    'correct',
    'recorded',
  ])
  expect(report.questions[2]?.grade).toBe(6)
  expect(report.obmep).toEqual({ points: 4 + 6 + 4 + 6, maximum: 40, pendingItems: 1 })
  // Uma nota fora dos níveis (10, 6, 2, 0) não entra.
  expect(
    activityAssessmentReport({
      startedAt: '2026-12-18T13:00:00.000Z',
      completedAt: '2026-12-18T15:00:00.000Z',
      steps: [item(1, 'a', null), item(1, 'b', null), item(1, 'c', 'recorded', 7)],
    }).obmep,
  ).toEqual({ points: 0, maximum: 20, pendingItems: 1 })
  expect(
    obmepSecondPhaseScore([
      { problemFamilyKey: 'simulado-inventor:obmep-1-fase-2:q1:c', outcome: 'blank', grade: null },
    ]),
  ).toEqual({ points: 0, maximum: 10, pendingItems: 0 })
})
