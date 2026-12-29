import { expect, test } from 'bun:test'
import {
  JOGO_DA_AULA_DO_VISIONARIO,
  JOGOS_DO_VISIONARIO,
  jogoDaAulaDoVisionario,
  visionarioLessonOf,
} from '../src/activity-games/visionario-basico'
import {
  ActivityInteractionDefinitionSchema,
  ActivityInteractionSupportSchema,
  ActivityInvestigateSchema,
  formatInvestigateNumber,
  investigateActivity,
  justificationPartsAnswer,
  mergeActivityInteractionSupport,
  parseActivityInteractionState,
} from '../src/activity-interactions'
import {
  ActivityAssessmentPlanInputSchema,
  ActivityAssessmentReportStoredSchema,
  type ActivityAssessmentStepFact,
  activityAssessmentReport,
  assessmentShareLevel,
} from '../src/activity-learning'

const choices = [
  { id: 'a', label: '180 GB' },
  { id: 'b', label: '6 GB' },
  { id: 'c', label: '360 GB' },
  { id: 'd', label: '3 GB' },
  { id: 'e', label: '180 000 GB' },
  { id: 'blank', label: 'Deixar esta questão em branco' },
]
const step = (
  number: number,
  choiceId: string | null,
  response: Partial<NonNullable<ActivityAssessmentStepFact['response']>> = {},
  change: Partial<ActivityAssessmentStepFact> = {},
): ActivityAssessmentStepFact => ({
  title: `Questão ${number}`,
  criterion: `Questão ${number}: Tema ${number}.`,
  skillKey: 'visionario-aula-36',
  problemFamilyKey: 'simulado-visionario:obmep-3-fase-1',
  kind: 'choice',
  choices,
  answerId: 'a',
  feedbackByChoiceId: { b: 'Esqueceu de passar horas a minutos.', c: 'Contou o dobro.' },
  errorKindByChoiceId: { b: 'relation', c: 'cases', d: 'relation', e: 'relation' },
  estimateBand: 1,
  response:
    choiceId === null
      ? null
      : {
          result: choiceId === 'a' ? 'passed' : 'not_yet',
          submitted: true,
          choiceId,
          summary: `Alternativa registrada: ${choiceId}`,
          feedback: 'devolutiva guardada',
          activeSeconds: 120,
          readAloud: 2,
          ...response,
        },
  ...change,
})
const datas = { startedAt: '2026-12-18T13:00:00.000Z', completedAt: '2026-12-18T15:00:00.000Z' }
const plano = (mudanca: Record<string, unknown> = {}) => ({
  strategy: 'two_passes',
  goalMinutes: 38,
  shareProcess: false,
  shareLevel: null as string | null,
  todaySections: null as number | null,
  ...mudanca,
})
const vinte = () =>
  Array.from({ length: 20 }, (_, i) =>
    step(i + 1, i % 4 === 3 ? 'c' : 'a', {
      estimate: i % 2 === 0 ? 1 : 0,
      consulted: i < 3,
      skipReason: i === 5 ? 'long' : i === 6 ? 'none' : null,
      checked: true,
      checkMethod: 'back',
    }),
  )

test('o apoio aceita a estimativa, a consulta e o motivo de pular; a consulta fica', () => {
  const base = { access: false, solutionHint: false, openedHints: 0 }
  expect(
    ActivityInteractionSupportSchema.safeParse({
      ...base,
      estimate: 2,
      consulted: true,
      skipReason: 'long',
    }).success,
  ).toBe(true)
  expect(ActivityInteractionSupportSchema.safeParse({ ...base, estimate: 3 }).success).toBe(false)
  expect(
    ActivityInteractionSupportSchema.safeParse({ ...base, skipReason: 'preguica' }).success,
  ).toBe(false)
  const merged = mergeActivityInteractionSupport(
    { withSupport: false, support: { ...base, consulted: false, estimate: 0 } },
    { withSupport: false, support: { ...base, consulted: true, estimate: 2, skipReason: 'think' } },
  )
  expect(merged.support?.consulted).toBe(true)
  expect(merged.support?.estimate).toBe(0)
  expect(merged.support?.skipReason).toBe('think')
})

test('as faixas da estimativa e a faixa certa vêm juntas', () => {
  const definition = {
    kind: 'choice',
    version: 1,
    prompt: 'Quantos GB?',
    hints: [],
    config: {
      choices: choices.slice(0, 5),
      estimate: { bands: ['menos de 10 GB', '10 a 1000 GB', 'mais de 1000 GB'] },
    },
    solution: {
      answerId: 'a',
      feedbackByChoiceId: { b: 'Engano b.', c: 'Engano c.', d: 'Engano d.', e: 'Engano e.' },
      explanation: 'Conta.',
      estimateBand: 1,
    },
  }
  expect(ActivityInteractionDefinitionSchema.safeParse(definition).success).toBe(true)
  const { estimateBand: _, ...semFaixa } = definition.solution
  expect(
    ActivityInteractionDefinitionSchema.safeParse({ ...definition, solution: semFaixa }).success,
  ).toBe(false)
})

