import { expect, test } from 'bun:test'
import { demoResumeUrl } from '@sistemazero/member-shell/lib/demo-resume'
import { demoDocumentRead } from '@/lib/demo-document'

const url = demoResumeUrl('/api/familia/children/a/bibliotecas/demonstracoes', 'r', 'v')

function documentRead(hidden = false) {
  const events = new EventTarget()
  const node: {
    dataset: { url: string; viewer: string }
    takeRead?: (
      target: string,
      viewer: string,
      session: string,
      active: AbortSignal,
    ) => Promise<Response | null> | undefined
  } = { dataset: { url, viewer: 'a' } }
  const calls: RequestInit[] = []
  const doc = { currentScript: node, querySelector: () => ({ content: 'session' }), hidden }
  const answer = Response.json({ demo: null })
  const read = async (path: string, init: RequestInit) => {
    expect(path).toBe(url)
    calls.push(init)
    return answer
  }
  new Function('document', 'window', 'fetch', demoDocumentRead)(doc, events, read)
  const controller = new AbortController()
  return {
    answer,
    controller,
    calls,
    events,
    take: (path = url, viewer = 'a', session = 'session') =>
      node.takeRead?.(path, viewer, session, controller.signal),
  }
}

test('apenas uma leitura antecipada, sem cache, para a mesma abertura', async () => {
  const { answer, controller, calls, take } = documentRead()
  expect(calls).toHaveLength(1)
  expect(calls[0]).toMatchObject({
    method: 'GET',
    cache: 'no-store',
    mode: 'same-origin',
    headers: { 'x-sz-session': 'session', 'x-sz-viewer': 'a' },
  })
  expect(await take()).toBe(answer)
  expect(take()).toBeUndefined()
  controller.abort()
  expect(calls[0]?.signal?.aborted).toBe(true)
  expect(documentRead(true).calls).toHaveLength(0)
})

test('não reaproveita a leitura entre variantes, adultos ou sessões', () => {
  for (const [path, viewer, session] of [
    [`${url}2`, 'a', 'session'],
    [url, 'b', 'session'],
    [url, 'a', 'other'],
  ]) {
    const { calls, take } = documentRead()
    expect(take(path, viewer, session)).toBeUndefined()
    expect(calls[0]?.signal?.aborted).toBe(true)
    expect(take()).toBeUndefined()
  }
})

test('descarta o resultado se a sessão ou a página mudar antes da montagem', () => {
  for (const type of ['sz:session-changed', 'pagehide', 'storage']) {
    const { events, take, calls } = documentRead()
    events.dispatchEvent(new Event(type))
    expect(take()).toBeUndefined()
    expect(calls[0]?.signal?.aborted).toBe(true)
  }
})
