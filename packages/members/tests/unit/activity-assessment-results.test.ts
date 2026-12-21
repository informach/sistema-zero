import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { ActivityAssessmentResultsService } from '../../src/application/activity-attempts/activity-assessment-results.service'
import {
  type ActivityAssessmentLatestResponse,
  type ActivityAssessmentStepTemplate,
  assessmentStepFacts,
} from '../../src/domain/activity-attempts/assessment-step-facts'
import type {
  ActivityAssessmentDelivery,
  ActivityAssessmentResultsRepository,
} from '../../src/domain/ports/activity-assessment-results-repository.port'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { activityPlayerRoutes } from '../../src/interfaces/http/routes/activity-player.routes'

/**
 * Resultado agregado do simulado (Admin): só entregas encerradas de avaliação, por revisão (a mais
 * nova primeiro), sem perfil nem tentativa na resposta. A equipe lê pela mesma guarda da medição.
 */
const ACTIVITY = 'a0000000-0000-4000-8000-000000000001'

const template = (number: number): ActivityAssessmentStepTemplate => ({
  stepId: `step-${number}`,
  title: `Questão ${number}`,
  criterion: `Questão ${number}: Tema ${number}.`,
  skillKey: 'explorador-aula-03',
  problemFamilyKey: null,
  kind: 'choice',
  choices: [
    { id: 'a', label: '7' },
    { id: 'b', label: '12' },
    { id: 'c', label: '1' },
    { id: 'blank', label: 'Deixar em branco' },
  ],
  answerId: 'a',
  feedbackByChoiceId: { b: 'Multiplicou em vez de somar.', c: 'Subtraiu.' },
})

const answer = (choiceId: string, extra: Partial<ActivityAssessmentLatestResponse> = {}) => ({
  result: choiceId === 'a' ? 'passed' : 'not_yet',
  submitted: true,
  choiceId,
  ...extra,
})

/** Uma entrega com as escolhas dadas (null = nunca respondeu a questão). */
function delivery(
  revisionNumber: number,
  choices: (string | null)[],
  extra: Partial<ActivityAssessmentDelivery> = {},
  measured: Partial<ActivityAssessmentLatestResponse> = {},
): ActivityAssessmentDelivery {
  const steps = choices.map((_, index) => template(index + 1))
  const responses = new Map<string, ActivityAssessmentLatestResponse>()
  choices.forEach((choice, index) => {
    if (choice !== null) responses.set(`step-${index + 1}`, answer(choice, measured))
  })
  return {
    revisionNumber,
    state: 'completed',
    mode: 'assessment',
    steps: assessmentStepFacts(steps, responses),
    ...extra,
  }
}

function serviceWith(rows: readonly ActivityAssessmentDelivery[]) {
  const asked: string[] = []
  const repository: ActivityAssessmentResultsRepository = {
    deliveries: async (activityId) => {
      asked.push(activityId)
      return rows
    },
  }
  return { svc: new ActivityAssessmentResultsService({ repository }), asked }
}

describe('assessmentStepFacts', () => {
  test('preserva a nota zero e a distingue de uma autoavaliação ausente', () => {
    const facts = assessmentStepFacts(
      [template(1), template(2)],
      new Map([
        ['step-1', answer('b', { selfGrade: 0 })],
        ['step-2', answer('b')],
      ]),
    )
    expect(facts.map((fact) => fact.response?.selfGrade)).toEqual([0, null])
  })

  test('junta a questão fixada com a última resposta, sem texto livre, e leva o apoio', () => {
    const facts = assessmentStepFacts(
      [template(1), template(2)],
      new Map([['step-1', answer('b', { readAloud: 2, activeSeconds: 75 })]]),
    )
    expect(facts[0]?.response).toEqual({
      result: 'not_yet',
      submitted: true,
      choiceId: 'b',
      summary: '',
      feedback: '',
      readAloud: 2,
      activeSeconds: 75,
      flagged: null,
      checked: null,
      clockShown: null,
      selfGrade: null,
      blank: null,
    })
    expect(facts[0]).not.toHaveProperty('stepId')
    expect(facts[1]?.response).toBeNull()
  })
})

