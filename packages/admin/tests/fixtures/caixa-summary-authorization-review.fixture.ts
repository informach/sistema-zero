import { expect, mock, test } from 'bun:test'
import type { SessionUser } from '../../src/lib/types'
import type { CaixaRequest, CaixaResponse } from '../../src/server/caixa'

mock.module('server-only', () => ({}))
mock.module('@/lib/env', () => ({ getEnv: () => ({ HELPDESK_APP_URL: null }) }))

let session: SessionUser | null = null
let protectedCount = 5
const requests: CaixaRequest[] = []
mock.module('@/server/session', () => ({ getSession: async () => session }))
mock.module('@/server/caixa', () => ({
  loadCaixa: async (request: CaixaRequest): Promise<CaixaResponse> => {
    requests.push(request)
    const count = request.teachingOnly ? 2 : request.canReadProtected ? protectedCount : 10
    return {
      items: [],
      queues: [
        {
          key: request.teachingOnly ? 'duvidas' : request.canReadProtected ? 'protegidos' : 'ajuda',
          label: 'Fila de teste',
          count,
          partial: false,
          owner: null,
          substitute: null,
        },
      ],
      sources: [],
      total: count,
      totalPartial: false,
      generatedAt: new Date().toISOString(),
      help: null,
      teamConfigPartial: false,
    }
  },
}))

const { GET } = await import('../../src/app/api/admin/caixa/route')
const summary = () => GET(new Request('https://admin.test/api/admin/caixa?resumo=1'))
const user = (id: string, role: string): SessionUser => ({
  id,
  role,
  status: 'active',
  email: 'equipe@example.test',
  firstName: 'Equipe',
  lastName: 'Teste',
})

test('a mudança de equipe para Professor não reaproveita filas da equipe', async () => {
  session = user('11111111-1111-4111-8111-111111111111', 'staff')
  expect((await (await summary()).json()).total).toBe(10)
  session = { ...session, role: 'professor' }
  const current = await (await summary()).json()
  expect(current.total).toBe(2)
  expect(current.queues.map((queue: { key: string }) => queue.key)).toEqual(['duvidas'])
  expect(requests.at(-1)?.teachingOnly).toBe(true)
})

test('afastar de um caso protegido muda a leitura seguinte, ainda com o mesmo papel', async () => {
  session = user('22222222-2222-4222-8222-222222222222', 'admin')
  protectedCount = 5
  expect((await (await summary()).json()).total).toBe(5)
  protectedCount = 4
  expect((await (await summary()).json()).total).toBe(4)
})

test('sessão ausente não recupera nem o resumo anterior', async () => {
  session = null
  expect((await summary()).status).toBe(403)
})
