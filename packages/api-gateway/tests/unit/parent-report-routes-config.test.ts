import { expect, test } from 'bun:test'
import {
  PARENT_REPORT_ACCEPT_PATH,
  PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH,
  PARENT_REPORT_COMMAND_MAX_BODY_BYTES,
  PARENT_REPORT_STATUS_PATH,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { createAuthChain } from '../../src/application/auth/auth-chain'
import { createHmacStrategy } from '../../src/application/auth/hmac.strategy'
import { createAuthStage } from '../../src/application/pipeline/stages/auth.stage'
import {
  consumerConfigSchema,
  routeConfigSchema,
} from '../../src/infrastructure/config/gateway-config.schema'
import { PARENT_REPORT_SOURCE_ROUTE_ID } from '../../src/infrastructure/config/parent-report-routes'
import { createStaticConsumerRepository } from '../../src/infrastructure/routing/consumer-registry'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'
import { makeContext } from '../helpers'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
test('relatórios: cada direção resolve finalidade explícita HMAC com corpo e telemetria privados', () => {
  for (const [path, consumer, service] of [
    [PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH, 'messaging', 'members'],
    [PARENT_REPORT_ACCEPT_PATH, 'members', 'messaging'],
    [PARENT_REPORT_STATUS_PATH, 'members', 'messaging'],
  ] as const) {
    const route = registry.resolve('POST', path, 'v1')?.route
    expect(route?.service).toBe(service)
    expect(route?.auth).toMatchObject({
      required: true,
      strategies: ['hmac'],
      allowedConsumers: [consumer],
    })
    expect(route?.telemetry).toBe('protected')
    expect(route?.maxBodyBytes).toBe(
      path === PARENT_REPORT_STATUS_PATH ? 16 * 1024 : PARENT_REPORT_COMMAND_MAX_BODY_BYTES,
    )
    expect(registry.resolve('GET', path, 'v1')).toBeUndefined()
  }
})

test('assinatura de outro produtor não autoriza; consumer messaging não alcança envio genérico', async () => {
  const secret = 'only-test-weekly-report-gateway-hmac',
    now = Math.floor(Date.now() / 1000)
  const consumers = createStaticConsumerRepository(
    ['members', 'messaging'].map((id) =>
      consumerConfigSchema.parse({
        id,
        hmacSecret: secret,
        allowedRouteIds: id === 'messaging' ? [PARENT_REPORT_SOURCE_ROUTE_ID] : undefined,
      }),
    ),
  )
  const stage = createAuthStage(
    createAuthChain({ hmac: createHmacStrategy({ consumers, toleranceSeconds: 2 }) }),
  )
  for (const [consumer, path, expected] of [
    ['messaging', PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH, undefined],
    ['members', PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH, 403],
    ['messaging', PARENT_REPORT_ACCEPT_PATH, 403],
    ['messaging', '/messaging/send', 403],
    ['members', PARENT_REPORT_ACCEPT_PATH, undefined],
    ['members', PARENT_REPORT_STATUS_PATH, undefined],
  ] as const) {
    const signature = signHmac(
      secret,
      canonicalHmacMessage({ method: 'POST', path, body: '{}' }),
      now,
    )
    const ctx = makeContext({
      method: 'POST',
      url: `http://gateway.test${path}`,
      body: '{}',
      headers: {
        'x-consumer-id': consumer,
        'x-signature': `t=${now},v1=${signature}`,
      },
    })
    ctx.route = registry.resolve('POST', path, 'v1')
    expect(ctx.route).toBeDefined()
    expect((await stage.run(ctx))?.status).toBe(expected)
  }
})