test('o item c junta as partes com os rótulos da questão', () => {
  const partPrompts = [
    { label: 'O que o modelo prevê', placeholder: 'Pelo modelo…' },
    { label: 'Por que deixa de valer', placeholder: 'O que o modelo esquece.' },
    { label: 'O que eu mudaria', placeholder: 'Um teto…' },
  ] as const
  const definition = ActivityInteractionDefinitionSchema.parse({
    kind: 'justification',
    version: 1,
    prompt: 'Onde o modelo deixa de valer?',
    hints: [],
    config: { answerLabel: 'Sua resposta', maxLength: 4000, partPrompts },
    solution: { rubric: ['Chega ao dia 21.'], explanation: 'O público é limitado.' },
  })
  const parts = { claim: 'Dia 21.', reason: 'Não há tanta gente.', check: 'Um teto.' }
  const answer = justificationPartsAnswer(parts, partPrompts)
  expect(answer.startsWith('O que o modelo prevê: Dia 21.')).toBe(true)
  expect(() =>
    parseActivityInteractionState(definition, { kind: 'justification', answer, parts }),
  ).not.toThrow()
  expect(() =>
    parseActivityInteractionState(definition, {
      kind: 'justification',
      answer: justificationPartsAnswer(parts),
      parts,
    }),
  ).toThrow()
})

test('o plano aceita o nível e o plano do dia, um de cada vez com o processo', () => {
  expect(ActivityAssessmentPlanInputSchema.safeParse({ shareLevel: 'done' }).success).toBe(true)
  expect(ActivityAssessmentPlanInputSchema.safeParse({ todaySections: 2 }).success).toBe(true)
  expect(ActivityAssessmentPlanInputSchema.safeParse({ todaySections: null }).success).toBe(true)
  expect(ActivityAssessmentPlanInputSchema.safeParse({ todaySections: 3 }).success).toBe(false)
  expect(
    ActivityAssessmentPlanInputSchema.safeParse({ shareLevel: 'process', shareProcess: true })
      .success,
  ).toBe(false)
  expect(assessmentShareLevel(null)).toBe('scores')
  expect(assessmentShareLevel({ shareProcess: true, shareLevel: null })).toBe('process')
  expect(assessmentShareLevel({ shareProcess: true, shareLevel: 'done' })).toBe('done')
})

test('acertos e tempo (o padrão): sem processo, sem tempo por questão e sem Ouvir', () => {
  const report = activityAssessmentReport({ ...datas, steps: vinte(), plan: null })
  expect(report.shareLevel).toBe('scores')
  expect(report.processShared).toBe(false)
  expect(report.correct).toBe(15)
  expect(report.questions.every((q) => q.activeSeconds === null && q.readAloud === null)).toBe(true)
  expect(report.readQuestions).toBeNull()
  expect(
    report.questions.some((q) => 'estimateInBand' in q || 'consulted' in q || 'skipReason' in q),
  ).toBe(false)
  expect(report.checkMethods).toBeUndefined()
  expect(report.estimates).toBeUndefined()
  // O tempo do trecho continua: é a soma, calculada antes de esconder a de cada questão.
  expect(report.sections.map((section) => section.activeSeconds)).toEqual([600, 600, 600, 600])
  expect(report.errorKinds).toEqual([{ kind: 'cases', questions: 5 }])
  expect(report.practice.map((item) => item.game)).toEqual([5])
})

test('também o processo: estimativas, consulta e motivos de pular', () => {
  const report = activityAssessmentReport({
    ...datas,
    steps: vinte(),
    plan: plano({ shareLevel: 'process', todaySections: 2 }),
  })
  expect(report.shareLevel).toBe('process')
  expect(report.plan).toEqual({ strategy: 'two_passes', goalMinutes: 38, todaySections: 2 })
  expect(report.estimates).toEqual({ questions: 20, inBand: 10 })
  expect(report.consultedQuestions).toBe(3)
  expect(report.skipReasons).toEqual([
    { reason: 'long', questions: 1, correct: 1 },
    { reason: 'none', questions: 1, correct: 1 },
  ])
  expect(report.questions[0]?.estimateInBand).toBe(true)
  expect(report.questions[0]?.consulted).toBe(true)
  expect(report.questions.every((q) => q.activeSeconds === null)).toBe(true)
  expect(ActivityAssessmentReportStoredSchema.safeParse(report).success).toBe(true)
})

