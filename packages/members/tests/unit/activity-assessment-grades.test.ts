import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ACTIVITY_LEARNING_NOTICE,
  type ActivityAssessmentStepFact,
  ActivityGuardianLearningReportStoredSchema,
  activityAssessmentReport,
} from '@sistemazero/core/activity-learning'
import type { GuardianAuthorizationRequest } from '@sistemazero/core/family-identity'
import { ActivityLearningService } from '../../src/application/activity-attempts/activity-learning.service'
import {
  ActivityAssessmentGradeNotFoundError,
  ActivityAssessmentGradeNotGradableError,
} from '../../src/domain/activity-attempts/activity-assessment-grade.errors'
import {
  type AssessmentGradeFacts,
  assertAssessmentGradable,
} from '../../src/domain/activity-attempts/assessment-grade-rules'
import type {
  ActivityAssessmentGradeCommand,
  ActivityAssessmentGradeRow,
} from '../../src/domain/ports/activity-assessment-grades.port'
import { activityLearningRoutes } from '../../src/interfaces/http/routes/activity-learning.routes'

// A nota do responsável no item c da 2ª fase da OBMEP do Inventor (18/12/2026), com fakes.

const NOW = new Date('2026-12-18T16:00:00.000Z')
const clock = () => NOW
const TOKEN = 'token-interno-de-teste'
const FAMILY_C = 'simulado-inventor:obmep-1-fase-2:q1:c'

function fixture(allowed = true) {
  const profileId = randomUUID()
  const parent = { userId: randomUUID(), sessionId: randomUUID() }
  const requests: GuardianAuthorizationRequest[] = []
  const stored = new Map<string, ActivityAssessmentGradeRow & { gradedBy: string }>()
  const commands: ActivityAssessmentGradeCommand[] = []
  const service = new ActivityLearningService({
    attempts: {
      learner: async () => ({ profileId }) as never,
      readLicense: async () => null as never,
    },
    repository: {
      inLearnerRead: (async () => {
        throw new Error('a nota não passa pela criança')
      }) as never,
      inGuardianRead: (async () => {
        throw new Error('a nota não é uma leitura')
      }) as never,
    },
    learning: {
      report: async () => {
        throw new Error('sem relatório aqui')
      },
      candidates: async () => ({ items: [], next: null }),
      assessmentReports: async () => new Map(),
    },
    guardian: {
      authorize: async (request) => {
        requests.push(request)
        return {
          ...request,
          allowed,
          authorizationVersion: allowed ? 1 : null,
          validUntil: new Date(NOW.getTime() + 2_000).toISOString(),
        }
      },
    },
    // A gravação de verdade confere tudo no SQL (`assertAssessmentGradable`); aqui só a troca.
    grades: {
      grade: async (command, window) => {
        window.assertCurrent()
        expect(Date.parse(window.validUntil)).toBeGreaterThan(NOW.getTime())
        commands.push(command)
        const row = {
          attemptId: command.attemptId,
          stepId: command.stepId,
          points: command.points,
          gradedAt: command.at,
          gradedBy: command.gradedBy,
        }
        stored.set(`${command.attemptId}:${command.stepId}`, row)
        return row
      },
    },
    clock,
  })
  return { service, profileId, parent, requests, stored, commands }
}

test('a nota pede `read_progress` atual e grava com a conta do responsável; trocar substitui', async () => {
  const f = fixture()
  const attemptId = randomUUID().toUpperCase()
  const stepId = randomUUID()
  const first = await f.service.grade(f.parent, f.profileId, attemptId, stepId, { points: 6 })
  expect(first).toEqual({
    attemptId: attemptId.toLowerCase(),
    stepId,
    points: 6,
    gradedAt: NOW.toISOString(),
  })
  expect(f.requests).toEqual([
    { actor: f.parent, profileId: f.profileId, permission: 'read_progress' },
  ])
  expect(f.commands[0]).toMatchObject({
    profileId: f.profileId,
    attemptId: attemptId.toLowerCase(),
    gradedBy: f.parent.userId,
    points: 6,
  })
  const second = await f.service.grade(f.parent, f.profileId, attemptId, stepId, { points: 10 })
  expect(second.points).toBe(10)
  expect([...f.stored.values()].map((row) => row.points)).toEqual([10])
})

