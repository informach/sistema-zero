import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { OwnRegularSessionScopeSchema } from '@sistemazero/core/account-session'
import { ForbiddenError } from '@sistemazero/core/http'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { createApplication } from '../../../api-gateway/src/composition-root'
import { earlyExitAuthorityGatewayRoutes } from '../../../api-gateway/src/infrastructure/config/early-exit-authority-routes'
import { loadEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { earlyExitAuthServer } from '../../../auth/tests/support/early-exit-authority-fixture'
import { familyShowcaseAuthFixture } from '../../../auth/tests/support/family-showcase-v2-fixture'
import {
  AiAdminAuthorityUnavailableError,
  type AiAdminOperation,
} from '../../src/domain/current-admin-authority'
import { defaultSettings } from '../../src/domain/settings'
import { AiAdminAuthorityClient } from '../../src/infrastructure/gateways/current-admin-authority.client'
import { baseEnv } from '../fakes'

const base = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
const TOKEN = 'synthetic-ai-own-session-internal-token'
const SECRET = 'synthetic-ai-own-session-hmac-secret-32'
const command = { settings: defaultSettings(baseEnv()), expectedVersion: 0 }
// Resolve the rejection outside Bun's .rejects matcher, as the existing native Funnel probe does.
const rejection = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )

/** Auth PG/login/JWT + Gateway HMAC + AI client/cap reais. Downstream só contador declarado;
 * não qualifica persistência AI, não chama modelo, fornecedor, família ou cobrança. */
