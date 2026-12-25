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

// O Simulado do Arquiteto no relatório do responsável: o plano, os enganos por tipo e o processo
// (como conferiu, o que riscou) só quando a criança escolheu mostrar.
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
  choiceId: string,
  support: Record<string, unknown>,
): ActivityAssessmentStepFact => ({
  title: `Questão ${number}`,
  criterion: `Questão ${number}: Porcentagens sucessivas.`,
  skillKey: 'arquiteto-aula-11',
  problemFamilyKey: 'simulado-arquiteto:obmep-2-fase-1',
  kind: 'choice',
  choices,
  answerId: 'a',
  feedbackByChoiceId: { b: 'O aumento e o desconto não se anulam.' },
  errorKindByChoiceId: { b: 'relation', c: 'question', d: 'test', e: 'question' },
  response: {
    result: choiceId === 'a' ? 'passed' : 'not_yet',
    submitted: true,
    choiceId,
    summary: '',
    feedback: '',
    ...support,
  },
})
const steps = [
  step(1, 'a', { checkMethod: 'back', checked: true }),
  step(2, 'b', { checkMethod: 'estimate', checked: true, struck: ['a'] }),
]
const datas = { startedAt: '2026-12-18T13:00:00Z', completedAt: '2026-12-18T15:00:00Z' }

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

test('sem a escolha da criança, o adulto vê o plano e os enganos, não o processo', async () => {
  const view = await render(
    activityAssessmentReport({
      ...datas,
      steps,
      plan: { strategy: 'two_passes', goalMinutes: 38, shareProcess: false },
    }),
  )
  try {
    expect(view.text().includes('Fez em duas voltas')).toBe(true)
    expect(view.text().includes('meta de 38 min por trecho')).toBe(true)
    expect(view.text().includes('Usou uma relação que não vale: 1')).toBe(true)
    expect(view.text().includes('ficam com a pessoa, até ela escolher mostrar')).toBe(true)
    expect(view.text().includes('Conferiu por')).toBe(false)
    expect(view.text().includes('Estimou')).toBe(false)
    expect(view.text().includes('riscou a certa')).toBe(false)
  } finally {
    await view.done()
  }
})

test('com a escolha da criança, aparecem como conferiu e o que riscou', async () => {
  const view = await render(
    activityAssessmentReport({
      ...datas,
      steps,
      plan: { strategy: 'order', goalMinutes: 45, shareProcess: true },
    }),
  )
  try {
    expect(view.text().includes('Fez na ordem')).toBe(true)
    expect(view.text().includes('Conferiu por')).toBe(true)
    expect(view.text().includes('Fez a conta de volta em 1: acertou 1.')).toBe(true)
    expect(view.text().includes('Estimou em 1: acertou 0.')).toBe(true)
    expect(view.text().includes('Riscou a alternativa certa em 1')).toBe(true)
    expect(view.text().includes('ficam com a pessoa')).toBe(false)
  } finally {
    await view.done()
  }
})

test('a prova de Computação não fala em meta de tempo nem em conta de volta', async () => {
  const view = await render(
    activityAssessmentReport({
      ...datas,
      steps: steps.map((fact, index) => ({
        ...fact,
        problemFamilyKey: `simulado-arquiteto:computacao:q-${index + 1}`,
      })),
      plan: { strategy: 'order', goalMinutes: 38, shareProcess: true },
    }),
  )
  try {
    expect(view.text().includes('Fez na ordem, uma de cada vez.')).toBe(true)
    expect(view.text().includes('Refez o raciocínio em 1: acertou 1.')).toBe(true)
    expect(view.text().includes('meta')).toBe(false)
    expect(view.text().includes('conta de volta')).toBe(false)
  } finally {
    await view.done()
  }
})
