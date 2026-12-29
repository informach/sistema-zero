import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ACTIVITY_LEARNING_NOTICE,
  type ActivityAssessmentStoredReport,
  ActivityGuardianLearningReportSchema,
  type ActivityLearningReport,
  ActivityLearningReportSchema,
  activityAssessmentReport,
} from '@sistemazero/core/activity-learning'
import { ActivityLearningService } from '../../src/application/activity-attempts/activity-learning.service'
import { activityLearningRoutes } from '../../src/interfaces/http/routes/activity-learning.routes'

const NOW = new Date('2026-12-17T14:00:00.000Z')
const clock = () => NOW
const TOKEN = 'token-interno-de-teste'

function historyItem(state: 'completed' | 'in_progress') {
  return {
    attemptId: randomUUID(),
    activityId: randomUUID(),
    revisionId: randomUUID(),
    revisionNumber: 1,
    libraryId: randomUUID(),
    title: 'Simulado · Mirim 1 · 1ª fase',
    mode: 'exam' as const,
    state,
    startedAt: '2026-12-17T13:00:00.000Z',
    completedAt: state === 'completed' ? '2026-12-17T13:41:00.000Z' : null,
    novelty: 'fresh' as const,
    items: 1,
    submittedItems: 1,
    correctItems: state === 'completed' ? 0 : null,
    recordedExplanations: state === 'completed' ? 0 : null,
    withSupport: false,
    withAccessSupport: false,
    openedHints: 0,
  }
}

function detail(): ActivityAssessmentStoredReport {
  return activityAssessmentReport({
    startedAt: '2026-12-17T13:00:00.000Z',
    completedAt: '2026-12-17T13:41:00.000Z',
    steps: [
      {
        title: 'Questão 1',
        criterion: 'Questão 1: Centenas e o valor de cada casa.',
        skillKey: 'explorador-aula-01',
        problemFamilyKey: 'simulado-explorador:mirim-1-fase-1',
        kind: 'choice',
        choices: [
          { id: 'a', label: '542' },
          { id: 'b', label: '524' },
          { id: 'blank', label: 'Deixar esta questão em branco' },
        ],
        answerId: 'a',
        feedbackByChoiceId: { b: 'Trocou dezenas e unidades.' },
        response: {
          result: 'not_yet',
          submitted: true,
          choiceId: 'b',
          summary: 'Alternativa registrada: 524',
          feedback: 'Trocou dezenas e unidades.',
          readAloud: 2,
          activeSeconds: 47,
        },
      },
    ],
  })
}

function fixture() {
  const profileId = randomUUID()
  const parent = { userId: randomUUID(), sessionId: randomUUID() }
  const closed = historyItem('completed')
  const open = historyItem('in_progress')
  const report: ActivityLearningReport = ActivityLearningReportSchema.parse({
    generatedAt: NOW.toISOString(),
    notice: ACTIVITY_LEARNING_NOTICE,
    skills: [],
    assessments: { items: [closed, open], next: null },
  })
  const requested: string[][] = []
  const guardianReads: string[] = []
  const tx = {} as never
  const budget = async () => {}
  const service = new ActivityLearningService({
    attempts: {
      learner: async () => ({ profileId }) as never,
      readLicense: async () => null as never,
    },
    repository: {
      inLearnerRead: (async (_who: unknown, work: (tx: never, b: typeof budget) => unknown) =>
        work(tx, budget)) as never,
      inGuardianRead: (async (
        _current: unknown,
        child: string,
        work: (tx: never, b: typeof budget) => unknown,
      ) => {
        guardianReads.push(child)
        return work(tx, budget)
      }) as never,
    },
    learning: {
      report: async () => structuredClone(report),
      candidates: async () => ({ items: [], next: null }),
      // O repositório devolve até um detalhe que não deveria: o serviço só anexa o encerrado.
      assessmentReports: async (_tx, _budget, _profile, ids) => {
        requested.push([...ids])
        return new Map([
          [closed.attemptId, detail()],
          [open.attemptId, detail()],
        ])
      },
    },
    guardian: {
      authorize: async (request) => ({
        ...request,
        allowed: true,
        authorizationVersion: 1,
        validUntil: new Date(NOW.getTime() + 2_000).toISOString(),
      }),
    },
    clock,
  })
  return { service, profileId, parent, closed, open, requested, guardianReads }
}

