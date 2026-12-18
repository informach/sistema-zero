import { expect, test } from 'bun:test'
import {
  arquitetoLessonOf,
  JOGO_DA_AULA_DO_ARQUITETO,
  JOGOS_DO_ARQUITETO,
  jogoDaAulaDoArquiteto,
} from '../src/activity-games/arquiteto-basico'
import {
  ActivityChoiceSolutionSchema,
  ActivityInteractionSupportSchema,
  justificationPartsAnswer,
  mergeActivityInteractionSupport,
  parseActivityInteractionState,
} from '../src/activity-interactions'
import {
  ActivityAssessmentPlanInputSchema,
  ActivityAssessmentReportStoredSchema,
  type ActivityAssessmentStepFact,
  activityAssessmentReport,
  activityAssessmentResultsRevision,
  canguruBaseOf,
} from '../src/activity-learning'

const choices = [
  { id: 'a', label: '480 reais' },
  { id: 'b', label: '500 reais' },
  { id: 'c', label: '120 reais' },
  { id: 'd', label: '384 reais' },
  { id: 'e', label: '96 reais' },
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
  skillKey: 'arquiteto-aula-11',
  problemFamilyKey: 'simulado-arquiteto:obmep-2-fase-1',
  kind: 'choice',
  choices,
  answerId: 'a',
  feedbackByChoiceId: {
    blank: 'Ficou em branco.',
    b: 'O aumento e o desconto não se anulam.',
    c: '120 é o desconto.',
    d: 'Deu o desconto duas vezes.',
    e: 'Falta multiplicar por 500.',
  },
  errorKindByChoiceId: { b: 'relation', c: 'question', d: 'test', e: 'question' },
  response:
    choiceId === null
      ? null
      : {
          result: choiceId === 'a' ? 'passed' : 'not_yet',
          submitted: true,
          choiceId,
          summary: `Alternativa registrada: ${choiceId}`,
          feedback: 'devolutiva guardada',
          ...response,
        },
  ...change,
})
const datas = { startedAt: '2026-12-18T13:00:00.000Z', completedAt: '2026-12-18T15:00:00.000Z' }

test('o apoio aceita o método de conferir e as riscadas, e vale o mais novo', () => {
  expect(
    ActivityInteractionSupportSchema.safeParse({
      access: false,
      solutionHint: false,
      openedHints: 0,
      checked: true,
      checkMethod: 'estimate',
      struck: ['c', 'd'],
    }).success,
  ).toBe(true)
  expect(
    ActivityInteractionSupportSchema.safeParse({
      access: false,
      solutionHint: false,
      openedHints: 0,
      checkMethod: 'adivinhei',
    }).success,
  ).toBe(false)
  expect(
    ActivityInteractionSupportSchema.safeParse({
      access: false,
      solutionHint: false,
      openedHints: 0,
      struck: ['c', 'c'],
    }).success,
  ).toBe(false)
  const base = { access: false, solutionHint: false, openedHints: 0 }
  const merged = mergeActivityInteractionSupport(
    { withSupport: false, support: { ...base, struck: [] } },
    { withSupport: false, support: { ...base, checkMethod: 'back', struck: ['b'] } },
  )
  // A resposta nova tirou as riscadas e não disse nada sobre o método: fica o método de antes.
  expect(merged.support?.struck).toEqual([])
  expect(merged.support?.checkMethod).toBe('back')
})

test('a certa nunca tem tipo de engano', () => {
  const solution = {
    answerId: 'a',
    feedbackByChoiceId: { b: 'Engano.' },
    explanation: 'Um caminho.',
  }
  expect(
    ActivityChoiceSolutionSchema.safeParse({ ...solution, errorKindByChoiceId: { b: 'cases' } })
      .success,
  ).toBe(true)
  expect(
    ActivityChoiceSolutionSchema.safeParse({ ...solution, errorKindByChoiceId: { a: 'cases' } })
      .success,
  ).toBe(false)
})

