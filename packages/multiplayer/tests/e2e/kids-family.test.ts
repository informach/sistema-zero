import { afterAll, expect, test } from 'bun:test'
import { type AuthService, startPlayMembers } from './kids-family'

/**
 * O Members do ensaio das telas da criança atrás da borda (CI 51422059140): a borda repassa o corpo
 * em stream e reaproveita a conexão. No Bun 1.3.11, um POST respondido sem ler o corpo deixa os
 * bytes na conexão e o pedido seguinte nela volta 400. O Members do ensaio lê o corpo inteiro antes
 * de responder, inclusive nas rotas que ele não tem (o `heartbeat` da página da criança).
 */
const members = await startPlayMembers({
  url: 'http://127.0.0.1:9',
  internalToken: 'token-interno-de-teste-do-auth',
} as AuthService)
afterAll(() => members.stop())

const chunked = (text: string) =>
  new ReadableStream<Uint8Array>({
    async start(controller) {
      const bytes = new TextEncoder().encode(text)
      controller.enqueue(bytes.slice(0, 5))
      await Bun.sleep(5)
      controller.enqueue(bytes.slice(5))
      controller.close()
    },
  })

test('a rota que o Members do ensaio não tem não corrompe o pedido seguinte na conexão', async () => {
  const statuses: number[] = []
  for (const path of [
    '/members/usage/heartbeat',
    '/members/usage/heartbeat',
    '/members/preferences',
  ]) {
    const response = await fetch(`${members.url}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: chunked(JSON.stringify({ seconds: 15, path })),
      duplex: 'half',
    } as RequestInit)
    await response.text()
    statuses.push(response.status)
  }
  expect(statuses).toEqual([404, 404, 404])
})