test('só que fez a prova: nada além da entrega', () => {
  const report = activityAssessmentReport({
    ...datas,
    steps: vinte(),
    plan: plano({ shareLevel: 'done', shareProcess: false }),
  })
  expect(report.shareLevel).toBe('done')
  expect(report.total).toBe(0)
  expect(report.questions).toEqual([])
  expect(report.durationSeconds).toBe(0)
  expect(report.practice).toEqual([])
  expect(report.canguru).toBeNull()
})

test('o Arquiteto não muda: sem nível e com o tempo de cada questão', () => {
  const report = activityAssessmentReport({
    ...datas,
    steps: vinte().map((fact) => ({
      ...fact,
      skillKey: 'arquiteto-aula-11',
      problemFamilyKey: 'simulado-arquiteto:obmep-2-fase-1',
    })),
    plan: plano({ shareProcess: true }),
  })
  expect(report.shareLevel).toBeUndefined()
  expect(report.questions[0]?.activeSeconds).toBe(120)
  expect(report.plan).toEqual({ strategy: 'two_passes', goalMinutes: 38 })
})

test('os cinco Investigue dão as contas do protótipo', () => {
  const planos = ActivityInvestigateSchema.parse({
    kind: 'linear-vs-factor',
    label: 'meses',
    min: 1,
    max: 12,
    value: 3,
    params: { start: 1000, add: 300, ratePercent: 20, names: ['plano A', 'plano B'] },
  })
  expect(investigateActivity(planos, 3).lines).toEqual([
    'Com 3 meses: plano A 1 900, plano B 1 728.',
    'Por enquanto, o acréscimo fixo ganha.',
  ])
  expect(investigateActivity(planos, 8).lines[1]).toBe(
    'O fator passou o acréscimo: daqui em diante, plano B se afasta.',
  )
  const cerca = ActivityInvestigateSchema.parse({
    kind: 'fence-area',
    label: 'largura (m)',
    min: 1,
    max: 19,
    value: 10,
    params: { fence: 40 },
  })
  expect(investigateActivity(cerca, 10).lines).toEqual([
    'Largura 10 m e comprimento 20 m: área 200 m².',
    'Este é o máximo.',
  ])
  expect(investigateActivity(cerca, 99).value).toBe(19)
  const divida = ActivityInvestigateSchema.parse({
    kind: 'compound-doubling',
    label: 'taxa ao mês (%)',
    min: 1,
    max: 20,
    value: 10,
    params: {},
  })
  expect(investigateActivity(divida, 10).lines).toEqual([
    'A 10% ao mês, a dívida passa do dobro no mês 8.',
    'A regra dos 70 dá cerca de 7 meses.',
  ])
  const roda = ActivityInvestigateSchema.parse({
    kind: 'sine-period',
    label: 'o número no sen',
    min: 5,
    max: 30,
    value: 15,
    params: { center: 12 },
  })
  expect(investigateActivity(roda, 15).lines[0]).toBe('Com sen(πt/15), uma volta leva 30 minutos.')
  const video = ActivityInvestigateSchema.parse({
    kind: 'model-vs-data',
    label: 'dia',
    min: 0,
    max: 24,
    value: 12,
    params: {
      start: 100,
      factor: 2,
      cap: 500000,
      data: [100, 200, 380, 840, 1500, 3300, 6100, 13000, 23900, 47400, 82500, 149700, 220700],
    },
  })
  const dia12 = investigateActivity(video, 12)
  expect(dia12.bars.map((bar) => bar.value)).toEqual(['409 600', '220 700', '225 179'])
  expect(dia12.lines[0]).toContain('Depois do dia 9')
  expect(investigateActivity(video, 5).lines[0]).toContain('andam juntos')
  expect(investigateActivity(video, 20).bars[1]?.value).toBe('ainda sem dados')
  expect(investigateActivity(video, 20).bars[0]?.beyond).toBe(true)
  expect(formatInvestigateNumber(209715200)).toBe('209 715 200')
  expect(ActivityInvestigateSchema.safeParse({ ...cerca, max: 20 }).success).toBe(false)
})

test('cada aula do curso leva a um jogo do Básico do Visionário', () => {
  expect(Object.keys(JOGO_DA_AULA_DO_VISIONARIO)).toHaveLength(42)
  for (const jogo of Object.values(JOGO_DA_AULA_DO_VISIONARIO))
    expect(JOGOS_DO_VISIONARIO[jogo]).toBeDefined()
  expect(visionarioLessonOf('visionario-aula-42')).toBe(42)
  expect(visionarioLessonOf('visionario-aula-43')).toBeNull()
  expect(jogoDaAulaDoVisionario(22)).toBe(10)
  expect(jogoDaAulaDoVisionario(38)).toBe(1)
})
