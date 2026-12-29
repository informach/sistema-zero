import { describe, expect, mock, test } from 'bun:test'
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

describe('a questão explicada e a nota do item c (2ª fase da OBMEP do Inventor)', () => {
  const profileId = randomUUID()
  const attemptId = randomUUID()
  const stepId = randomUUID()
  const drawingKey = `creations/${profileId}/simulado/${attemptId}/${stepId}/desenho.png`
  const voiceKey = `creations/${profileId}/simulado/${attemptId}/${stepId}/fala.webm`
  const guardianBody = () => {
    const report = activityAssessmentReport({
      startedAt: '2026-12-18T13:00:00Z',
      completedAt: '2026-12-18T14:00:00Z',
      steps: [
        {
          title: 'Item c',
          criterion: 'Questão 1: Mesas (item c).',
          skillKey: null,
          problemFamilyKey: 'simulado-inventor:obmep-1-fase-2:q1:c',
          kind: 'justification',
          choices: null,
          answerId: null,
          feedbackByChoiceId: null,
          response: {
            result: 'recorded',
            submitted: true,
            choiceId: null,
            summary: 'Justificativa registrada.',
            feedback: '',
          },
          grade: 6,
          explained: {
            stepId,
            answer: 'Contei de 4 em 4.',
            drawing: { key: drawingKey, width: 640, height: 400, bytes: 9_000 },
            voice: { key: voiceKey, seconds: 8, bytes: 40_000 },
            sampleResponse: 'São 28 lugares.',
            rubric: ['Mostra a conta.'],
          },
        },
      ],
    })
    const item = {
      attemptId,
      activityId: randomUUID(),
      revisionId: randomUUID(),
      revisionNumber: 1,
      libraryId: randomUUID(),
      title: 'OBMEP 1 · 2ª fase',
      mode: 'exam',
      state: 'completed',
      startedAt: '2026-12-18T13:00:00Z',
      completedAt: '2026-12-18T14:00:00Z',
      novelty: 'fresh',
      items: 1,
      submittedItems: 1,
      correctItems: 0,
      recordedExplanations: 1,
      withSupport: false,
      withAccessSupport: false,
      openedHints: 0,
      report,
    }
    return { ...empty, assessments: { items: [item], next: null } }
  }

  test('o BFF troca as chaves por links de 10 min; link que falha vira nulo', async () => {
    const asked: [string, string][] = []
    const routes = createActivityLearningRoutes({
      session: { getSession: async () => parent },
      gateway: async () => ({ status: 200, body: guardianBody() }),
      links: {
        link: async (key, type) => {
          asked.push([key, type])
          if (key.endsWith('.webm')) throw new Error('sem link')
          return `https://r2.example.invalid/assinado?k=${asked.length}`
        },
      },
    })
    const response = await routes.guardian.GET(request('', parent), {
      params: Promise.resolve({ profileId }),
    })
    expect(response.status).toBe(200)
    const text = await response.text()
    expect(text).not.toContain('creations/')
    const question = JSON.parse(text).assessments.items[0].report.questions[0]
    expect(question.grade).toBe(6)
    expect(question.explained).toEqual({
      stepId,
      text: 'Contei de 4 em 4.',
      drawing: { url: 'https://r2.example.invalid/assinado?k=1', width: 640, height: 400 },
      voice: null,
      sampleResponse: 'São 28 lugares.',
      rubric: ['Mostra a conta.'],
      gradable: true,
    })
    expect(asked).toEqual([
      [drawingKey, 'image/png'],
      [voiceKey, 'audio/webm'],
    ])
  })

  const gradeRequest = (who: SessionUser, body: unknown) =>
    new Request('http://fixture/api/nota', {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        'x-sz-session': who.kids?.sessionId ?? who.regularSessionId ?? '',
        'x-sz-viewer': who.id,
      },
      body: JSON.stringify(body),
    })
  const params = { params: Promise.resolve({ profileId, attemptId, stepId }) }

  test('a nota vai com a sessão do responsável; suporte só lê; fora dos níveis não sai', async () => {
    const calls: { path: string; method: string; body: unknown }[] = []
    const gateway = async (path: string, options: { method: string; body?: unknown }) => {
      calls.push({ path, method: options.method, body: options.body })
      return {
        status: 200,
        body: { attemptId, stepId, points: 10, gradedAt: '2026-12-18T16:00:00.000Z' },
      }
    }
    const routes = createActivityLearningRoutes({
      session: { getSession: async () => parent },
      gateway,
    })
    const ok = await routes.grade.PUT(gradeRequest(parent, { points: 10 }), params)
    expect(ok.status).toBe(200)
    expect(await ok.json()).toMatchObject({ points: 10, stepId })
    expect(calls).toEqual([
      {
        path: `/members/parents/children/${profileId}/activity-assessments/${attemptId}/grades/${stepId}`,
        method: 'PUT',
        body: { points: 10 },
      },
    ])
    expect((await routes.grade.PUT(gradeRequest(parent, { points: 7 }), params)).status).toBe(400)
    const support: SessionUser = { ...parent, act: { sub: randomUUID(), mode: 'readonly' } }
    const supportRoutes = createActivityLearningRoutes({
      session: { getSession: async () => support },
      gateway,
    })
    expect(
      (await supportRoutes.grade.PUT(gradeRequest(support, { points: 2 }), params)).status,
    ).toBe(403)
    const kidRoutes = createActivityLearningRoutes({
      session: { getSession: async () => student },
      gateway,
    })
    expect((await kidRoutes.grade.PUT(gradeRequest(student, { points: 2 }), params)).status).toBe(
      403,
    )
    expect(calls).toHaveLength(1)
  })

  test('a recusa do Members não vaza o detalhe', async () => {
    const routes = createActivityLearningRoutes({
      session: { getSession: async () => parent },
      gateway: async () => ({
        status: 409,
        body: { error: { code: 'ACTIVITY_ASSESSMENT_GRADE_NOT_GRADABLE', message: 'detalhe' } },
      }),
    })
    const refused = await routes.grade.PUT(gradeRequest(parent, { points: 6 }), params)
    expect(refused.status).toBe(409)
    expect(await refused.text()).not.toContain('detalhe')
  })
})

