import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  ActivityAssessmentReportSchema,
  type ActivityAssessmentStepFact,
  activityAssessmentReport,
} from '@sistemazero/core/activity-learning'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://familia.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { ActivityAssessmentReportView } = await import(
  '../../src/components/activity-library/activity-assessment-report'
)

// O Simulado do Visionário no relatório do responsável, pelo nível que a pessoa escolheu: só que fez
// a prova, acertos e tempo (o padrão) ou também o processo. Nunca o tempo de cada questão nem o Ouvir.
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
  choiceId: string,
  support: Record<string, unknown>,
): ActivityAssessmentStepFact => ({
  title: `Questão ${number}`,
  criterion: `Questão ${number}: Unidades e ordem de grandeza.`,
  skillKey: 'visionario-aula-36',
  problemFamilyKey: 'simulado-visionario:obmep-3-fase-1',
  kind: 'choice',
  choices,
  answerId: 'a',
  feedbackByChoiceId: { c: 'Contou o dobro.' },
  errorKindByChoiceId: { b: 'relation', c: 'cases', d: 'relation', e: 'relation' },
  estimateBand: 1,
  response: {
    result: choiceId === 'a' ? 'passed' : 'not_yet',
    submitted: true,
    choiceId,
    summary: '',
    feedback: '',
    activeSeconds: 200,
    readAloud: 3,
    ...support,
  },
})
const steps = [
  step(1, 'a', { checkMethod: 'back', checked: true, estimate: 1, consulted: true }),
  step(2, 'c', { estimate: 0, skipReason: 'long' }),
]
const datas = { startedAt: '2026-12-18T13:00:00Z', completedAt: '2026-12-18T15:00:00Z' }
const plano = (mudanca: Record<string, unknown>) => ({
  strategy: 'two_passes',
  goalMinutes: 38,
  shareProcess: false,
  shareLevel: null,
  todaySections: 2,
  ...mudanca,
})

async function render(report: unknown) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () =>
    root.render(
      <ActivityAssessmentReportView report={ActivityAssessmentReportSchema.parse(report)} />,
    ),
  )
  return {
    text: () => container.textContent ?? '',
    done: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

test('acertos e tempo: o plano do dia, os enganos e o tempo por trecho, sem o processo', async () => {
  const view = await render(activityAssessmentReport({ ...datas, steps, plan: plano({}) }))
  try {
    const t = view.text()
    expect(t.includes('Planejou 2 trechos por dia.')).toBe(true)
    expect(t.includes('Contou casos de menos ou de mais: 1')).toBe(true)
    expect(t.includes('A pessoa escolheu mostrar os acertos e o tempo.')).toBe(true)
    expect(t.includes('Tempo por trecho')).toBe(true)
    expect(t.includes('rapidez não é domínio')).toBe(true)
    expect(t.includes('Como fez')).toBe(false)
    expect(t.includes('Estimou antes da conta')).toBe(false)
    expect(t.includes('Ouviu')).toBe(false)
    expect(t.includes('cerca de 3 min')).toBe(false)
  } finally {
    await view.done()
  }
})

test('também o processo: estimativas, consulta e motivos de pular, sem o tempo de cada questão', async () => {
  const view = await render(
    activityAssessmentReport({ ...datas, steps, plan: plano({ shareLevel: 'process' }) }),
  )
  try {
    const t = view.text()
    expect(t.includes('Como fez')).toBe(true)
    expect(t.includes('Estimou antes da conta em 2: acertou a faixa em 1.')).toBe(true)
    expect(t.includes('Abriu a folha de consulta em 1.')).toBe(true)
    expect(t.includes('Pulou 1 porque a conta era longa: acertou 0 depois.')).toBe(true)
    expect(t.includes('estimou na faixa · abriu a consulta')).toBe(true)
    expect(t.includes('Ouviu')).toBe(false)
  } finally {
    await view.done()
  }
})

test('só que fez a prova: nada além da entrega', async () => {
  const view = await render(
    activityAssessmentReport({ ...datas, steps, plan: plano({ shareLevel: 'done' }) }),
  )
  try {
    const t = view.text()
    expect(t.includes('Prova entregue.')).toBe(true)
    expect(t.includes('Acertos')).toBe(false)
    expect(t.includes('Tempo')).toBe(false)
  } finally {
    await view.done()
  }
})
