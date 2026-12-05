import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { FamilyEarlyExitViewSchema } from '@sistemazero/core/commerce/family-order'
import { familyQuoteLibraryScope } from '@sistemazero/core/family-commerce'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createApplication } from '../../../api-gateway/src/composition-root'
import { earlyExitAuthorityGatewayRoutes } from '../../../api-gateway/src/infrastructure/config/early-exit-authority-routes'
import { loadEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { familyEarlyExitGatewayRoutes } from '../../../api-gateway/src/infrastructure/config/family-early-exit-routes'
import {
  earlyExitAuthServer,
  earlyExitStaleAdminJwt,
} from '../../../auth/tests/support/early-exit-authority-fixture'
import { familyShowcaseAuthFixture } from '../../../auth/tests/support/family-showcase-v2-fixture'
import { FulfillPurchasedComponentsService } from '../../../members/src/application/commerce/fulfill-purchased-components.service'
import { createEarlyExitIntentHttpGateway } from '../../../members/src/infrastructure/gateways/early-exit-intent-http.gateway'
import { DrizzlePurchaseFulfillmentRepository } from '../../../members/src/infrastructure/persistence/drizzle/purchase-fulfillment.repository'
import { openAccessRightsDatabase } from '../../../members/tests/db/access-rights-database'
import { commerceFulfillmentTestServer } from '../../../members/tests/support/commerce-fulfillment-http.fixture'
import { createFunnelRepo } from '../../src/db/repo'
import { componentEarlyExits, fulfillmentOperations, schema } from '../../src/db/schema'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { createFamilyOrderService } from '../../src/server/checkout-components'
import { createCourseCreditAuthorizationStore } from '../../src/server/family-order/course-credit-authorization-store'
import { createEarlyExits } from '../../src/server/family-order/early-exit'
import { gatewayEarlyExitHumanAuthority } from '../../src/server/family-order/early-exit-authority.gateway'
import { handleEarlyExitAction } from '../../src/server/family-order/early-exit-http'
import { handleEarlyExitIntentSource } from '../../src/server/family-order/early-exit-intent-http'
import { createEarlyExitStore } from '../../src/server/family-order/early-exit-store'
import { gatewayMembersDelivery } from '../../src/server/family-order/gateway-adapters'
import { OrderDependencyUnavailableError } from '../../src/server/family-order/ports'
import { createFamilyOrderStore } from '../../src/server/family-order/store'
import { handlePaymentWebhook } from '../../src/server/webhook'
import {
  ANNUAL_PLAN,
  acceptancesFor,
  CARD,
  courseCreditFacts,
  familyQuote,
  inMemoryCredits,
  PAYER,
  paymentEvents,
  pendingStageDoubles,
  recordingPayments,
} from '../fixtures/family-order'

function gatewayHeaders(input?: HeadersInit): Record<string, string> {
  const headers: Record<string, string> = {}
  new Headers(input).forEach((value, key) => {
    headers[key] = value
  })
  return headers
}

const base = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
const TOKEN = 'synthetic-fam33-internal',
  SECRET = 'synthetic-fam33-hmac-secret-32-characters',
  JWT_SECRET = 'synthetic-fam33-jwt-secret-32-characters'
/** Auth, Gateway pipeline/HMAC/JWT, Funnel e Members SQL reais em 3 GUIDs; Payments/Catalog são dublês declarados. */
describe.skipIf(!base)('FAM33/35/36B: autoridade atual e intenção durável', () => {
  let auth: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>,
    members: Awaited<ReturnType<typeof openAccessRightsDatabase>>,
    db: ReturnType<typeof drizzle<typeof schema>>,
    client: ReturnType<typeof postgres>,
    admin: ReturnType<typeof postgres>,
    name: string
  beforeAll(async () => {
    if (!base) throw new Error('URL ausente')
    auth = await familyShowcaseAuthFixture(base)
    members = await openAccessRightsDatabase(base)
    const url = new URL(base)
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
    name = `fam33_funnel_${randomUUID().replaceAll('-', '')}`
    await admin.unsafe(`create database "${name}"`)
    url.pathname = `/${name}`
    client = postgres(url.toString(), { max: 8, onnotice: () => {} })
    db = drizzle(client, { schema, casing: 'snake_case' })
    await migrate(db, {
      migrationsFolder: path.resolve(import.meta.dir, '../../src/db/migrations'),
      migrationsTable: 'funil_migrations',
    })
  }, 120000)
  afterAll(async () => {
    await client?.end({ timeout: 2 })
    if (admin) {
      await admin.unsafe(`drop database if exists "${name}"`)
      await admin.end()
    }
    await members?.close()
    await auth?.close()
  }, 30000)
  test('JWT ainda válido não substitui SID/role/status atuais; aceite precede efeito e worker retoma após 5min sem Auth', async () => {
    const actor = await auth.session()
    await auth.connection.sql`update auth.users set role='admin' where id=${actor.userId}`
    const jwt = await earlyExitStaleAdminJwt(actor, JWT_SECRET)
    let offset = 0
    const clock = () => new Date(Date.now() + offset),
      authServer = earlyExitAuthServer(auth.connection, clock, TOKEN)
    let gatewayUrl = '',
      deliveries = 0,
      allowMembers = false,
      loseMemberAck = false,
      refundCalls = 0
    const purchases = new DrizzlePurchaseFulfillmentRepository(members.connection.db),
      intents = createEarlyExitIntentHttpGateway({
        gatewayUrl: 'http://placeholder.invalid',
        hmacSecret: SECRET,
        clock: () => new Date(),
        fetchImpl: Object.assign(
          async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
            const target = new URL(String(input))
            return fetch(new URL(target.pathname, gatewayUrl), {
              ...init,
              headers: {
                ...gatewayHeaders(init?.headers),
                'x-forwarded-for': '203.0.113.7',
              },
            })
          },
          { preconnect: fetch.preconnect },
        ),
      })
    const fulfillment = new FulfillPurchasedComponentsService({
      purchases,
      clock,
      earlyExitIntents: intents,
    })
    const memberServer = commerceFulfillmentTestServer(fulfillment, TOKEN)
    let authority: ReturnType<typeof gatewayEarlyExitHumanAuthority>,
      exits: ReturnType<typeof createEarlyExits>
    const funnelServer = Bun.serve({
      port: 0,
      fetch: (request) => {
        const url = new URL(request.url)
        return url.pathname === '/api/internal/family-early-exit-intents'
          ? handleEarlyExitIntentSource(request, { db, internalToken: TOKEN, clock })
          : handleEarlyExitAction(request, url.pathname.split('/').at(-1) ?? '', {
              internalToken: TOKEN,
              exits,
              authority,
            })
      },
    })
    const routes = earlyExitAuthorityGatewayRoutes(
      [{ type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } }],
      TOKEN,
    )
    const gateway = await createApplication(
      loadEnv({
        NODE_ENV: 'test',
        LOG_LEVEL: 'error',
        TRUST_PROXY: 'true',
        TRUSTED_PROXY_HOPS: '1',
        JWT_ISSUER: 'fam33',
        JWT_AUDIENCE: 'fam33',
        JWT_HS256_SECRET: JWT_SECRET,
      }),
      {
        rawConfig: {
          consumers: ['funnel', 'members'].map((id) => ({
            id,
            hmacSecret: SECRET,
            allowedCidrs: ['203.0.113.0/24'],
          })),
          services: Object.fromEntries(
            [
              ['auth', authServer.port],
              ['funnel', funnelServer.port],
              ['members', memberServer.port],
            ].map(([service, port]) => [
              service,
              {
                name: service,
                upstreamGroups: { default: [{ id: service, url: `http://127.0.0.1:${port}` }] },
                retry: { maxRetries: 0 },
              },
            ]),
          ),
          routes: [
            ...routes,
            ...familyEarlyExitGatewayRoutes({ funnelInternalToken: TOKEN }),
            {
              id: 'fam33-members-delivery',
              methods: ['POST'],
              pathPattern: '/members/internal/commerce/:action',
              service: 'members',
              auth: { mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
              transforms: [
                { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
              ],
            },
          ],
        },
      },
    )
    const server = Bun.serve({ port: 0, fetch: gateway.handle })
    gatewayUrl = `http://127.0.0.1:${server.port}`
    const clientGateway = createGatewayClient({
      baseUrl: gatewayUrl,
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl: Object.assign(
        (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) =>
          fetch(input, {
            ...init,
            headers: {
              ...gatewayHeaders(init?.headers),
              'x-forwarded-for': '203.0.113.7',
            },
          }),
        { preconnect: fetch.preconnect },
      ),
    })
    authority = gatewayEarlyExitHumanAuthority(clientGateway)
    const delivery = gatewayMembersDelivery(clientGateway),
      store = createEarlyExitStore(db)
    const createExits = () =>
      createEarlyExits({
        store: createEarlyExitStore(db),
        members: {
          async endLicenseEarly(command, record) {
            deliveries++
            if (!allowMembers)
              throw new OrderDependencyUnavailableError(
                'members',
                'synthetic outage before first Members call',
              )
            const receipt = await delivery.endLicenseEarly(command, record)
            if (loseMemberAck) {
              loseMemberAck = false
              throw new OrderDependencyUnavailableError(
                'members',
                'ACK perdido depois do COMMIT sintético.',
              )
            }
            return receipt
          },
        },
        refunds: {
          async request(command) {
            refundCalls++
            return {
              refund: {
                id: randomUUID(),
                ...command,
                state: 'succeeded',
                providerStatus: 'synthetic-settled',
                requestedAt: clock().toISOString(),
                completedAt: clock().toISOString(),
              },
              refundedCents: command.amountCents,
            }
          },
        },
        clock,
        log: () => {},
      })
    exits = createExits()
    const call = (action: string, body: unknown) =>
      fetch(`${gatewayUrl}/funnel/internal/family-early-exits/${action}`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${jwt}`,
          'content-type': 'application/json',
          'x-forwarded-for': '203.0.113.7',
        },
        body: JSON.stringify(body),
      })
    try {
      const payments = recordingPayments(),
        stages = pendingStageDoubles(),
        quote = familyQuote([ANNUAL_PLAN]),
        orderStore = createFamilyOrderStore(db)
      const orders = createFamilyOrderService({
        store: orderStore,
        catalog: { scope: async () => familyQuoteLibraryScope(quote), claim: async () => quote },
        family: stages.family,
        libraries: stages.libraries,
        workshops: stages.workshops,
        payments: payments.port,
        credits: inMemoryCredits(0).port,
        courseCredits: courseCreditFacts().port,
        courseCreditAuthorizations: createCourseCreditAuthorizationStore(db),
        members: delivery,
        clock: () => new Date('2026-12-01T12:03:00Z'),
        log: () => {},
      })
      const created = await orders.create({
        accountId: actor.userId,
        idempotencyKey: randomUUID(),
        quoteId: quote.snapshot.id,
        checkoutContextId: quote.checkoutContextId,
        acceptances: acceptancesFor(quote),
        payer: PAYER,
        oneTimeMethod: { kind: 'pix' },
        recurringCard: CARD,
      })
      const webhook = await handlePaymentWebhook(
        new Request('http://funnel/api/webhooks/payments', {
          method: 'POST',
          headers: { 'x-internal-token': TOKEN, 'x-delivery-id': randomUUID() },
          body: JSON.stringify(
            paymentEvents.oneTimePaid(payments.oneTime(), '2026-12-01T12:05:00.000Z'),
          ),
        }),
        {
          repo: createFunnelRepo(db),
          internalToken: TOKEN,
          fulfill: async () => {},
          familyOrders: orders,
        },
      )
      expect(webhook.status).toBe(200)
      const [operation] = await db
        .select()
        .from(fulfillmentOperations)
        .where(eq(fulfillmentOperations.orderId, created.orderId))
      if (operation?.state !== 'completed')
        throw new Error(`Entrega não concluída: ${operation?.state}`)
      const body = {
        operationId: randomUUID(),
        orderId: created.orderId,
        componentId: operation.componentId,
        reason: 'Saída solicitada pela família sintética.',
      }
      const count = async () =>
        Number((await client`select count(*)::int n from funil.component_early_exits`)[0]?.n)
      const originalCount = await count()
      for (const change of ['demoted', 'suspended', 'revoked']) {
        await auth.connection
          .sql`update auth.users set role='admin',status='active' where id=${actor.userId}`
        await auth.connection
          .sql`update auth.refresh_token_families set revoked_at=null where id=${actor.sessionId}`
        if (change === 'demoted')
          await auth.connection.sql`update auth.users set role='customer' where id=${actor.userId}`
        if (change === 'suspended')
          await auth.connection
            .sql`update auth.users set status='suspended' where id=${actor.userId}`
        if (change === 'revoked')
          await auth.connection
            .sql`update auth.refresh_token_families set revoked_at=now() where id=${actor.sessionId}`
        for (const action of ['early-exit', 'early-exit-resume', 'early-exits']) {
          const request =
            action === 'early-exit'
              ? body
              : action === 'early-exits'
                ? { familyId: stages.familyId }
                : { operationId: body.operationId }
          const response = await call(action, request)
          expect(await count()).toBe(originalCount)
          expect(response.status).toBe(403)
        }
        expect(await count()).toBe(originalCount)
        expect(deliveries).toBe(0)
      }
      await auth.connection
        .sql`update auth.users set role='staff',status='active' where id=${actor.userId}`
      await auth.connection
        .sql`update auth.refresh_token_families set revoked_at=null where id=${actor.sessionId}`
      expect((await call('early-exits', { familyId: stages.familyId })).status).toBe(200)
      expect((await call('early-exit', body)).status).toBe(403)
      expect(await count()).toBe(originalCount)
      await auth.connection.sql`update auth.users set role='admin' where id=${actor.userId}`
      const acceptedResponse = await call('early-exit', body)
      const raw = await acceptedResponse.json()
      expect(acceptedResponse.status).toBe(200)
      const accepted = FamilyEarlyExitViewSchema.parse(raw)
      expect(accepted.state).toBe('requested')
      expect(deliveries).toBe(0)
      const [row] = await db
        .select()
        .from(componentEarlyExits)
        .where(eq(componentEarlyExits.operationId, body.operationId))
      expect(row?.acceptanceRecord?.command).toEqual(body)
      expect(JSON.stringify(row?.acceptanceRecord)).not.toContain(actor.sessionId)
      // ACK perdido: repetir registra a MESMA aprovação, sem mudar data ou executar RPC.
      expect(await (await call('early-exit', body)).json()).toEqual(raw)
      expect(deliveries).toBe(0)
      expect(await exits.cycle()).toBe(1)
      expect((await store.get(body.operationId))?.state).toBe('requested')
      // Retomada após outage: aceite antigo exato, leitura factual nova; sem sessão viva inventada.
      authServer.stop(true)
      expect((await call('early-exit-resume', { operationId: body.operationId })).status).toBe(503)
      offset = 10 * 60_000
      allowMembers = true
      loseMemberAck = true
      const afterOutage = createExits()
      expect(await afterOutage.cycle()).toBe(1)
      expect((await store.get(body.operationId))?.state).toBe('requested')
      expect(refundCalls).toBe(0)
      const committed = await members.connection
        .sql`select id from members.access_rights_operations where id=${body.operationId}`
      expect(committed).toHaveLength(1)
      // Novo processo, depois do backoff: Members repete o recibo V1 já gravado, sem outro efeito.
      offset += 3 * 60_000
      const restarted = createExits()
      expect(await restarted.cycle()).toBe(1)
      const finished = await store.get(body.operationId)
      expect(finished?.state).toBe('completed')
      expect(finished?.endsAt).toBe(accepted.endsAt)
      expect(refundCalls).toBe(1)
      const source = await members.connection
        .sql`select version from members.access_grant_sources where kind='purchase' and id=${row?.acceptanceRecord?.basis.sourceId ?? ''}`
      expect(source[0]?.version).toBe((row?.acceptanceRecord?.basis.sourceVersion ?? 0) + 1)
      expect(await restarted.cycle()).toBe(0)
    } finally {
      authServer.stop(true)
      memberServer.stop(true)
      funnelServer.stop(true)
      server.stop(true)
      await gateway.stop()
    }
  }, 45000)
})
