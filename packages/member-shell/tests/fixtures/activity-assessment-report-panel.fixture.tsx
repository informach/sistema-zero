import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { EXPLORADOR_BASICO_STOPS } from '@sistemazero/core/activity-games/explorador-basico'
import {
  ACTIVITY_LEARNING_NOTICE,
  type ActivityAssessmentStepFact,
  activityAssessmentReport,
  EXPLORADOR_SIMULADO_REPORT_NOTE,
} from '@sistemazero/core/activity-learning'
import { resetPageSessionIdForTests } from '../../src/lib/session-fetch'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://familia.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { ActivityLearningPanel } = await import(
  '../../src/components/activity-library/activity-learning-panel'
)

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
  lesson: number,
  choiceId: string,
  family = 'simulado-explorador:mirim-1-fase-1',
): ActivityAssessmentStepFact => ({
  title: `Questão ${number}`,
  criterion: `Questão ${number}: Tema da questão ${number}.`,
  skillKey: `explorador-aula-${String(lesson).padStart(2, '0')}`,
  problemFamilyKey: family,
  kind: 'choice',
  choices,
  answerId: 'a',
  feedbackByChoiceId: { b: 'Trocou dezenas e unidades: as 4 dezenas valem 40.' },
  response: {
    result: choiceId === 'a' ? 'passed' : 'not_yet',
    submitted: true,
    choiceId,
    summary: '',
    feedback: '',
  },
})
const item = (title: string, state: 'completed' | 'in_progress', report: unknown) => ({
  attemptId: randomUUID(),
  activityId: randomUUID(),
  revisionId: randomUUID(),
  revisionNumber: 1,
  libraryId: randomUUID(),
  title,
  mode: 'exam',
  state,
  startedAt: '2026-12-17T13:00:00Z',
  completedAt: state === 'completed' ? '2026-12-17T13:41:00Z' : null,
  novelty: 'fresh',
  items: 3,
  submittedItems: 3,
  correctItems: state === 'completed' ? 1 : null,
  recordedExplanations: state === 'completed' ? 0 : null,
  withSupport: false,
  withAccessSupport: false,
  openedHints: 0,
  report,
})

test('o simulado encerrado ganha "Ver o relatório" com números, tabela, jogos e a nota', async () => {
  const mirim = activityAssessmentReport({
    startedAt: '2026-12-17T13:00:00Z',
    completedAt: '2026-12-17T13:41:00Z',
    steps: [step(1, 1, 'a'), step(2, 8, 'b'), step(3, 9, 'blank')],
  })
  const canguru = activityAssessmentReport({
    startedAt: '2026-12-17T13:00:00Z',
    completedAt: '2026-12-17T14:05:00Z',
    steps: [
      step(1, 1, 'a', 'simulado-explorador:adaptado-canguru-p:3pts'),
      step(2, 2, 'b', 'simulado-explorador:adaptado-canguru-p:5pts'),
      step(3, 3, 'blank', 'simulado-explorador:adaptado-canguru-p:4pts'),
    ],
  })
  const body = {
    generatedAt: '2026-12-17T14:00:00Z',
    notice: ACTIVITY_LEARNING_NOTICE,
    skills: [],
    assessments: {
      items: [
        item('Simulado · Mirim 1 · 1ª fase', 'completed', mirim),
        item('Simulado · Canguru P', 'completed', canguru),
        item('Simulado · Mirim 1 · 2ª fase', 'in_progress', null),
      ],
      next: null,
    },
  }
  const originalFetch = globalThis.fetch
  globalThis.fetch = Object.assign(async () => Response.json(body), {
    preconnect: originalFetch.preconnect,
  })
  resetPageSessionIdForTests()
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  try {
    await act(async () =>
      root.render(
        <ActivityLearningPanel
          subjectKey="parent:child"
          viewerId="parent"
          endpoint="/api/familia/children/child/bibliotecas/acompanhamento"
        />,
      ),
    )
    const summaries = [...container.querySelectorAll('summary')].filter(
      (node) => node.textContent === 'Ver o relatório',
    )
    // Só os dois encerrados; o em andamento continua sem resultado.
    expect(summaries.length).toBe(2)
    const [first, second] = [...container.querySelectorAll('details')].filter((node) =>
      node.querySelector('summary')?.textContent?.includes('Ver o relatório'),
    )
    const text = first?.textContent ?? ''
    expect(text.includes('1 de 3')).toBe(true)
    expect(text.includes('41 min')).toBe(true)
    expect(text.includes('Tema da questão 2')).toBe(true)
    expect(text.includes('aula 08')).toBe(true)
    expect(text.includes('B · 524')).toBe(true)
    expect(text.includes('em branco')).toBe(true)
    expect(text.includes('certa: A')).toBe(true)
    expect(text.includes('Trocou dezenas e unidades: as 4 dezenas valem 40.')).toBe(true)
    expect(text.includes('O que fazer agora')).toBe(true)
    for (const lesson of [8, 9]) {
      const stop = EXPLORADOR_BASICO_STOPS.find((entry) => entry.number === lesson)!
      expect(text.includes(`Jogo 0${lesson} · ${stop.title}`)).toBe(true)
      expect(text.includes(stop.home!)).toBe(true)
    }
    // A aula da certa não entra no que fazer agora.
    const firstStop = EXPLORADOR_BASICO_STOPS.find((entry) => entry.number === 1)!
    expect(text.includes(`Jogo 01 · ${firstStop.title}`)).toBe(false)
    expect(text.includes(EXPLORADOR_SIMULADO_REPORT_NOTE)).toBe(true)
    expect(text.includes('regra do Canguru')).toBe(false)
    const other = second?.textContent ?? ''
    // 24 + 3 − 1,25 + 0 = 25,75 de 24 + 12 = 36.
    expect(other.includes('Pontos pela regra do Canguru')).toBe(true)
    expect(other.includes('25,75 de 36')).toBe(true)
    expect(other.includes('1 h 05 min')).toBe(true)
  } finally {
    await act(async () => root.unmount())
    container.remove()
    globalThis.fetch = originalFetch
    resetPageSessionIdForTests()
  }
})
