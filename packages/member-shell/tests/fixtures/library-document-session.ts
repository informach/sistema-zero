import { expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { SessionUser } from '../../src/lib/types'

GlobalRegistrator.register({ url: 'http://familia.test/aprender/bibliotecas' })
mock.module('server-only', () => ({}))
const { createGuardianLibraryRoutes } = await import('../../src/routes/activity-player')
const { sessionFetch } = await import('../../src/lib/session-fetch')
const originalSid = crypto.randomUUID()
const actor: SessionUser = {
  id: crypto.randomUUID(),
  email: 'synthetic@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: originalSid,
}
const profileId = crypto.randomUUID(),
  revisionId = crypto.randomUUID()
const meta = document.createElement('meta')
meta.name = 'sz-session'
meta.content = originalSid
document.head.append(meta)
let writes = 0,
  signaled = 0
/** Estas provas não leem nem gravam projeto: o bucket recusa qualquer uso. */
const noStorage = {
  read: async () => {
    throw new Error('sem bucket nesta prova')
  },
  create: async () => {
    throw new Error('sem bucket nesta prova')
  },
}
const routes = createGuardianLibraryRoutes({
  session: { getSession: async () => actor },
  storage: noStorage,
  gateway: async () => {
    writes++
    return {
      status: 200,
      body: {
        suggestionId: crypto.randomUUID(),
        profileId,
        libraryId: crypto.randomUUID(),
        activityId: crypto.randomUUID(),
        revisionId,
        variantId: null,
        activityTitle: 'Teste',
        state: 'open',
        progress: 'not_started',
        mine: true,
        suggestedAt: new Date().toISOString(),
      },
    }
  },
})
const originalFetch = globalThis.fetch

test('FAM85: fetch do documento e BFF nativos recusam novo SID antes de chegar ao backend', async () => {
  const listener = () => {
    signaled++
  }
  window.addEventListener('sz:session-changed', listener)
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(new URL(String(input), location.href), init)
      expect(request.headers.get('x-sz-session')).toBe(originalSid)
      return routes.suggestions.POST(request, { params: Promise.resolve({ profileId }) })
    },
    { preconnect: originalFetch.preconnect },
  )
  const send = () =>
    sessionFetch('/api/familia/children/fixture/bibliotecas/sugestoes', {
      method: 'POST',
      headers: { 'x-sz-viewer': actor.id, 'content-type': 'application/json' },
      body: JSON.stringify({ operationId: crypto.randomUUID(), revisionId }),
    })
  try {
    expect((await send()).status).toBe(200)
    expect(writes).toBe(1)
    actor.regularSessionId = crypto.randomUUID()
    const denied = await send()
    expect(denied.status).toBe(409)
    expect(await denied.json()).toMatchObject({ error: { code: 'SESSION_CHANGED' } })
    expect(writes).toBe(1)
    expect(signaled).toBe(1)
  } finally {
    globalThis.fetch = originalFetch
    window.removeEventListener('sz:session-changed', listener)
    meta.remove()
  }
})