test('o item c em três partes: a resposta é a junção, e o branco não leva nota', () => {
  const definition = {
    kind: 'justification',
    version: 1,
    prompt: 'Mostre por quê.',
    hints: [],
    config: { answerLabel: 'Explique', maxLength: 4000 },
  } as const
  const parts = { claim: 'Nenhuma festa tem 50.', reason: 'Pula de 45 para 55.', check: '' }
  const answer = justificationPartsAnswer(parts)
  expect(answer).toBe('O que vou mostrar: Nenhuma festa tem 50.\nPor quê: Pula de 45 para 55.')
  expect(
    parseActivityInteractionState(definition as never, {
      kind: 'justification',
      answer,
      parts,
      selfGrade: 6,
    }),
  ).toMatchObject({ selfGrade: 6 })
  expect(() =>
    parseActivityInteractionState(definition as never, {
      kind: 'justification',
      answer: 'outra coisa',
      parts,
    }),
  ).toThrow()
  expect(() =>
    parseActivityInteractionState(definition as never, {
      kind: 'justification',
      answer: '',
      blank: true,
      selfGrade: 0,
    }),
  ).toThrow()
})

test('o processo é privado por padrão: sem a escolha da criança, o responsável não vê', () => {
  const steps = [
    step(1, 'a', { checkMethod: 'back', checked: true, struck: ['c'] }),
    step(2, 'b', { checkMethod: 'estimate', checked: true, flagged: false, struck: ['a'] }),
    step(3, 'd', { flagged: true }),
    step(4, null),
  ]
  const privado = activityAssessmentReport({ ...datas, steps })
  expect(privado.processShared).toBe(false)
  expect(privado.checkMethods).toBeUndefined()
  expect(privado.struckCorrectQuestions).toBeUndefined()
  expect(privado.checkedQuestions).toBeNull()
  expect(privado.markedQuestions).toBeNull()
  expect(privado.questions[0]?.checkMethod).toBeUndefined()
  expect(privado.questions[1]?.flagged).toBeNull()
  // O que não é processo fica: o tipo do engano, os acertos e o tempo.
  expect(privado.questions[1]?.errorKind).toBe('relation')
  expect(privado.errorKinds).toEqual([
    { kind: 'relation', questions: 1 },
    { kind: 'test', questions: 1 },
  ])
  expect(privado.correct).toBe(1)

  // Tirar o método manda `checked: false`; o método antigo que ficou guardado não conta.
  const tirado = activityAssessmentReport({
    ...datas,
    steps: [step(1, 'a', { checkMethod: 'back', checked: false })],
    plan: { strategy: 'order', goalMinutes: 38, shareProcess: true },
  })
  expect(tirado.questions[0]?.checkMethod).toBeUndefined()
  expect(tirado.checkMethods).toBeUndefined()

  const mostrado = activityAssessmentReport({
    ...datas,
    steps,
    plan: { strategy: 'two_passes', goalMinutes: 38, shareProcess: true },
  })
  expect(mostrado.processShared).toBe(true)
  expect(mostrado.plan).toEqual({ strategy: 'two_passes', goalMinutes: 38 })
  expect(mostrado.checkMethods).toEqual([
    { method: 'back', questions: 1, correct: 1 },
    { method: 'estimate', questions: 1, correct: 0 },
  ])
  expect(mostrado.struckCorrectQuestions).toBe(1)
  expect(mostrado.questions[1]?.struckCorrect).toBe(true)
  expect(mostrado.markedQuestions).toBe(1)
  expect(ActivityAssessmentReportStoredSchema.safeParse(mostrado).success).toBe(true)
})

test('as outras faixas não ganham os campos do Arquiteto', () => {
  const report = activityAssessmentReport({
    ...datas,
    steps: [
      step(
        1,
        'b',
        { flagged: true },
        {
          problemFamilyKey: 'simulado-inventor:obmep-1-fase-1',
          skillKey: 'inventor-aula-03',
          errorKindByChoiceId: null,
        },
      ),
    ],
  })
  expect('processShared' in report).toBe(false)
  expect('errorKinds' in report).toBe(false)
  expect('errorKind' in (report.questions[0] ?? {})).toBe(false)
  expect(report.markedQuestions).toBe(1)
})

