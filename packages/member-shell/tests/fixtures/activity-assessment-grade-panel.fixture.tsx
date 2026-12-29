import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  ACTIVITY_LEARNING_NOTICE,
  type ActivityAssessmentStepFact,
  activityAssessmentReport,
} from '@sistemazero/core/activity-learning'
import { resetPageSessionIdForTests } from '../../src/lib/session-fetch'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://familia.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { ActivityLearningPanel } = await import(
  '../../src/components/activity-library/activity-learning-panel'
)

// A 2ª fase da OBMEP do Inventor no relatório do responsável: o item c explicado e a nota.
const attemptId = randomUUID()
const stepId = randomUUID()
const item = (
  letra: 'a' | 'b' | 'c',
  result: string,
  support: Record<string, unknown> = {},
): ActivityAssessmentStepFact => ({
  title: `Item ${letra}`,
  criterion: `Questão 1: Mesas e cadeiras (item ${letra}).`,
  skillKey: null,
  problemFamilyKey: `simulado-inventor:obmep-1-fase-2:q1:${letra}`,
  kind: letra === 'c' ? 'justification' : 'numeric',
  choices: null,
  answerId: null,
  feedbackByChoiceId: null,
  response: {
    result,
    submitted: true,
    choiceId: null,
    summary: 'Resposta registrada: 3.',
    feedback: result === 'not_yet' ? 'Confira a conta.' : '',
    ...support,
  },
})
const stored = activityAssessmentReport({
  startedAt: '2026-12-18T13:00:00Z',
  completedAt: '2026-12-18T14:00:00Z',
  steps: [
    item('a', 'passed', { checked: true, clockShown: false }),
    item('b', 'not_yet', { flagged: true, clockShown: true }),
    {
      ...item('c', 'recorded'),
      explained: {
        stepId,
        answer: 'Contei as mesas de 4 em 4.',
        drawing: null,
        voice: null,
        sampleResponse: 'Com 7 mesas há 28 lugares.',
        rubric: ['Mostra a conta das mesas.'],
      },
    },
  ],
})
// O BFF já trocou as chaves (aqui não há desenho nem fala): o contrato do navegador.
const body = {
  generatedAt: '2026-12-18T15:00:00Z',
  notice: ACTIVITY_LEARNING_NOTICE,
  skills: [],
  assessments: {
    items: [
      {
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
        items: 3,
        submittedItems: 3,
        correctItems: 1,
        recordedExplanations: 1,
        withSupport: false,
        withAccessSupport: false,
        openedHints: 0,
        report: stored,
      },
    ],
    next: null,
  },
}

test('o responsável lê o item c, marca a nota e os pontos da 2ª fase mudam na hora', async () => {
  const puts: { url: string; body: unknown; viewer: string | null }[] = []
  const originalFetch = globalThis.fetch
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        const points = JSON.parse(String(init.body)).points
        puts.push({
          url: String(input),
          body: JSON.parse(String(init.body)),
          viewer: new Headers(init.headers).get('x-sz-viewer'),
        })
        return Response.json({ attemptId, stepId, points, gradedAt: '2026-12-18T16:00:00.000Z' })
      }
      return Response.json(body)
    },
    { preconnect: originalFetch.preconnect },
  )
  resetPageSessionIdForTests()
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const endpoint = '/api/familia/children/child/bibliotecas/acompanhamento'
  try {
    await act(async () =>
      root.render(
        <ActivityLearningPanel subjectKey="parent:child" viewerId="parent" endpoint={endpoint} />,
      ),
    )
    const text = () => container.textContent ?? ''
    expect(text().includes('Pontos da 2ª fase')).toBe(true)
    expect(text().includes('4 de 20 pontos')).toBe(true)
    expect(text().includes('1 item c esperando a sua nota')).toBe(true)
    expect(text().includes('Disse que conferiu em 1: acertou 1 delas.')).toBe(true)
    expect(text().includes('Ficou de verificar 1: acertou 0 delas.')).toBe(true)
    expect(text().includes('Deixou o relógio à vista em 1 das 3.')).toBe(true)
    expect(text().includes('Contei as mesas de 4 em 4.')).toBe(true)
    expect(text().includes('Um jeito de resolver')).toBe(true)
    expect(text().includes('Com 7 mesas há 28 lugares.')).toBe(true)
    expect(text().includes('Mostra a conta das mesas.')).toBe(true)
    const buttons = () => [
      ...container.querySelectorAll<HTMLButtonElement>('[aria-label="Nota do item"] button'),
    ]
    expect(buttons().map((button) => button.textContent)).toEqual(['10', '6', '2', '0'])
    expect(buttons().some((button) => button.getAttribute('aria-pressed') === 'true')).toBe(false)
    const six = buttons().find((button) => button.textContent === '6')
    await act(async () => six?.click())
    expect(puts).toEqual([
      { url: `${endpoint}/${attemptId}/notas/${stepId}`, body: { points: 6 }, viewer: 'parent' },
    ])
    expect(text().includes('10 de 20 pontos')).toBe(true)
    expect(text().includes('esperando a sua nota')).toBe(false)
    expect(
      buttons().find((button) => button.getAttribute('aria-pressed') === 'true')?.textContent,
    ).toBe('6')
    // Trocar a nota: a anterior sai da soma.
    const ten = buttons().find((button) => button.textContent === '10')
    await act(async () => ten?.click())
    expect(text().includes('14 de 20 pontos')).toBe(true)
    expect(
      buttons().find((button) => button.getAttribute('aria-pressed') === 'true')?.textContent,
    ).toBe('10')
  } finally {
    await act(async () => root.unmount())
    container.remove()
    globalThis.fetch = originalFetch
    resetPageSessionIdForTests()
  }
})
