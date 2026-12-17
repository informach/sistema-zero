import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ACTIVITY_LEARNING_NOTICE,
  activityAssessmentReport,
} from '@sistemazero/core/activity-learning'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createActivityLearningRoutes } = await import('../src/routes/activity-learning')
const student: SessionUser = {
  id: randomUUID(),
  email: 'fixture@example.invalid',
  firstName: 'Fixture',
  lastName: '',
  role: 'customer',
  status: 'active',
  kids: { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
  activeProfile: { accountId: randomUUID() },
}
const parent: SessionUser = {
  ...student,
  id: randomUUID(),
  kids: undefined,
  activeProfile: undefined,
  regularSessionId: randomUUID(),
}
const empty = {
  generatedAt: '2026-12-08T12:00:00Z',
  notice: ACTIVITY_LEARNING_NOTICE,
  skills: [],
  assessments: { items: [], next: null },
}
const request = (query = '', who = student) =>
  new Request(`http://fixture/api/acompanhamento${query}`, {
    headers: {
      'x-sz-session': who.kids?.sessionId ?? who.regularSessionId ?? '',
      'x-sz-viewer': who.id,
    },
  })

test('sessão atual, cursor fechado e respostas privadas; nenhum perfil vem do navegador', async () => {
  const calls: string[] = []
  const routes = createActivityLearningRoutes({
    session: { getSession: async () => student },
    gateway: async (path) => {
      calls.push(path)
      return { status: 200, body: empty }
    },
  })
  const response = await routes.mine.GET(request())
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual(empty)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  for (const query of [
    `?profileId=${randomUUID()}`,
    '?before=2026-12-08T10:00:00Z',
    '?before=x&before=y',
  ])
    expect((await routes.mine.GET(request(query))).status).toBe(400)
  expect((await routes.mine.GET(new Request('http://fixture/read'))).status).toBe(409)
  expect(calls).toEqual(['/members/activity-learning'])
})

test('responsável deve provar documento e sessão próprios, a guarda permanece no Members', async () => {
  const child = randomUUID(),
    calls: string[] = []
  const routes = createActivityLearningRoutes({
    session: { getSession: async () => parent },
    gateway: async (path) => {
      calls.push(path)
      return { status: 403, body: { error: { message: 'detalhe privado do serviço' } } }
    },
  })
  const params = { params: Promise.resolve({ profileId: child }) }
  expect((await routes.guardian.GET(request('', student), params)).status).toBe(403)
  const stale = new Request('http://fixture/read', {
    headers: { 'x-sz-viewer': parent.id, 'x-sz-session': randomUUID() },
  })
  expect((await routes.guardian.GET(stale, params)).status).toBe(409)
  const denied = await routes.guardian.GET(request('', parent), params)
  expect(denied.status).toBe(403)
  expect(await denied.text()).not.toContain('detalhe privado')
  expect(calls).toEqual([`/members/parents/children/${child}/activity-learning`])
})

test('pontuação prematura e contrato inválido não vazam como sucesso', async () => {
  const assessment = {
    attemptId: randomUUID(),
    activityId: randomUUID(),
    revisionId: randomUUID(),
    revisionNumber: 1,
    libraryId: randomUUID(),
    title: 'Prova',
    mode: 'exam',
    state: 'active',
    startedAt: empty.generatedAt,
    completedAt: null,
    novelty: 'fresh',
    items: 1,
    submittedItems: 1,
    correctItems: 1,
    recordedExplanations: 0,
    withSupport: false,
    withAccessSupport: false,
    openedHints: 0,
  }
  const routes = createActivityLearningRoutes({
    session: { getSession: async () => student },
    gateway: async () => ({
      status: 200,
      body: { ...empty, assessments: { items: [assessment], next: null } },
    }),
  })
  const result = await routes.mine.GET(request())
  expect(result.status).toBe(503)
  expect(await result.text()).not.toContain('correctItems')
})

test('catálogo de avaliações exige biblioteca; sessão escolar e conta adulta não acessam rota infantil', async () => {
  let calls = 0
  const gateway = async () => {
    calls++
    return { status: 200, body: { items: [], next: null } }
  }
  const routes = createActivityLearningRoutes({
    session: { getSession: async () => student },
    gateway,
  })
  expect((await routes.candidates.GET(request())).status).toBe(400)
  expect((await routes.candidates.GET(request(`?libraryId=${randomUUID()}`))).status).toBe(200)
  const school: SessionUser = {
    ...student,
    kids: {
      kind: 'school',
      sessionId: randomUUID(),
      deviceId: randomUUID(),
      institutionId: randomUUID(),
      badgeId: randomUUID(),
    },
  }
  for (const who of [null, parent, school]) {
    const denied = createActivityLearningRoutes({
      session: { getSession: async () => who },
      gateway,
    })
    expect((await denied.mine.GET(request())).status).toBe(who ? 403 : 401)
  }
  expect(calls).toBe(1)
})

test('avaliação de outra biblioteca não cruza o contrato da consulta autorizada', async () => {
  const libraryId = randomUUID()
  const routes = createActivityLearningRoutes({
    session: { getSession: async () => student },
    gateway: async () => ({
      status: 200,
      body: {
        items: [
          {
            activityId: randomUUID(),
            revisionId: randomUUID(),
            variantId: randomUUID(),
            libraryId: randomUUID(),
            title: 'Outra biblioteca',
            mode: 'exam',
            items: 3,
            skillCount: 1,
            estimatedMinutes: 10,
            novelty: 'fresh',
          },
        ],
        next: null,
      },
    }),
  })
  expect((await routes.candidates.GET(request(`?libraryId=${libraryId}`))).status).toBe(503)
})

test('o relatório por questão passa só na rota do responsável; na da criança reprova a leitura', async () => {
  const report = activityAssessmentReport({
    startedAt: '2026-12-17T13:00:00Z',
    completedAt: '2026-12-17T13:41:00Z',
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
        ],
        answerId: 'a',
        feedbackByChoiceId: { b: 'Trocou dezenas e unidades.' },
        response: { result: 'not_yet', submitted: true, choiceId: 'b', summary: '', feedback: '' },
      },
    ],
  })
  const closed = {
    attemptId: randomUUID(),
    activityId: randomUUID(),
    revisionId: randomUUID(),
    revisionNumber: 1,
    libraryId: randomUUID(),
    title: 'Simulado · Mirim 1 · 1ª fase',
    mode: 'exam',
    state: 'completed',
    startedAt: '2026-12-17T13:00:00Z',
    completedAt: '2026-12-17T13:41:00Z',
    novelty: 'fresh',
    items: 1,
    submittedItems: 1,
    correctItems: 0,
    recordedExplanations: 0,
    withSupport: false,
    withAccessSupport: false,
    openedHints: 0,
    report,
  }
  const body = { ...empty, assessments: { items: [closed], next: null } }
  const gateway = async () => ({ status: 200, body })
  const guardian = createActivityLearningRoutes({
    session: { getSession: async () => parent },
    gateway,
  })
  const ok = await guardian.guardian.GET(request('', parent), {
    params: Promise.resolve({ profileId: randomUUID() }),
  })
  expect(ok.status).toBe(200)
  expect((await ok.json()).assessments.items[0].report.questions[0].errorHint).toBe(
    'Trocou dezenas e unidades.',
  )
  const learner = createActivityLearningRoutes({
    session: { getSession: async () => student },
    gateway,
  })
  const leaked = await learner.mine.GET(request())
  expect(leaked.status).toBe(503)
  expect(await leaked.text()).not.toContain('Trocou dezenas')
})
