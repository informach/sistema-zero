import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const {
  AssessmentResultsPanel,
  approximateMinutes,
  averageCorrectLabel,
  questionTime,
  ratePercent,
  themeLabel,
  typicalErrorLabel,
} = await import('../src/app/admin/bibliotecas/assessment-results-panel')

const activityId = 'a0000000-0000-4000-8000-000000000001'
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

const question = (number: number, extra: Record<string, unknown> = {}) => ({
  number,
  theme: `Tema ${number}`,
  lesson: null,
  correctLetter: 'A',
  correctRate: 0.5,
  blankRate: 0,
  choices: [
    { letter: 'A', text: '7', count: 1 },
    { letter: 'B', text: '12', count: 1 },
  ],
  typicalError: null,
  averageActiveSeconds: null,
  readRate: null,
  ...extra,
})

const revision = (revisionNumber: number, questions: ReturnType<typeof question>[]) => ({
  revisionNumber,
  deliveries: 12,
  total: questions.length,
  averageCorrect: 8.4,
  sections: [{ number: 1, from: 1, to: questions.length, averageActiveSeconds: 540 }],
  questions,
})

async function mount(body: unknown) {
  const requested: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    requested.push(String(input))
    return Response.json(body)
  }) as unknown as typeof fetch
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(<AssessmentResultsPanel activityId={activityId} />))
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  const cleanup = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return { container, requested, cleanup }
}

const rows = (container: HTMLElement) =>
  [...container.querySelectorAll('tbody tr')].map((row) =>
    [...row.querySelectorAll('td')].map((cell) => cell.textContent),
  )

test('os números saem no formato da equipe', () => {
  expect(averageCorrectLabel(8.44, 15)).toBe('8,4 de 15')
  expect(averageCorrectLabel(8, 15)).toBe('8 de 15')
  expect(approximateMinutes(540)).toBe('cerca de 9 min')
  expect(approximateMinutes(20)).toBe('menos de 1 min')
  expect(approximateMinutes(null)).toBe('sem medição')
  expect(questionTime(80)).toBe('1 min 20 s')
  expect(questionTime(45.4)).toBe('45 s')
  expect(questionTime(120)).toBe('2 min')
  expect(questionTime(null)).toBe('—')
  expect(ratePercent(0.62)).toBe('62%')
  expect(ratePercent(null)).toBe('—')
  expect(themeLabel({ theme: 'Soma', lesson: 3 })).toBe('Soma · aula 03')
  expect(themeLabel({ theme: 'Soma', lesson: null })).toBe('Soma')
  expect(
    typicalErrorLabel({
      typicalError: { letter: 'C', text: '1', rate: 0.34, hint: 'Somou 4 e 3' },
    }),
  ).toBe('C · 34% · Somou 4 e 3')
  expect(
    typicalErrorLabel({ typicalError: { letter: 'B', text: '12', rate: 0.5, hint: null } }),
  ).toBe('B · 50%')
  expect(typicalErrorLabel({ typicalError: null })).toBe('—')
})

test('mostra a revisão mais nova: entregas, média, trechos e a tabela por questão', async () => {
  const { container, requested, cleanup } = await mount({
    revisions: [
      revision(3, [
        question(1, {
          theme: 'Soma',
          lesson: 3,
          correctRate: 0.58,
          blankRate: 0.08,
          typicalError: { letter: 'C', text: '1', rate: 0.34, hint: 'Somou 4 e 3' },
          averageActiveSeconds: 80,
          readRate: 0.62,
        }),
        question(2),
      ]),
      revision(2, [question(1, { theme: 'Antiga' })]),
    ],
  })
  try {
    expect(requested).toEqual([`/api/activity-library/activities/${activityId}/assessment-results`])
    const text = container.textContent ?? ''
    expect(text.includes('Resultado do simulado')).toBe(true)
    expect(text.includes('8,4 de 2')).toBe(true)
    expect(text.includes('Trecho 1: cerca de 9 min')).toBe(true)
    expect(
      text.includes(
        'Até 2.000 entregas encerradas mais recentes por revisão, separadas por variante, sem identificar ninguém. O tempo vem do aparelho da criança.',
      ),
    ).toBe(true)
    expect(rows(container)).toEqual([
      ['1', 'Soma · aula 03', '58%', '8%', 'C · 34% · Somou 4 e 3', '1 min 20 s', '62%'],
      ['2', 'Tema 2', '50%', '0%', '—', '—', '—'],
    ])
    const select = container.querySelector('select')
    expect(select === null).toBe(false)
    expect(select?.value).toBe('3')
    await act(async () => {
      if (!select) return
      select.value = '2'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(rows(container)[0]?.[1]).toBe('Antiga')
  } finally {
    await cleanup()
  }
})

test('permite escolher outra prova da mesma revisão sem misturar as questões', async () => {
  const { container, cleanup } = await mount({
    revisions: [
      { ...revision(7, [question(1, { theme: 'Medidas' })]), variantNumber: 1 },
      { ...revision(7, [question(1, { theme: 'Frações' })]), variantNumber: 2 },
    ],
  })
  try {
    const select = container.querySelector('select')!
    expect(select.options[1]?.textContent).toContain('Revisão 7 · Variante 2')
    expect(rows(container)[0]?.[1]).toBe('Medidas')
    await act(async () => {
      select.selectedIndex = 1
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(rows(container)[0]?.[1]).toBe('Frações')
  } finally {
    await cleanup()
  }
})

test('com uma revisão só, sem seletor', async () => {
  const { container, cleanup } = await mount({ revisions: [revision(1, [question(1)])] })
  try {
    expect(container.querySelector('select') === null).toBe(true)
    expect(container.textContent?.includes('Revisão 1')).toBe(true)
  } finally {
    await cleanup()
  }
})

test('sem entrega encerrada, diz que ainda não há; formato estranho vira aviso', async () => {
  const empty = await mount({ revisions: [] })
  try {
    expect(empty.container.textContent?.includes('Nenhuma entrega encerrada ainda.')).toBe(true)
  } finally {
    await empty.cleanup()
  }
  const leaked = await mount({
    revisions: [{ ...revision(1, [question(1)]), profileId: activityId }],
  })
  try {
    expect(leaked.container.querySelector('[role="alert"]')?.textContent).toBe(
      'O resultado veio num formato que esta tela não conhece.',
    )
  } finally {
    await leaked.cleanup()
  }
})