test('nota fora de 10, 6, 2 e 0, ou com outro campo, nem chega à guarda', async () => {
  const f = fixture()
  for (const body of [{ points: 7 }, { points: '10' }, {}, { points: 10, profileId: randomUUID() }])
    await expect(
      f.service.grade(f.parent, f.profileId, randomUUID(), randomUUID(), body),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
  expect(f.requests).toEqual([])
  expect(f.commands).toEqual([])
})

test('sem a guarda (ou sem a permissão) é "não encontrado", e nada é gravado', async () => {
  const f = fixture(false)
  await expect(
    f.service.grade(f.parent, f.profileId, randomUUID(), randomUUID(), { points: 2 }),
  ).rejects.toMatchObject({ code: 'CONTENT_NOT_FOUND' })
  expect(f.commands).toEqual([])
})

const step = (change: Record<string, unknown> = {}) => ({
  id: randomUUID(),
  workspace: { kind: 'interactive', interaction: { kind: 'justification' } },
  learning: { problemFamilyKey: FAMILY_C },
  ...change,
})
const facts = (change: Partial<AssessmentGradeFacts> = {}): AssessmentGradeFacts => {
  const profileId = '11111111-1111-4111-8111-111111111111'
  return {
    profileId,
    attempt: { profileId, state: 'completed', completed: true },
    mode: 'assessment',
    step: step(),
    latest: {
      result: 'recorded',
      payload: { submitted: true, state: { kind: 'justification', answer: 'Contei de 4 em 4.' } },
    },
    ...change,
  }
}

test('as conferências: da criança, encerrada, prova, item c explicado e com resposta', () => {
  expect(() => assertAssessmentGradable(facts())).not.toThrow()
  // Só desenho ou só fala também é resposta.
  for (const state of [
    { kind: 'justification', answer: '', drawing: { key: 'k' } },
    { kind: 'justification', answer: ' ', voice: { key: 'k' } },
  ])
    expect(() =>
      assertAssessmentGradable(
        facts({ latest: { result: 'recorded', payload: { submitted: true, state } } }),
      ),
    ).not.toThrow()
  const notFound: Partial<AssessmentGradeFacts>[] = [
    { attempt: null },
    { attempt: { profileId: randomUUID(), state: 'completed', completed: true } },
    { step: null },
  ]
  for (const change of notFound)
    expect(() => assertAssessmentGradable(facts(change))).toThrow(
      ActivityAssessmentGradeNotFoundError,
    )
  const profileId = '11111111-1111-4111-8111-111111111111'
  const notGradable: Partial<AssessmentGradeFacts>[] = [
    { attempt: { profileId, state: 'active', completed: false } },
    { mode: 'mastery' },
    { step: step({ learning: { problemFamilyKey: 'simulado-inventor:obmep-1-fase-2:q1:b' } }) },
    { step: step({ workspace: { kind: 'interactive', interaction: { kind: 'numeric' } } }) },
    { latest: null },
    { latest: { result: 'saved', payload: { submitted: false, state: { answer: 'x' } } } },
    {
      latest: {
        result: 'not_yet',
        payload: { submitted: true, state: { answer: '', blank: true } },
      },
    },
    { latest: { result: 'recorded', payload: { submitted: true, state: { answer: '   ' } } } },
  ]
  for (const change of notGradable)
    expect(() => assertAssessmentGradable(facts(change))).toThrow(
      ActivityAssessmentGradeNotGradableError,
    )
})

test('o relatório do responsável lê a nota e manda a chave só até o BFF', async () => {
  const profileId = randomUUID()
  const attemptId = randomUUID()
  const stepId = randomUUID()
  const item = (letra: 'a' | 'b' | 'c', grade?: number): ActivityAssessmentStepFact => ({
    title: `Item ${letra}`,
    criterion: `Questão 1: Mesas (item ${letra}).`,
    skillKey: null,
    problemFamilyKey: `simulado-inventor:obmep-1-fase-2:q1:${letra}`,
    kind: letra === 'c' ? 'justification' : 'numeric',
    choices: null,
    answerId: null,
    feedbackByChoiceId: null,
    response: {
      result: letra === 'c' ? 'recorded' : 'passed',
      submitted: true,
      choiceId: null,
      summary: 'Resposta registrada: 3.',
      feedback: '',
    },
    ...(grade === undefined ? {} : { grade }),
    ...(letra === 'c'
      ? {
          explained: {
            stepId,
            answer: 'Contei de 4 em 4.',
            drawing: {
              key: `creations/${profileId}/simulado/${attemptId}/${stepId}/desenho.png`,
              width: 640,
              height: 400,
              bytes: 1_000,
            },
            voice: null,
            sampleResponse: 'São 28 lugares.',
            rubric: ['Mostra a conta.'],
          },
        }
      : {}),
  })
  const report = activityAssessmentReport({
    startedAt: '2026-12-18T13:00:00.000Z',
    completedAt: '2026-12-18T14:00:00.000Z',
    steps: [item('a'), item('b'), item('c', 6)],
  })
  const closed = {
    attemptId,
    activityId: randomUUID(),
    revisionId: randomUUID(),
    revisionNumber: 1,
    libraryId: randomUUID(),
    title: 'OBMEP 1 · 2ª fase',
    mode: 'exam' as const,
    state: 'completed',
    startedAt: '2026-12-18T13:00:00.000Z',
    completedAt: '2026-12-18T14:00:00.000Z',
    novelty: 'fresh' as const,
    items: 3,
    submittedItems: 3,
    correctItems: 2,
    recordedExplanations: 1,
    withSupport: false,
    withAccessSupport: false,
    openedHints: 0,
  }
  const service = new ActivityLearningService({
    attempts: {
      learner: async () => ({ profileId }) as never,
      readLicense: async () => null as never,
    },
    repository: {
      inLearnerRead: (async () => {
        throw new Error('não')
      }) as never,
      inGuardianRead: (async (
        _c: unknown,
        _p: string,
        work: (tx: never, b: () => Promise<void>) => unknown,
      ) => work({} as never, async () => {})) as never,
    },
    learning: {
      report: async () => ({
        generatedAt: NOW.toISOString(),
        notice: ACTIVITY_LEARNING_NOTICE,
        skills: [],
        assessments: { items: [closed], next: null },
      }),
      candidates: async () => ({ items: [], next: null }),
      assessmentReports: async () => new Map([[attemptId, report]]),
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
  const parent = { userId: randomUUID(), sessionId: randomUUID() }
  const result = ActivityGuardianLearningReportStoredSchema.parse(
    await service.guardian(parent, profileId, new Date(NOW.getTime() + 60_000).toISOString()),
  )
  const detail = result.assessments.items[0]?.report
  expect(detail?.obmep).toEqual({ points: 4 + 6 + 6, maximum: 20, pendingItems: 0 })
  expect(detail?.questions[2]).toMatchObject({
    grade: 6,
    explained: {
      stepId,
      text: 'Contei de 4 em 4.',
      drawing: { key: `creations/${profileId}/simulado/${attemptId}/${stepId}/desenho.png` },
      gradable: true,
    },
  })
})

test('pela rota HTTP: PUT com {points}, o responsável da sessão própria; suporte não grava', async () => {
  const f = fixture()
  const app = activityLearningRoutes({
    learning: f.service,
    learnerSubject: (() => {
      throw new Error('sem sujeito infantil nesta prova')
    }) as never,
    internalToken: TOKEN,
  })
  const attemptId = randomUUID()
  const stepId = randomUUID()
  const url = `http://members/members/parents/children/${f.profileId}/activity-assessments/${attemptId}/grades/${stepId}`
  const headers = {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-status': 'active',
    'x-auth-user-id': f.parent.userId,
    'x-auth-regular-session-id': f.parent.sessionId,
  }
  const ok = await app.handle(
    new Request(url, { method: 'PUT', headers, body: JSON.stringify({ points: 2 }) }),
  )
  expect(ok.status).toBe(200)
  expect(ok.headers.get('cache-control')).toBe('private, no-store')
  expect(await ok.json()).toMatchObject({ attemptId, stepId, points: 2 })
  const support = await app.handle(
    new Request(url, {
      method: 'PUT',
      headers: { ...headers, 'x-auth-impersonation-mode': 'readonly' },
      body: JSON.stringify({ points: 10 }),
    }),
  )
  expect(support.status).toBeGreaterThanOrEqual(400)
  expect(f.commands).toHaveLength(1)
})