test('o que fazer agora: o jogo do Básico do Arquiteto de cada aula errada, sem repetir', () => {
  const report = activityAssessmentReport({
    ...datas,
    steps: [
      step(1, 'b', {}, { skillKey: 'arquiteto-aula-09' }),
      step(2, 'c', {}, { skillKey: 'arquiteto-aula-10' }),
      step(3, 'a', {}, { skillKey: 'arquiteto-aula-16' }),
    ],
  })
  expect(report.questions[0]?.lesson).toBe(9)
  expect(report.practice).toEqual([
    { lesson: 9, game: 11, title: 'Equações em teste', skill: null, home: expect.any(String) },
  ])
})

test('a tabela aula → jogo cobre as 38 aulas e só aponta para os 25 jogos', () => {
  for (let aula = 1; aula <= 38; aula++) {
    const jogo = jogoDaAulaDoArquiteto(aula)
    expect(jogo).not.toBeNull()
    expect(JOGOS_DO_ARQUITETO[jogo ?? 0]).toBeDefined()
  }
  expect(Object.keys(JOGO_DA_AULA_DO_ARQUITETO)).toHaveLength(38)
  expect(arquitetoLessonOf('arquiteto-aula-38')).toBe(38)
  expect(arquitetoLessonOf('arquiteto-aula-39')).toBeNull()
})

test('Canguru: base 24 no P e no E, 30 no B e no C', () => {
  expect(canguruBaseOf(['simulado-explorador:adaptado-canguru-p:3pts'])).toBe(24)
  expect(canguruBaseOf(['simulado-inventor:canguru-e:4pts'])).toBe(24)
  expect(canguruBaseOf(['simulado-inventor:adaptado-canguru-b:5pts'])).toBe(30)
  expect(canguruBaseOf(['simulado-arquiteto:canguru-c:3pts'])).toBe(30)
  const report = activityAssessmentReport({
    ...datas,
    steps: [
      step(1, 'a', {}, { problemFamilyKey: 'simulado-arquiteto:canguru-b:3pts' }),
      step(2, 'b', {}, { problemFamilyKey: 'simulado-arquiteto:canguru-b:4pts' }),
    ],
  })
  expect(report.canguru).toEqual({ base: 30, points: 32, maximum: 37 })
})

test('a nota que a criança se deu vai com a questão explicada', () => {
  const report = activityAssessmentReport({
    ...datas,
    steps: [
      {
        title: 'Questão 3 · item c',
        criterion: 'Questão 3: Apertos de mão (item c).',
        skillKey: 'arquiteto-aula-03',
        problemFamilyKey: 'simulado-arquiteto:obmep-2-fase-2:q3:c',
        kind: 'justification',
        choices: null,
        answerId: null,
        feedbackByChoiceId: null,
        response: {
          result: 'recorded',
          submitted: true,
          choiceId: null,
          summary: 'Resposta registrada.',
          feedback: 'Resposta registrada.',
          selfGrade: 6,
        },
        explained: {
          stepId: '33333333-3333-4333-8333-333333333333',
          answer: 'O que vou mostrar: não.',
          drawing: null,
          voice: null,
          sampleResponse: 'Não: pula de 45 para 55.',
          rubric: ['10 pontos: tudo.'],
        },
      },
    ],
  })
  expect(report.questions[0]?.explained?.selfGrade).toBe(6)
})

test('o agregado soma os enganos por tipo e as autonotas, nunca o processo', () => {
  const revision = activityAssessmentResultsRevision({
    revisionNumber: 1,
    attempts: [
      { steps: [step(1, 'b', { checkMethod: 'back' }), step(2, 'c')] },
      { steps: [step(1, 'b'), step(2, 'a')] },
    ],
  })
  expect(revision.errorKinds).toEqual([
    { kind: 'question', count: 1 },
    { kind: 'relation', count: 2 },
  ])
  expect(JSON.stringify(revision)).not.toContain('checkMethod')
})

test('o plano pede ao menos uma mudança e só aceita as metas da prova', () => {
  expect(ActivityAssessmentPlanInputSchema.safeParse({}).success).toBe(false)
  expect(ActivityAssessmentPlanInputSchema.safeParse({ goalMinutes: 40 }).success).toBe(false)
  expect(
    ActivityAssessmentPlanInputSchema.safeParse({ strategy: 'two_passes', goalMinutes: 45 })
      .success,
  ).toBe(true)
  expect(ActivityAssessmentPlanInputSchema.safeParse({ shareProcess: true }).success).toBe(true)
})
