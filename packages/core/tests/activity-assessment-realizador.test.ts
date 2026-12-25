import { expect, test } from 'bun:test'
import {
  JOGO_DA_AULA_DO_REALIZADOR,
  jogoDaAulaDoRealizador,
  realizadorLessonOf,
} from '../src/activity-games/realizador-basico'
import {
  ActivityInteractionDefinitionSchema,
  ActivityInteractionSupportSchema,
  ActivityInvestigateSchema,
  investigateActivity,
  mergeActivityInteractionSupport,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import {
  ActivityAssessmentPlanInputSchema,
  ActivityAssessmentPlanSchema,
  ActivityAssessmentReportStoredSchema,
  type ActivityAssessmentStepFact,
  ASSESSMENT_SHARE_LINK_DAYS,
  ASSESSMENT_SHARE_TOKEN_PATTERN,
  AssessmentShareLinkCreateSchema,
  activityAssessmentReport,
  assessmentShareLinkExpiresAt,
  assessmentShareLinkLive,
  RealizadorPlacementInputSchema,
} from '../src/activity-learning'
import {
  REALIZADOR_PLACEMENT_UNSURE,
  realizadorPlacementItems,
  realizadorPlacementSuggestion,
} from '../src/activity-learning/realizador-placement'

const choices = [
  { id: 'a', label: 'R$ 0,70' },
  { id: 'b', label: 'R$ 3,50' },
  { id: 'c', label: 'R$ 5,80' },
  { id: 'd', label: 'R$ 22,50' },
  { id: 'e', label: 'R$ 1,30' },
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
  skillKey: 'realizador-aula-49',
  problemFamilyKey: 'simulado-realizador:intermediaria',
  kind: 'choice',
  choices,
  answerId: 'a',
  feedbackByChoiceId: { b: 'Dividiu pelo pacote errado.', c: 'Somou os preços.' },
  errorKindByChoiceId: { b: 'relation', c: 'question', d: 'relation', e: 'test' },
  estimateBand: 0,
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
const datas = { startedAt: '2026-12-19T13:00:00.000Z', completedAt: '2026-12-20T15:00:00.000Z' }
const plano = (mudanca: Record<string, unknown> = {}) => ({
  strategy: 'two_passes',
  goalMinutes: 0,
  shareProcess: false,
  shareLevel: null as string | null,
  todaySections: 2 as number | null,
  calculator: null as string | null,
  ...mudanca,
})
const vinte = () =>
  Array.from({ length: 20 }, (_, i) =>
    step(i + 1, i % 4 === 3 ? 'c' : 'a', {
      estimate: i % 2 === 0 ? 0 : 1,
      consulted: i < 3,
      calculator: i < 5,
      skipReason: i === 5 ? 'long' : null,
      checked: true,
      checkMethod: 'back',
    }),
  )

test('o apoio aceita a calculadora; uma vez usada, fica', () => {
  const base = { access: false, solutionHint: false, openedHints: 0 }
  expect(ActivityInteractionSupportSchema.safeParse({ ...base, calculator: true }).success).toBe(
    true,
  )
  expect(ActivityInteractionSupportSchema.safeParse({ ...base, calculator: 'sim' }).success).toBe(
    false,
  )
  const merged = mergeActivityInteractionSupport(
    { withSupport: false, support: { ...base, calculator: false } },
    { withSupport: false, support: { ...base, calculator: true } },
  )
  expect(merged.support?.calculator).toBe(true)
  const nunca = mergeActivityInteractionSupport(
    { withSupport: false, support: { ...base, calculator: false } },
    undefined,
  )
  expect(nunca.support?.calculator).toBe(false)
})

const definicao = (config: Record<string, unknown> = {}, solution: Record<string, unknown> = {}) =>
  ({
    kind: 'choice',
    version: 1,
    prompt: 'Quanto o quilo sai mais barato no pacote de 5 kg?',
    hints: [],
    config: {
      choices: choices.slice(0, 5),
      readingParts: {
        know: ['Pacote de 1 kg: R$ 6,50.', 'Pacote de 5 kg: R$ 29,00.'],
        asks: 'Quanto o quilo do pacote de 5 kg custa a menos que o do pacote de 1 kg.',
      },
      ...config,
    },
    solution: {
      answerId: 'a',
      feedbackByChoiceId: { b: 'Engano b.', c: 'Engano c.', d: 'Engano d.', e: 'Engano e.' },
      explanation: '29 ÷ 5 = 5,80; 6,50 − 5,80 = 0,70.',
      whereItAppears: 'Ao comparar embalagens no mercado pelo preço do quilo.',
      ...solution,
    },
  }) as const

test('"Ler em partes" chega à pessoa; "onde isso aparece" fica na solução', () => {
  const parsed = ActivityInteractionDefinitionSchema.parse(definicao())
  const learner = toLearnerActivityInteraction(parsed)
  expect(JSON.stringify(learner)).toContain('Pacote de 5 kg')
  expect(JSON.stringify(learner)).not.toContain('Ao comparar embalagens')
  expect(
    ActivityInteractionDefinitionSchema.safeParse(
      definicao({ readingParts: { know: [], asks: 'x' } }),
    ).success,
  ).toBe(false)
  expect(
    ActivityInteractionDefinitionSchema.safeParse(
      definicao({ readingParts: { know: ['a', 'b', 'c', 'd', 'e', 'f'], asks: 'x' } }),
    ).success,
  ).toBe(false)
  expect(
    ActivityInteractionDefinitionSchema.safeParse(definicao({}, { whereItAppears: '' })).success,
  ).toBe(false)
})

test('o plano aceita sem meta e a calculadora; o padrão segue sem calculadora escolhida', () => {
  expect(ActivityAssessmentPlanInputSchema.safeParse({ goalMinutes: 0 }).success).toBe(true)
  expect(ActivityAssessmentPlanInputSchema.safeParse({ calculator: 'off' }).success).toBe(true)
  expect(ActivityAssessmentPlanInputSchema.safeParse({ calculator: 'talvez' }).success).toBe(false)
  // 20 e 25 são da prova de Educação financeira (100 minutos em quatro trechos).
  expect(ActivityAssessmentPlanInputSchema.safeParse({ goalMinutes: 25 }).success).toBe(true)
  expect(ActivityAssessmentPlanInputSchema.safeParse({ goalMinutes: 40 }).success).toBe(false)
  expect(
    ActivityAssessmentPlanSchema.safeParse({
      attemptId: '0b9d6f0e-6f3c-4a59-9d4c-2b8f8a2d1e01',
      strategy: 'order',
      goalMinutes: 0,
      shareProcess: false,
      shareLevel: null,
      todaySections: null,
      calculator: 'off',
      updatedAt: '2026-12-19T13:00:00.000Z',
    }).success,
  ).toBe(true)
})

test('o dono vê tudo, sem o tempo de cada questão nem o Ouvir', () => {
  const report = activityAssessmentReport({
    ...datas,
    steps: vinte(),
    plan: plano({ calculator: 'on' }),
    audience: 'owner',
  })
  expect(ActivityAssessmentReportStoredSchema.parse(report)).toBeTruthy()
  expect(report.total).toBe(20)
  expect(report.shareLevel).toBeUndefined()
  expect(report.processShared).toBe(true)
  expect(report.calculatorQuestions).toBe(5)
  expect(report.consultedQuestions).toBe(3)
  expect(report.estimates).toEqual({ questions: 20, inBand: 10 })
  expect(report.questions.every((q) => q.activeSeconds === null && q.readAloud === null)).toBe(true)
  expect(report.questions[0]?.calculator).toBe(true)
  expect(report.plan).toEqual({
    strategy: 'two_passes',
    goalMinutes: 0,
    todaySections: 2,
    calculator: 'on',
  })
  // O tempo do trecho continua (somado antes de esconder o de cada questão).
  expect(report.sections.map((s) => s.activeSeconds)).toEqual([600, 600, 600, 600])
  // O que treinar sai do Básico do Realizador (aula 49 → o jogo dela).
  const jogo = jogoDaAulaDoRealizador(49)
  expect(report.practice[0]?.game).toBe(jogo ?? undefined)
})

test('o resumo manda treinar no jogo escrito na questão; sem ele, no do Básico da aula', () => {
  const familia = 'simulado-realizador:intermediaria'
  const report = activityAssessmentReport({
    ...datas,
    steps: [
      step(1, 'b', {}, { problemFamilyKey: `${familia}:treino-intermediario-07` }),
      step(2, 'b', {}, { problemFamilyKey: `${familia}:treino-basico-07` }),
      step(3, 'b', {}, { problemFamilyKey: `${familia}:treino-intermediario-07` }),
      step(4, 'b'),
      step(5, 'a', {}, { problemFamilyKey: `${familia}:treino-avancado-01` }),
    ],
    audience: 'owner',
  })
  expect(report.questions.map((q) => q.training)).toEqual([
    { level: 'intermediario', game: 7 },
    { level: 'basico', game: 7 },
    { level: 'intermediario', game: 7 },
    undefined,
    { level: 'avancado', game: 1 },
  ])
  expect(report.practice.map(({ game, level, title }) => [game, level, title])).toEqual([
    [7, 'intermediario', 'Variações de preço'],
    [7, undefined, 'Frações e descontos'],
    [3, undefined, 'Produtos e lotes'],
  ])
})

test('o link leva só o nível escolhido', () => {
  const scores = activityAssessmentReport({
    ...datas,
    steps: vinte(),
    plan: plano(),
    audience: 'link-scores',
  })
  expect(scores.shareLevel).toBe('scores')
  expect(scores.processShared).toBe(false)
  expect(scores.calculatorQuestions).toBeUndefined()
  expect(scores.consultedQuestions).toBeUndefined()
  expect(scores.estimates).toBeUndefined()
  expect(scores.questions.some((q) => q.calculator || q.consulted || q.checkMethod)).toBe(false)
  expect(scores.correct).toBe(15)
  const processo = activityAssessmentReport({
    ...datas,
    steps: vinte(),
    plan: plano(),
    audience: 'link-process',
  })
  expect(processo.shareLevel).toBe('process')
  expect(processo.calculatorQuestions).toBe(5)
  expect(processo.questions.every((q) => q.activeSeconds === null)).toBe(true)
})

test('o responsável não recebe o resumo do Realizador: só a entrega', () => {
  for (const audience of ['guardian', undefined] as const) {
    const report = activityAssessmentReport({ ...datas, steps: vinte(), plan: plano(), audience })
    expect(report.total).toBe(0)
    expect(report.questions).toEqual([])
    expect(report.shareLevel).toBe('done')
  }
})

test('sem meta só no Realizador: no Visionário, a meta 0 não vale', () => {
  const visionario = vinte().map((fact) => ({
    ...fact,
    skillKey: 'visionario-aula-36',
    problemFamilyKey: 'simulado-visionario:obmep-3-fase-1',
  }))
  const report = activityAssessmentReport({ ...datas, steps: visionario, plan: plano() })
  expect(report.plan).toBeUndefined()
})

test('o Investigue compara dois planos lineares e cita a regra dos 72', () => {
  const planos = ActivityInvestigateSchema.parse({
    kind: 'linear-vs-linear',
    label: 'GB no mês',
    min: 0,
    max: 30,
    value: 10,
    thousands: 'dot',
    params: {
      startA: 30,
      addA: 4,
      startB: 54,
      addB: 1,
      names: ['plano A', 'plano B'],
      unit: 'GB',
      money: true,
    },
  })
  expect(investigateActivity(planos, 5).lines[0]).toBe(
    'Com 5 GB, o plano A sai mais barato: R$ 9 a menos.',
  )
  expect(investigateActivity(planos, 8).lines[0]).toBe('Com 8 GB, os dois empatam: R$ 62.')
  expect(investigateActivity(planos, 20).lines[0]).toBe(
    'Com 20 GB, o plano B sai mais barato: R$ 36 a menos.',
  )
  expect(investigateActivity(planos, 20).bars.map((b) => b.value)).toEqual(['R$ 110', 'R$ 74'])
  expect(
    ActivityInvestigateSchema.safeParse({
      ...planos,
      params: { ...planos.params, startB: 30, addB: 4 },
    }).success,
  ).toBe(false)
  const divida = ActivityInvestigateSchema.parse({
    kind: 'compound-doubling',
    label: 'juros ao mês (%)',
    min: 1,
    max: 20,
    value: 7,
    params: { ruleOf: 72 },
  })
  expect(investigateActivity(divida, 7).lines).toEqual([
    'A 7% ao mês, a dívida passa do dobro no 11º mês.',
    'A regra dos 72 dá cerca de 10,3 meses.',
  ])
  // O Visionário (sem `ruleOf`) não muda.
  const antigo = ActivityInvestigateSchema.parse({ ...divida, params: {} })
  expect(investigateActivity(antigo, 7).lines[1]).toBe('A regra dos 70 dá cerca de 10 meses.')
  // O ponto de milhar só com `dot`.
  const clientes = ActivityInvestigateSchema.parse({
    kind: 'linear-vs-factor',
    label: 'meses',
    min: 0,
    max: 24,
    value: 7,
    thousands: 'dot',
    params: { start: 200, add: 70, ratePercent: 20, names: ['plano A', 'plano B'] },
  })
  expect(investigateActivity(clientes, 24).lines[0]).toBe(
    'Com 24 meses: plano A 1.880, plano B 15.899.',
  )
})

test('a sondagem sugere pela régua revisada e grava só o objetivo e a escolha', () => {
  const certas = (objective: Parameters<typeof realizadorPlacementItems>[0]) =>
    realizadorPlacementItems(objective).map((item) => item.answer)
  const errar = (answers: number[], ...indices: number[]) =>
    answers.map((answer, index) => (indices.includes(index) ? (answer + 1) % 3 : answer))
  expect(realizadorPlacementSuggestion('interesse', certas('interesse'))).toBe('olimpica')
  expect(realizadorPlacementSuggestion('prova', certas('prova'))).toBe('intermediaria')
  expect(realizadorPlacementSuggestion('base', certas('base'))).toBe('intermediaria')
  expect(realizadorPlacementSuggestion('base', errar(certas('base'), 5))).toBe('intermediaria')
  expect(realizadorPlacementSuggestion('base', errar(certas('base'), 4, 5))).toBe('base')
  // Um deslize na primeira pergunta não manda para a base.
  expect(realizadorPlacementSuggestion('dia', errar(certas('dia'), 0))).toBe('intermediaria')
  expect(realizadorPlacementSuggestion('dia', errar(certas('dia'), 2, 3, 4, 5))).toBe('base')
  expect(realizadorPlacementSuggestion(null, certas(null))).toBe('intermediaria')
  expect(realizadorPlacementSuggestion('interesse', errar(certas('interesse'), 4))).toBe(
    'intermediaria',
  )
  const naoSei = certas('dia').map(() => REALIZADOR_PLACEMENT_UNSURE)
  expect(realizadorPlacementSuggestion('dia', naoSei)).toBe('base')
  expect(realizadorPlacementItems('prova')[5]?.topic).toBe('Chance')
  expect(realizadorPlacementItems(null)[5]?.topic).toBe('O desconto')
  expect(
    RealizadorPlacementInputSchema.safeParse({
      objective: 'dia',
      suggested: 'intermediaria',
      chosen: 'base',
    }).success,
  ).toBe(true)
  expect(
    RealizadorPlacementInputSchema.safeParse({
      objective: 'dia',
      suggested: 'base',
      chosen: 'base',
      answers: [0, 1],
    }).success,
  ).toBe(false)
})

test('o link vale 30 dias e pode ser desfeito', () => {
  const agora = new Date('2026-12-19T12:00:00.000Z')
  const expiresAt = assessmentShareLinkExpiresAt(agora)
  expect(expiresAt).toBe('2027-01-18T12:00:00.000Z')
  expect(ASSESSMENT_SHARE_LINK_DAYS).toBe(30)
  expect(assessmentShareLinkLive({ expiresAt, revokedAt: null }, agora)).toBe(true)
  expect(assessmentShareLinkLive({ expiresAt, revokedAt: agora }, agora)).toBe(false)
  expect(assessmentShareLinkLive({ expiresAt, revokedAt: null }, new Date(expiresAt))).toBe(false)
  expect(AssessmentShareLinkCreateSchema.safeParse({ level: 'scores' }).success).toBe(true)
  expect(AssessmentShareLinkCreateSchema.safeParse({ level: 'done' }).success).toBe(false)
  expect(ASSESSMENT_SHARE_TOKEN_PATTERN.test('A'.repeat(43))).toBe(true)
  expect(ASSESSMENT_SHARE_TOKEN_PATTERN.test('A'.repeat(42))).toBe(false)
})

test('as 68 aulas têm jogo, e a chave da aula é a do Realizador', () => {
  expect(Object.keys(JOGO_DA_AULA_DO_REALIZADOR)).toHaveLength(68)
  expect(realizadorLessonOf('realizador-aula-68')).toBe(68)
  expect(realizadorLessonOf('realizador-aula-69')).toBeNull()
  expect(realizadorLessonOf('visionario-aula-12')).toBeNull()
})