test('simulados do mapa recuperam um 503 transitório na mesma biblioteca e no mesmo orçamento', async () => {
  const libraryId = randomUUID()
  const req = request(`?libraryId=${libraryId}`)
  const waits: number[] = []
  const routes = createActivityLearningRoutes({
    session: { getSession: async () => student },
    gateway: async (path, options) => {
      expect(path).toBe('/members/activity-assessments')
      expect(options.method).toBe('GET')
      expect(options.query).toEqual({ libraryId })
      expect(options.signal).toBe(req.signal)
      waits.push(options.timeoutMs)
      return waits.length === 1
        ? { status: 503, body: null }
        : { status: 200, body: { items: [], next: null } }
    },
  })
  const response = await routes.candidates.GET(req)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toEqual({ items: [], next: null })
  expect(waits).toHaveLength(2)
  expect(waits[1]).toBeLessThanOrEqual(5500)
})

test('recusas, espera explícita e relatórios não repetem a consulta', async () => {
  for (const [route, status, retryAfter] of [
    ['candidates', 403, undefined],
    ['candidates', 429, undefined],
    ['candidates', 503, '2'],
    ['mine', 503, undefined],
  ] as const) {
    let calls = 0
    const routes = createActivityLearningRoutes({
      session: { getSession: async () => student },
      gateway: async () => {
        calls++
        return { status, body: null, retryAfter }
      },
    })
    const query = route === 'mine' ? '' : `?libraryId=${randomUUID()}`
    expect((await routes[route].GET(request(query))).status).toBe(status)
    expect(calls).toBe(1)
  }
})
