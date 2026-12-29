import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { MeasurementsPanel, measurementLabels, recordedVisibleTime } = await import(
  '../src/app/admin/bibliotecas/measurements-panel'
)

const activityId = 'a0000000-0000-4000-8000-000000000001'
const revisionId = 'b0000000-0000-4000-8000-000000000002'
const variantId = 'c0000000-0000-4000-8000-000000000003'
const playStep = 'd0000000-0000-4000-8000-000000000004'
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

test('o tempo visível somado sai em minutos e segundos', () => {
  expect(recordedVisibleTime({ seconds: 0, timeReports: 0 })).toBe('—')
  expect(recordedVisibleTime({ seconds: 90, timeReports: 2 })).toBe('1 min 30 s')
  expect(recordedVisibleTime({ seconds: 250, timeReports: 2 })).toBe('4 min 10 s')
})

test('o painel mostra a soma por etapa com os nomes do rascunho, sem perfil', async () => {
  const requested: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    requested.push(String(input))
    return Response.json({
      activityId,
      since: '2026-09-06',
      rows: [
        {
          revisionId,
          revisionNumber: 2,
          variantId,
          stepId: playStep,
          stage: 'play',
          afterCompletion: true,
          rounds: 8,
          correctRounds: 6,
          firstTryRounds: 2,
          seconds: 240,
          timeReports: 4,
          days: 3,
        },
      ],
    })
  }) as unknown as typeof fetch
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  try {
    await act(async () =>
      root.render(
        <MeasurementsPanel
          activityId={activityId}
          labels={measurementLabels([
            { id: variantId, title: 'Em casa', steps: [{ id: playStep, title: 'Jogar' }] },
          ])}
        />,
      ),
    )
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(requested).toEqual([`/api/activity-library/activities/${activityId}/measurements`])
    const cells = [...container.querySelectorAll('tbody td')].map((cell) => cell.textContent)
    expect(cells).toEqual([
      '2',
      'Em casa',
      'Jogar',
      'Depois de concluir',
      '8',
      '75%',
      '25%',
      '4 min 0 s',
      '3',
    ])
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})

test('sem medição, o painel diz que ainda não há', async () => {
  globalThis.fetch = (async () =>
    Response.json({ activityId, since: '2026-09-06', rows: [] })) as unknown as typeof fetch
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  try {
    await act(async () =>
      root.render(
        <MeasurementsPanel activityId={activityId} labels={{ variants: {}, steps: {} }} />,
      ),
    )
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(container.textContent?.includes('Ainda não há medição desta atividade.')).toBe(true)
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})
