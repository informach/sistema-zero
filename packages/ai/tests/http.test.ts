import { describe, expect, test } from 'bun:test'
import { AdminService } from '../src/application/admin.service'
import { createServer } from '../src/interfaces/http/server'
import { FakeGateway, makeEngine, ok, silentLogger } from './fakes'

const TOKEN = 'token-interno-1234567'

function app() {
  const gateway = new FakeGateway({ 'openai:gpt-4.1': () => ok('legenda') })
  const { engine, settings, ledger, pauses } = makeEngine({ gateway })
  const admin = new AdminService({ settings, ledger, pauses })
  const server = createServer({
    logger: silentLogger,
    internalToken: TOKEN,
    requireStaff: true,
    maxBodyBytes: 1024 * 1024,
    readiness: async () => ({ ready: true, checks: {} }),
    engine,
    admin,
  })
  return { server, gateway }
}

const completeBody = {
  use: 'marketing',
  messages: [{ role: 'user', content: 'oi' }],
  maxOutputTokens: 100,
}

function post(path: string, body: unknown, headers: Record<string, string>) {
  return new Request(`http://ai.test${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}

describe('rotas internas', () => {
  test('sem o token interno do gateway: 401', async () => {
    const res = await app().server.handle(
      post('/ai/internal/complete', completeBody, { 'x-consumer-id': 'marketing' }),
    )
    expect(res.status).toBe(401)
  })

  test('consumidor desconhecido: 403', async () => {
    const res = await app().server.handle(
      post('/ai/internal/complete', completeBody, {
        'x-internal-token': TOKEN,
        'x-consumer-id': 'funnel',
      }),
    )
    expect(res.status).toBe(403)
  })

  test('pedido válido responde com o texto e as tentativas', async () => {
    const res = await app().server.handle(
      post('/ai/internal/complete', completeBody, {
        'x-internal-token': TOKEN,
        'x-consumer-id': 'marketing',
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; text: string; provider: string }
    expect(body).toMatchObject({ ok: true, text: 'legenda', provider: 'openai' })
  })

  test('pedido fora do contrato: 400 sem ecoar o conteúdo', async () => {
    const res = await app().server.handle(
      post(
        '/ai/internal/complete',
        { use: 'outro', messages: [] },
        {
          'x-internal-token': TOKEN,
          'x-consumer-id': 'marketing',
        },
      ),
    )
    expect(res.status).toBe(400)
  })
})

describe('rotas do Admin', () => {
  const staff = {
    'x-internal-token': TOKEN,
    'x-auth-user-id': 'u-1',
    'x-auth-user-role': 'staff',
    'x-auth-user-status': 'active',
  }

  test('equipe lê configuração e gasto', async () => {
    const { server } = app()
    const res = await server.handle(
      new Request('http://ai.test/ai/admin/settings', { headers: staff }),
    )
    expect(res.status).toBe(200)
    const view = (await res.json()) as {
      chains: Record<string, string[]>
      keys: Record<string, boolean>
    }
    expect(view.chains.marketing).toEqual(['openai:gpt-4.1', 'openrouter:openai/gpt-4.1'])
    expect(view.keys).toEqual({ openai: true, anthropic: true, openrouter: true })
    const spend = await server.handle(
      new Request('http://ai.test/ai/admin/spend', { headers: staff }),
    )
    expect(spend.status).toBe(200)
  })

  test('só admin grava; staff recebe 403', async () => {
    const { server } = app()
    const view = (await (
      await server.handle(new Request('http://ai.test/ai/admin/settings', { headers: staff }))
    ).json()) as { settings: { defaultOrder: string[] } }
    view.settings.defaultOrder = ['openrouter', 'openai', 'anthropic']
    const put = (role: string) =>
      server.handle(
        new Request('http://ai.test/ai/admin/settings', {
          method: 'PUT',
          headers: { ...staff, 'x-auth-user-role': role, 'content-type': 'application/json' },
          body: JSON.stringify({ settings: view.settings }),
        }),
      )
    expect((await put('staff')).status).toBe(403)
    const saved = await put('admin')
    expect(saved.status).toBe(200)
    const body = (await saved.json()) as { settings: { defaultOrder: string[] }; updatedBy: string }
    expect(body.settings.defaultOrder).toEqual(['openrouter', 'openai', 'anthropic'])
    expect(body.updatedBy).toBe('u-1')
  })
})