describe.skipIf(!base)('AI: sessão e papel atuais pelo Auth/Gateway reais', () => {
  let auth: Awaited<ReturnType<typeof familyShowcaseAuthFixture>> | undefined
  let authServer: ReturnType<typeof earlyExitAuthServer> | undefined
  let gateway: Awaited<ReturnType<typeof createApplication>> | undefined
  let server: ReturnType<typeof Bun.serve> | undefined
  let client: AiAdminAuthorityClient
  let proxyFetch: typeof fetch
  let gatewayUrl: string
  const wire: {
    consumer: string | null
    authorization: string | null
    sid: string | null
    expiry: string | null
    body: string
  }[] = []

  function fixture() {
    if (!auth) throw new Error('Auth GUID ausente')
    return auth
  }

  beforeAll(async () => {
    if (!base) throw new Error('URL local ausente')
    auth = await familyShowcaseAuthFixture(base)
    authServer = earlyExitAuthServer(auth.connection, () => new Date(), TOKEN)
    gateway = await createApplication(
      loadEnv({
        NODE_ENV: 'test',
        LOG_LEVEL: 'error',
        TRUST_PROXY: 'true',
        TRUSTED_PROXY_HOPS: '1',
        SHUTDOWN_DRAIN_MS: '0',
        JWT_ISSUER: 'fam05-test',
        JWT_AUDIENCE: 'fam05-test',
        JWT_HS256_SECRET: 'segredo-sintetico-fam05-sem-producao',
      }),
      {
        rawConfig: {
          consumers: [{ id: 'ai', hmacSecret: SECRET, allowedCidrs: ['203.0.113.0/24'] }],
          services: {
            auth: {
              name: 'auth',
              upstreamGroups: {
                default: [{ id: 'auth', url: `http://127.0.0.1:${authServer.port}` }],
              },
              retry: { maxRetries: 0 },
            },
          },
          routes: earlyExitAuthorityGatewayRoutes(
            [{ type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } }],
            TOKEN,
          ).filter((route) => route.service === 'auth'),
        },
      },
    )
    server = Bun.serve({ port: 0, fetch: gateway.handle })
    gatewayUrl = `http://127.0.0.1:${server.port}`
    proxyFetch = Object.assign(
      (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
        const headers = new Headers(init?.headers)
        wire.push({
          consumer: headers.get('x-consumer-id'),
          authorization: headers.get('authorization'),
          sid: headers.get(REGULAR_SESSION_HEADER),
          expiry: headers.get(SESSION_EXPIRATION_HEADER),
          body: typeof init?.body === 'string' ? init.body : '',
        })
        headers.set('x-forwarded-for', '203.0.113.7')
        return fetch(input, { ...init, headers })
      },
      { preconnect: fetch.preconnect },
    )
    client = new AiAdminAuthorityClient({
      baseUrl: gatewayUrl,
      hmacSecret: SECRET,
      fetchImpl: proxyFetch,
    })
  }, 120000)

  afterAll(async () => {
    server?.stop(true)
    authServer?.stop(true)
    await gateway?.stop()
    await auth?.close()
  }, 30000)

  async function actorWithRole(role: 'admin' | 'staff' | 'customer') {
    const actor = await fixture().session()
    await fixture().connection.sql`update auth.users set role=${role} where id=${actor.userId}`
    return actor
  }

  test('admin atual permite as três operações; HMAC não encaminha JWT/SID em headers humanos', async () => {
    const actor = await actorWithRole('admin')
    // O expiry veio do JWT realmente emitido/verificado pelo LoginService da fixture.
    const counters = { read: 0, write: 0 }
    for (const operation of ['settings_read', 'spend_read', 'settings_write'] as const) {
      const body = operation === 'settings_write' ? command : {}
      const current = await client.capture(actor, operation, body)
      current.assertFor(operation, body, actor.userId)
      expect(current.actorId).toBe(actor.userId)
      expect(Date.parse(current.validUntil)).toBeLessThanOrEqual(Date.parse(actor.sessionExpiresAt))
      expect(current.remainingMs()).toBeLessThanOrEqual(2000)
      if (operation === 'settings_write') counters.write++
      else counters.read++
    }
    expect(counters).toEqual({ read: 2, write: 1 })
    const last = wire.at(-1)
    if (!last) throw new Error('RPC HMAC ausente')
    expect(last).toEqual({
      consumer: 'ai',
      authorization: null,
      sid: null,
      expiry: null,
      body: JSON.stringify({
        purpose: 'own_regular_session',
        actor: { userId: actor.userId, sessionId: actor.sessionId },
      }),
    })
    const current = await client.capture(actor, 'settings_write', command)
    expect(() => current.assertFor('settings_write', { ...command, expectedVersion: 1 })).toThrow(
      ForbiddenError,
    )
    expect(() => current.assertFor('settings_read', {})).toThrow(ForbiddenError)
  })

  test('papel rebaixado no DB vale sem relog: staff lê, mas não grava; customer não lê', async () => {
    const actor = await actorWithRole('admin')
    await client.capture(actor, 'settings_write', command)
    await fixture().connection.sql`update auth.users set role='staff' where id=${actor.userId}`
    for (const operation of ['settings_read', 'spend_read'] as const) {
      const current = await client.capture(actor, operation, {})
      expect(() => current.assertFor(operation, {})).not.toThrow()
    }
    expect(await rejection(client.capture(actor, 'settings_write', command))).toBeInstanceOf(
      ForbiddenError,
    )
    await fixture().connection.sql`update auth.users set role='customer' where id=${actor.userId}`
    for (const operation of ['settings_read', 'spend_read', 'settings_write'] as const)
      expect(
        await rejection(
          client.capture(actor, operation, operation === 'settings_write' ? command : {}),
        ),
      ).toBeInstanceOf(ForbiddenError)
  })

  test('SID revogado impede downstream, mesmo com JWT originalmente válido', async () => {
    const actor = await actorWithRole('admin')
    await client.capture(actor, 'settings_read', {})
    await fixture().connection
      .sql`update auth.refresh_token_families set revoked_at=now() where id=${actor.sessionId}`
    const counters = { downstream: 0 }
    for (const operation of ['settings_read', 'spend_read', 'settings_write'] as const) {
      const call = async () => {
        const body = operation === 'settings_write' ? command : {}
        const current = await client.capture(actor, operation, body)
        current.assertFor(operation, body)
        counters.downstream++
      }
      expect(await rejection(call())).toBeInstanceOf(ForbiddenError)
    }
    expect(counters.downstream).toBe(0)
  })

  test('SID de outra conta e expiry original encerrado falham sem conceder capacidade', async () => {
    const actor = await actorWithRole('admin')
    const other = await fixture().session()
    expect(
      await rejection(
        client.capture({ ...actor, sessionId: other.sessionId }, 'settings_read', {}),
      ),
    ).toBeInstanceOf(ForbiddenError)
    const count = wire.length
    expect(
      await rejection(
        client.capture(
          { ...actor, sessionExpiresAt: new Date(Date.now() - 1).toISOString() },
          'settings_read',
          {},
        ),
      ),
    ).toBeInstanceOf(AiAdminAuthorityUnavailableError)
    expect(wire.length).toBe(count)
  })

  test('resposta real adulterada no transporte não passa correlação de eco', async () => {
    const actor = await actorWithRole('admin')
    // Falha injetada apenas na resposta de transporte; Auth/Gateway ainda são reais.
    const alteredFetch: typeof fetch = Object.assign(
      async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
        const response = await proxyFetch(input, init)
        const scope = OwnRegularSessionScopeSchema.parse(await response.json())
        return Response.json({
          ...scope,
          request: { ...scope.request, actor: { ...scope.request.actor, sessionId: randomUUID() } },
        })
      },
      { preconnect: fetch.preconnect },
    )
    const altered = new AiAdminAuthorityClient({
      baseUrl: gatewayUrl,
      hmacSecret: SECRET,
      fetchImpl: alteredFetch,
    })
    expect(await rejection(altered.capture(actor, 'settings_read', {}))).toBeInstanceOf(
      AiAdminAuthorityUnavailableError,
    )
  })

  test('Auth fora do ar retorna indisponibilidade e nunca chama downstream', async () => {
    const actor = await actorWithRole('admin')
    authServer?.stop(true)
    let downstream = 0
    const call = async (operation: AiAdminOperation) => {
      const current = await client.capture(
        actor,
        operation,
        operation === 'settings_write' ? command : {},
      )
      current.assertCurrent()
      downstream++
    }
    expect(await rejection(call('settings_read'))).toBeInstanceOf(AiAdminAuthorityUnavailableError)
    expect(await rejection(call('settings_write'))).toBeInstanceOf(AiAdminAuthorityUnavailableError)
    expect(downstream).toBe(0)
  })
})
