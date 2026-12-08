import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  ACTIVITY_LEARNING_NOTICE,
  activitySkillObservations,
} from '@sistemazero/core/activity-learning'
import { resetPageSessionIdForTests } from '../../src/lib/session-fetch'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://familia.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { ActivityLearningPanel } = await import(
  '../../src/components/activity-library/activity-learning-panel'
)
function report(label: string) {
  return {
    generatedAt: '2026-12-08T12:00:00Z',
    notice: ACTIVITY_LEARNING_NOTICE,
    skills: activitySkillObservations(
      [
        {
          sourceNamespace: 'test',
          skillKey: label,
          sourceItemId: 'item',
          problemFamilyKey: 'familia',
          purpose: 'independent-practice',
          firstResult: 'passed',
          firstWithSupport: false,
          firstAt: '2026-12-08T12:00:00Z',
          firstMode: 'practice',
          responses: 1,
          supportedResponses: 0,
          accessSupportedResponses: 1,
          recordedResponses: 0,
          lastAt: '2026-12-08T12:00:00Z',
        },
      ],
      [],
    ),
    assessments: { items: [], next: null },
  }
}

test('trocar criança ou responsável descarta a resposta tardia e limpa o relatório anterior', async () => {
  const originalFetch = globalThis.fetch
  const pending: ((response: Response) => void)[] = []
  globalThis.fetch = Object.assign(
    () => new Promise<Response>((resolve) => pending.push(resolve)),
    { preconnect: originalFetch.preconnect },
  )
  resetPageSessionIdForTests()
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = (subject: string, viewer = 'parent-a') =>
    root.render(
      <ActivityLearningPanel
        subjectKey={subject}
        viewerId={viewer}
        endpoint={`/api/children/${subject}/acompanhamento`}
      />,
    )
  try {
    await act(async () => render('first-child'))
    await act(async () => render('second-child'))
    expect(pending).toHaveLength(2)
    await act(async () => {
      pending[1]!(Response.json(report('Evidência da segunda criança')))
    })
    expect(container.textContent).toContain('Evidência da segunda criança')
    await act(async () => {
      pending[0]!(Response.json(report('Evidência da primeira criança')))
    })
    expect(container.textContent).not.toContain('Evidência da primeira criança')
    expect(container.textContent).toContain('Respostas com apoio de acesso')
    expect(container.textContent).toContain('sem pista de solução')
    await act(async () => render('second-child', 'parent-b'))
    expect(container.textContent).not.toContain('Evidência da segunda criança')
    expect(pending).toHaveLength(3)
    await act(async () => {
      pending[2]!(Response.json(report('Vista do responsável atual')))
    })
    expect(container.textContent).toContain('Vista do responsável atual')
    await act(async () => window.dispatchEvent(new Event('sz:session-changed')))
    expect(container.textContent).not.toContain('Vista do responsável atual')
    expect(container.textContent).toContain('A sessão mudou')
  } finally {
    await act(async () => root.unmount())
    container.remove()
    globalThis.fetch = originalFetch
    resetPageSessionIdForTests()
  }
})
