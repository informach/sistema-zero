import { beforeEach, expect, mock, test } from 'bun:test'

const profileId = '10000000-0000-4000-8000-000000000001'
let session: { id: string; kids: { sessionId: string } } | null
let reads = 0,
  upstream = 200
mock.module('server-only', () => ({}))
mock.module('@/server/session', () => ({ getSession: async () => session }))
mock.module('@/server/public-portfolio', () => ({
  readPublicPortfolio: async (id: string) => {
    reads++
    return {
      status: upstream,
      body: upstream === 200 ? { profileId: id, items: [], nextCursor: null } : null,
    }
  },
}))
const { GET } = await import('../../src/app/api/perfil-publico/[profileId]/projetos/route')
beforeEach(() => {
  session = { id: 'viewer', kids: { sessionId: 'document' } }
  reads = 0
  upstream = 200
})
const request = (headers: Record<string, string>, id = profileId, query = '') =>
  GET(new Request(`http://localhost/api/perfil-publico/${id}/projetos${query}`, { headers }), {
    params: Promise.resolve({ profileId: id }),
  })
test('sem sessão, viewer trocado e SID antigo não consultam dados do portfólio', async () => {
  expect((await request({ 'x-sz-viewer': 'other', 'x-sz-session': 'document' })).status).toBe(409)
  expect((await request({ 'x-sz-viewer': 'viewer', 'x-sz-session': 'old' })).status).toBe(409)
  session = null
  expect((await request({})).status).toBe(401)
  expect(reads).toBe(0)
})
test('resposta privada e recusa de visibilidade conservam o status do Members', async () => {
  const headers = { 'x-sz-viewer': 'viewer', 'x-sz-session': 'document' }
  const ok = await request(headers)
  expect(ok.status).toBe(200)
  expect(ok.headers.get('cache-control')).toBe('private, no-store')
  upstream = 403
  expect((await request(headers)).status).toBe(403)
  expect(reads).toBe(2)
})
test('alvo e cursor inválidos são recusados antes de consultar o serviço', async () => {
  const headers = { 'x-sz-viewer': 'viewer', 'x-sz-session': 'document' }
  expect((await request(headers, 'invalid')).status).toBe(400)
  expect((await request(headers, profileId, `?cursor=${'x'.repeat(1025)}`)).status).toBe(400)
  expect(reads).toBe(0)
})
