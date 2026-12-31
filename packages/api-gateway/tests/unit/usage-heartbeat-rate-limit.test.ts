import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { createRateLimitStage } from '../../src/application/pipeline/stages/rate-limit.stage'
import { createRateLimiter } from '../../src/application/rate-limit/rate-limiter'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'
import { createInMemoryStore } from '../../src/infrastructure/store/in-memory-store'
import { makeContext } from '../helpers'

test('tempo de uso: a cota comporta entrada e pausa nas trocas rápidas e continua por perfil', async () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const path = '/members/usage/heartbeat'
  const stage = createRateLimitStage({
    rateLimiter: createRateLimiter(createInMemoryStore()),
    defaultMax: 1,
    defaultWindowMs: 60_000,
  })
  const send = async (subject: string, action: 'beat' | 'pause', tabId: string) => {
    const ctx = makeContext({
      method: 'POST',
      url: `https://gateway.test${path}`,
      body: JSON.stringify({ action, tabId }),
    })
    ctx.route = registry.resolve('POST', path, 'v1')
    ctx.principal = { kind: 'jwt', subject }
    return stage.run(ctx)
  }

  // Uma página por segundo, sempre com um id de aba novo. A pausa também precisa passar.
  for (let page = 0; page < 60; page++) {
    expect(await send('crianca-a', 'beat', String(page))).toBeUndefined()
    expect(await send('crianca-a', 'pause', String(page))).toBeUndefined()
  }
  const excess = await send('crianca-a', 'beat', 'outra-aba')
  expect(excess?.status).toBe(429)
  expect(Number(excess?.headers.get('retry-after'))).toBeGreaterThan(0)
  expect(await send('crianca-b', 'beat', 'primeira-aba')).toBeUndefined()
})
