import { expect, test } from 'bun:test'
import * as Sentry from '@sentry/bun'
import { createContext } from '../../src/application/pipeline/context'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import {
  protectedGatewayEvent,
  withSentryMirror,
} from '../../src/infrastructure/observability/sentry'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'
import { silentLogger } from '../helpers'

const canary = 'PROTECTED_REQUEST_SDK_PRIVATE_CANARY'
test('SDK real não serializa request, identidade, breadcrumb ou causa de rota protegida', async () => {
  const sent: unknown[] = [],
    before: unknown[] = [],
    previousScope = Sentry.getCurrentScope(),
    previous = previousScope.getClient(),
    client = new Sentry.NodeClient({
      dsn: 'https://public@example.invalid/1',
      transport: () => ({
        send: async (envelope) => {
          sent.push(envelope)
          return { statusCode: 200 }
        },
        flush: async () => true,
      }),
      integrations: [],
      stackParser: Sentry.defaultStackParser,
      beforeSend: (event) => {
        before.push(event)
        return protectedGatewayEvent(event)
      },
    })
  client.init()
  Sentry.setCurrentClient(client)
  try {
    const ctx = createContext({
        request: new Request(`http://gateway.test/help/${canary}`, {
          headers: { 'x-request-id': canary },
        }),
        clientIp: '203.0.113.200',
        logger: withSentryMirror(silentLogger),
      }),
      route = routeConfigSchema.parse({
        id: 'protected-intake',
        methods: ['GET'],
        pathPattern: '/help/:id',
        service: 'helpdesk',
        telemetry: 'protected',
      })
    ctx.route = new RouteRegistry([route]).resolve('GET', `/help/${canary}`, 'v1')
    ctx.response = new Response(null, { status: 503 })
    Sentry.withScope((scope) => {
      scope.setUser({ id: canary, email: `${canary}@example.test` })
      scope.setContext('private', { text: canary })
      scope.addBreadcrumb({ message: canary })
      scope.setSDKProcessingMetadata({
        request: { url: `https://gateway.test/${canary}`, headers: { 'x-private': canary } },
      })
      ctx.logger.error(canary, { error: new Error(canary), privateText: canary })
    })
    await client.flush(2000)
    expect(sent).toHaveLength(1)
    expect(JSON.stringify(before)).toContain(canary)
    const serialized = JSON.stringify(sent)
    expect(serialized).not.toContain(canary)
    expect(serialized).not.toContain('203.0.113.200')
    expect(serialized).toContain('protected-intake')
    expect(serialized).toContain('503')
  } finally {
    previousScope.setClient(previous)
    await client.close(2000)
  }
})
test('evento comum conserva diagnóstico original', () => {
  const event: Sentry.ErrorEvent = { type: undefined, message: canary, user: { id: canary } }
  expect(protectedGatewayEvent(event)).toBe(event)
})