test('o responsável recebe o relatório por questão só da avaliação encerrada', async () => {
  const f = fixture()
  const result = ActivityGuardianLearningReportSchema.parse(
    await f.service.guardian(f.parent, f.profileId, new Date(NOW.getTime() + 60_000).toISOString()),
  )
  expect(f.guardianReads).toEqual([f.profileId])
  expect(f.requested).toEqual([[f.closed.attemptId]])
  const [closed, open] = result.assessments.items
  expect(closed?.attemptId).toBe(f.closed.attemptId)
  expect(closed?.report?.questions[0]).toMatchObject({
    number: 1,
    theme: 'Centenas e o valor de cada casa',
    lesson: 1,
    outcome: 'wrong',
    answer: { letter: 'B', text: '524' },
    correctLetter: 'A',
    errorHint: 'Trocou dezenas e unidades.',
    activeSeconds: 47,
    readAloud: 2,
  })
  expect(closed?.report?.durationSeconds).toBe(41 * 60)
  expect(closed?.report?.sections).toEqual([{ number: 1, from: 1, to: 1, activeSeconds: 47 }])
  expect(closed?.report?.readQuestions).toBe(1)
  expect(closed?.report?.readAloudTotal).toBe(2)
  expect(open?.attemptId).toBe(f.open.attemptId)
  expect(open?.report).toBeNull()
  expect(open?.correctItems).toBeNull()
})

test('a rota da criança nunca pede nem devolve o relatório', async () => {
  const f = fixture()
  let detailCalls = 0
  const service = new ActivityLearningService({
    attempts: {
      learner: async () => ({ profileId: f.profileId }) as never,
      readLicense: async () => null as never,
    },
    repository: {
      inLearnerRead: (async (_who: unknown, work: (tx: never, b: () => Promise<void>) => unknown) =>
        work({} as never, async () => {})) as never,
      inGuardianRead: (async () => {
        throw new Error('a criança não lê pela guarda')
      }) as never,
    },
    learning: {
      report: async () =>
        ActivityLearningReportSchema.parse({
          generatedAt: NOW.toISOString(),
          notice: ACTIVITY_LEARNING_NOTICE,
          skills: [],
          assessments: { items: [f.closed], next: null },
        }),
      candidates: async () => ({ items: [], next: null }),
      assessmentReports: async () => {
        detailCalls++
        return new Map()
      },
    },
    guardian: undefined,
    clock,
  })
  const mine = await service.mine({
    subject: {} as never,
    actor: { userId: f.profileId },
  })
  expect(detailCalls).toBe(0)
  expect(JSON.stringify(mine)).not.toContain('"report"')
  expect(ActivityLearningReportSchema.safeParse(mine).success).toBe(true)
})

test('pela rota HTTP do responsável o relatório chega serializado; sem guarda, nada sai', async () => {
  const f = fixture()
  const app = activityLearningRoutes({
    learning: f.service,
    learnerSubject: (() => {
      throw new Error('sem sujeito infantil nesta prova')
    }) as never,
    internalToken: TOKEN,
  })
  const response = await app.handle(
    new Request(`http://members/members/parents/children/${f.profileId}/activity-learning`, {
      headers: {
        'x-internal-token': TOKEN,
        'x-auth-user-status': 'active',
        'x-auth-user-id': f.parent.userId,
        'x-auth-regular-session-id': f.parent.sessionId,
        'x-auth-session-expires-at': new Date(NOW.getTime() + 60_000).toISOString(),
      },
    }),
  )
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  const body = ActivityGuardianLearningReportSchema.parse(await response.json())
  expect(body.assessments.items[0]?.report?.correct).toBe(0)
  expect(body.assessments.items[0]?.report?.wrong).toBe(1)
  expect(body.assessments.items[1]?.report).toBeNull()
})
