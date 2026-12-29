import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { LessonPlayerContextValue } from '../../src/components/lesson-player-context'

GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { LessonPlayerProvider } = await import('../../src/components/lesson-player-context')
const { SectionPlatformAction } = await import('../../src/components/section-platform-action')

test('a conferência repete o operationId só quando nenhuma resposta chegou', async () => {
  const originalFetch = globalThis.fetch
  const bodies: { revision: string; operationId: string }[] = []
  const replies: Array<() => Response> = [
    () => {
      throw new TypeError('Failed to fetch')
    },
    () => Response.json({ passed: false, feedback: 'Ainda não.' }),
    () => Response.json({ error: { code: 'CONFLICT', message: 'Mudou.' } }, { status: 409 }),
    () => Response.json({ passed: true, feedback: 'Boa!' }),
  ]
  globalThis.fetch = Object.assign(
    async (_input: RequestInfo | URL, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init?.body)))
      const next = replies.shift()
      if (!next) throw new Error('unexpected request')
      return next()
    },
    { preconnect: originalFetch.preconnect },
  )
  let refreshed = 0
  const player: LessonPlayerContextValue = {
    lessonId: 'lesson',
    courseSlug: 'course',
    viewerWatermark: null,
    viewerId: 'child',
    initialPositionSeconds: null,
    refreshAfterLearning: () => {
      refreshed++
    },
  }
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  await act(async () =>
    root.render(
      <LessonPlayerProvider value={player}>
        <SectionPlatformAction action="change-theme" sectionId="section" revision="revision" />
      </LessonPlayerProvider>,
    ),
  )
  const verify = () =>
    act(async () => {
      const button = [...host.querySelectorAll('button')].find(
        (item) => item.textContent === 'Verificar minha ação',
      )
      if (!button) throw new Error('missing verify button')
      button.click()
      await new Promise((resolve) => setTimeout(resolve, 10))
    })
  try {
    await verify() // rede caiu: nenhuma resposta
    await verify() // repete a mesma conferência
    await verify() // clique novo depois de uma resposta
    await verify() // clique novo depois de uma recusa recebida
    expect(bodies).toHaveLength(4)
    const ids = bodies.map((body) => body.operationId)
    for (const id of ids) expect(id).toMatch(/^[0-9a-f-]{36}$/)
    expect(bodies.every((body) => body.revision === 'revision')).toBe(true)
    expect(ids[1]).toBe(ids[0])
    expect(new Set(ids).size).toBe(3)
    expect(ids[2] === ids[1] || ids[3] === ids[2]).toBe(false)
    expect(refreshed).toBe(1)
    expect(host.textContent?.includes('Boa!')).toBe(true)
  } finally {
    await act(async () => root.unmount())
    globalThis.fetch = originalFetch
  }
})