describe('ActivityAssessmentResultsService', () => {
  test('só entregas encerradas de avaliação contam, agrupadas por revisão, a mais nova antes', async () => {
    const { svc, asked } = serviceWith([
      delivery(3, ['a', 'b', 'a'], {}, { activeSeconds: 60, readAloud: 1 }),
      delivery(3, ['a', 'b', 'blank'], {}, { activeSeconds: 120, readAloud: 0 }),
      delivery(3, ['c', 'a', 'a'], { state: 'in_progress' }),
      delivery(3, ['c', 'c', 'c'], { mode: 'practice' }),
      delivery(1, ['a', 'a', null]),
    ])
    const results = await svc.report(ACTIVITY.toUpperCase())
    expect(asked).toEqual([ACTIVITY])
    expect(results.revisions.map((revision) => revision.revisionNumber)).toEqual([3, 1])
    const [newest, oldest] = results.revisions
    expect(newest?.deliveries).toBe(2)
    expect(newest?.total).toBe(3)
    expect(newest?.averageCorrect).toBe(1.5)
    expect(newest?.sections).toEqual([{ number: 1, from: 1, to: 3, averageActiveSeconds: 270 }])
    expect(newest?.questions[1]).toMatchObject({
      number: 2,
      theme: 'Tema 2',
      lesson: 3,
      correctLetter: 'A',
      correctRate: 0,
      blankRate: 0,
      typicalError: { letter: 'B', text: '12', rate: 1, hint: 'Multiplicou em vez de somar.' },
      averageActiveSeconds: 90,
      readRate: 0.5,
    })
    expect(newest?.questions[2]?.blankRate).toBe(0.5)
    expect(oldest?.deliveries).toBe(1)
    expect(oldest?.questions[2]).toMatchObject({ blankRate: 1, averageActiveSeconds: null })
    expect(oldest?.questions[2]?.readRate).toBeNull()
  })

  test('questões de variantes diferentes não dividem médias, alternativas nem denominadores', async () => {
    const { svc } = serviceWith([
      delivery(3, ['b'], { variantNumber: 2 }),
      delivery(3, ['a', 'a'], { variantNumber: 1 }),
      delivery(3, ['blank'], { variantNumber: 2 }),
    ])
    const { revisions } = await svc.report(ACTIVITY)
    expect(revisions).toHaveLength(2)
    expect(revisions[0]).toMatchObject({
      revisionNumber: 3,
      variantNumber: 1,
      deliveries: 1,
      total: 2,
      averageCorrect: 2,
    })
    expect(revisions[1]).toMatchObject({
      revisionNumber: 3,
      variantNumber: 2,
      deliveries: 2,
      total: 1,
      averageCorrect: 0,
    })
    expect(revisions[1]?.questions[0]).toMatchObject({
      blankRate: 0.5,
      typicalError: { letter: 'B', rate: 0.5 },
    })
  })

  test('a resposta não leva perfil, tentativa nem resposta individual', async () => {
    const { svc } = serviceWith([delivery(2, ['a', 'b']), delivery(2, ['b', 'a'])])
    const text = JSON.stringify(await svc.report(ACTIVITY))
    expect(/profile|attempt|perfil|tentativa|choiceId|"answer"|stepId|step-1/i.test(text)).toBe(
      false,
    )
  })

  test('sem entrega encerrada, nenhuma revisão; id torto nem chega ao banco', async () => {
    const { svc, asked } = serviceWith([])
    expect(await svc.report(ACTIVITY)).toEqual({ revisions: [] })
    const error = await svc.report('nao-uuid').then(
      () => null,
      (e: Error) => e,
    )
    expect(error?.message).toBe('Atividade inválida.')
    expect(asked).toEqual([ACTIVITY])
  })

  test('no máximo 50 revisões e 2000 entregas por revisão', async () => {
    const many = Array.from({ length: 52 }, (_, index) => delivery(index + 1, ['a']))
    const crowded = Array.from({ length: 2_003 }, () => delivery(60, ['a']))
    const { svc } = serviceWith([...crowded, ...many])
    const results = await svc.report(ACTIVITY)
    expect(results.revisions.length).toBe(50)
    expect(results.revisions[0]?.revisionNumber).toBe(60)
    expect(results.revisions[0]?.deliveries).toBe(2_000)
    expect(results.revisions.at(-1)?.revisionNumber).toBe(4)
  })
})

describe('GET /members/admin/library-activities/:activityId/assessment-results', () => {
  const TOKEN = 'assessment-results-token'
  function app() {
    const asked: string[] = []
    const server = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(
        activityPlayerRoutes({
          attempts: {} as never,
          measurements: {} as never,
          assessmentResults: {
            report: async (activityId: string) => {
              asked.push(activityId)
              return { revisions: [] }
            },
          },
          reader: {} as never,
          journeys: {} as never,
          shared: {} as never,
          learnerSubject: {} as never,
          internalToken: TOKEN,
        }),
      )
    const get = (headers: Record<string, string>) =>
      server.handle(
        new Request(
          `http://members.test/members/admin/library-activities/${ACTIVITY}/assessment-results`,
          { headers },
        ),
      )
    return { get, asked }
  }
  const team = (role: string, extra: Record<string, string> = {}): Record<string, string> => ({
    'x-internal-token': TOKEN,
    'x-auth-user-id': randomUUID(),
    'x-auth-user-role': role,
    'x-auth-user-status': 'active',
    ...extra,
  })

  test('a equipe lê, sem cache', async () => {
    const { get, asked } = app()
    const response = await get(team('staff'))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual({ revisions: [] })
    expect(asked).toEqual([ACTIVITY])
  })

  test('cliente, sessão em nome de outra pessoa ou sem token interno não entram', async () => {
    const { get, asked } = app()
    expect((await get(team('customer'))).status).toBe(403)
    expect((await get(team('admin', { 'x-auth-impersonator-id': randomUUID() }))).status).toBe(403)
    expect((await get(team('admin', { 'x-internal-token': 'outro' }))).status).toBe(401)
    expect(asked).toEqual([])
  })
})

test('assessmentStepFacts: a numérica leva o número digitado, a devolutiva, o branco e a bandeirinha', () => {
  const facts = assessmentStepFacts(
    [template(1)],
    new Map([
      [
        'step-1',
        {
          result: 'not_yet',
          submitted: true,
          choiceId: null,
          numericAnswer: '89',
          numericFeedback: 'Somou em vez de tirar.',
          flagged: true,
          blank: false,
        },
      ],
    ]),
  )
  expect(facts[0]?.response).toMatchObject({
    summary: 'Resposta registrada: 89.',
    feedback: 'Somou em vez de tirar.',
    flagged: true,
    blank: false,
  })
})
