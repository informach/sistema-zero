/**
 * MP-56 (o que faltava): o contrato HMAC da entrega da criança extra depois do encerramento, de ponta
 * a ponta. O cliente REAL do funil (`gatewayMembersDelivery` sobre o `createGatewayClient`, que assina
 * como o consumer `funnel`) manda o ciclo da extra cotado na versão da base do recibo do mesmo ciclo
 * (`riderCycleComponent`) e o encerramento a pedido pela BORDA real (as rotas da entrega de
 * `familyOrderGatewayRoutes`: HMAC só do funil e a credencial exclusiva injetada) até a rota REAL do
 * Members (`commerceFulfillmentRoutes` + `FulfillPurchasedComponentsService`, com o esquema estrito
 * do comando). De mentira: só o repositório da entrega no Members, que guarda o que recebeu; a conta
 * no PostgreSQL real está em `members/tests/db/extra-lifecycle-order.test.ts`.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import type {
  ComponentFulfillmentCommand,
  SubscriptionEndCommand,
} from '@sistemazero/core/commerce/family-order'
import {
  PurchasedOfferComponentSchema,
  riderCycleComponent,
} from '@sistemazero/core/family-commerce'
import { Elysia } from 'elysia'
import { createApplication } from '../../../api-gateway/src/composition-root'
import { loadEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { familyOrderGatewayRoutes } from '../../../api-gateway/src/infrastructure/config/family-order-routes'
import { createGatewayClient } from '../../../funnel/src/lib/gateway-client'
import { gatewayMembersDelivery } from '../../../funnel/src/server/family-order/gateway-adapters'
import { FulfillPurchasedComponentsService } from '../../src/application/commerce/fulfill-purchased-components.service'
import { purchaseSourceId } from '../../src/domain/commerce/purchase-delivery'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { commerceFulfillmentRoutes } from '../../src/interfaces/http/routes/commerce-fulfillment.routes'

const FUNNEL_SECRET = 'mp56-funnel-hmac-secret-000000000001'
const OTHER_SECRET = 'mp56-admin-hmac-secret-0000000000001'
const DELIVERY = 'mp56-commercial-delivery-token-0123456789'

const received: { path: string; body: unknown; token: string | null; consumer: string | null }[] =
  []
let members: ReturnType<typeof Bun.serve>
let gatewayServer: ReturnType<typeof Bun.serve>
let gatewayUrl = ''

beforeAll(async () => {
  const service = new FulfillPurchasedComponentsService({
    clock: () => new Date('2027-02-10T12:00:00.000Z'),
    purchases: {
      async fulfill(command) {
        received.push({ path: 'fulfillments', body: command, token: null, consumer: null })
        return {
          status: 'completed',
          operationId: command.operationId,
          source: {
            kind: 'purchase',
            id: purchaseSourceId(command.orderId, command.componentId),
            version: 4,
          },
          grantIds: [],
          allocationIds: [],
        }
      },
      async endSubscription(command) {
        received.push({ path: 'subscription-ends', body: command, token: null, consumer: null })
        return { status: 'not_delivered', operationId: command.operationId }
      },
      async refundPurchase() {
        throw new Error('fora deste contrato')
      },
      async endLicenseEarly() {
        throw new Error('fora deste contrato')
      },
      async selectProfiles() {
        throw new Error('fora deste contrato')
      },
    },
  })
  const headers: { token: string | null; consumer: string | null }[] = []
  const app = new Elysia()
    .onRequest(({ request }) => {
      headers.push({
        token: request.headers.get('x-internal-token'),
        consumer: request.headers.get('x-consumer-id'),
      })
    })
    .onError(({ code, error, set }) => {
      const response = buildErrorResponse({
        code,
        error,
        logger: { debug() {}, info() {}, warn() {}, error() {} },
      })
      set.status = response.status
      return response.body
    })
    .use(commerceFulfillmentRoutes({ service, deliveryToken: DELIVERY }))
  members = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(request) {
      const response = await app.fetch(request)
      // O cabeçalho que chegou fica junto do que o serviço recebeu.
      const last = received.at(-1)
      const seen = headers.at(-1)
      if (last && seen && last.token === null) Object.assign(last, seen)
      return response
    },
  })
  const routes = familyOrderGatewayRoutes({ deliveryToken: DELIVERY }).filter((route) =>
    ['members-commerce-fulfillments', 'members-commerce-subscription-ends'].includes(route.id),
  )
  if (routes.length !== 2) throw new Error('As rotas da entrega não existem na borda.')
  const gateway = await createApplication(
    loadEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'error',
      TRUST_PROXY: 'true',
      TRUSTED_PROXY_HOPS: '1',
      SHUTDOWN_DRAIN_MS: '0',
    }),
    {
      rawConfig: {
        consumers: [
          { id: 'funnel', hmacSecret: FUNNEL_SECRET, allowedCidrs: ['203.0.113.0/24'] },
          { id: 'admin', hmacSecret: OTHER_SECRET, allowedCidrs: ['203.0.113.0/24'] },
        ],
        services: {
          members: {
            name: 'members',
            upstreamGroups: {
              default: [{ id: 'members', url: `http://127.0.0.1:${members.port}` }],
            },
            retry: { maxRetries: 0 },
          },
        },
        routes,
      },
    },
  )
  gatewayServer = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: gateway.handle })
  gatewayUrl = `http://127.0.0.1:${gatewayServer.port}`
}, 60_000)

afterAll(() => {
  members?.stop(true)
  gatewayServer?.stop(true)
})

/** O cliente real do funil, atrás do proxy da rede interna (a borda confere a faixa de origem). */
const delivery = (consumerId = 'funnel', hmacSecret = FUNNEL_SECRET) =>
  gatewayMembersDelivery(
    createGatewayClient({
      baseUrl: gatewayUrl,
      consumerId,
      hmacSecret,
      fetchImpl: Object.assign(
        (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
          const headers = new Headers(init?.headers)
          headers.set('x-forwarded-for', '203.0.113.9')
          return fetch(input, { ...init, headers })
        },
        { preconnect: fetch.preconnect },
      ),
    }),
  )

const policies = {
  occurrencePriceAllocations: [],
  guaranteeDays: 7,
  refundPolicyVersion: 'refund-v1',
  profileAllocationPolicyVersion: 'allocation-v1',
  fulfillmentPolicyVersion: 'fulfillment-v1',
}

/** O ciclo 2 da extra, pago antes do encerramento, cotado na versão do recibo da base do ciclo 2. */
function extraCycleAfterEnd(): { cycle: ComponentFulfillmentCommand; end: SubscriptionEndCommand } {
  const familyId = crypto.randomUUID()
  const baseOrder = crypto.randomUUID()
  const baseComponentId = crypto.randomUUID()
  const baseId = purchaseSourceId(baseOrder, baseComponentId)
  const extra = PurchasedOfferComponentSchema.parse({
    id: crypto.randomUUID(),
    description: 'Criança extra mensal',
    grossCents: 4990,
    discountCents: 0,
    netCents: 4990,
    sourceOffer: {
      productId: crypto.randomUUID(),
      offerId: crypto.randomUUID(),
      offerRevision: 3,
      termsVersion: 'termos-familia-v2',
      termsSha256: 'c'.repeat(64),
      acceptanceRecordRef: crypto.randomUUID(),
      acceptedAt: '2026-12-15T12:00:00.000Z',
    },
    delivery: {
      kind: 'family_profile_extension',
      parent: { kind: 'existing_family_license', licenseId: baseId, expectedLicenseVersion: 1 },
      additionalProfiles: 1,
      allocation: { kind: 'pending_selection' },
    },
    acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
    duration: {
      kind: 'co_termed',
      parentComponentId: baseId,
      parentContractVersion: 1,
      endsAt: '2027-01-01T12:05:00.000Z',
    },
    billingAgreementRef: null,
    autoRenew: false,
    ...policies,
  })
  const period = { startsAt: '2027-01-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' }
  return {
    cycle: {
      operationId: crypto.randomUUID(),
      orderId: crypto.randomUUID(),
      componentId: extra.id,
      generation: 2,
      snapshotSha256: 'e'.repeat(64),
      component: riderCycleComponent(extra, { licenseVersion: 2, periodEndsAt: period.endsAt }),
      parentComponent: null,
      beneficiary: { kind: 'family', familyId },
      fundedAt: period.startsAt,
      period,
    },
    end: { operationId: crypto.randomUUID(), orderId: baseOrder, componentId: baseComponentId },
  }
}

describe('MP-56: entrega da criança extra depois do encerramento, funil → borda → Members (HMAC)', () => {
  test('o encerramento e o ciclo da extra chegam ao Members como o funil mandou, com a credencial da borda', async () => {
    received.length = 0
    const { cycle, end } = extraCycleAfterEnd()
    expect(await delivery().endSubscription(end)).toEqual({
      status: 'not_delivered',
      operationId: end.operationId,
    })
    const receipt = await delivery().fulfill(cycle)
    expect(receipt).toMatchObject({ status: 'completed', operationId: cycle.operationId })
    // A reentrega do mesmo ciclo passa de novo pela borda (a idempotência é do Members).
    await delivery().fulfill(cycle)
    expect(received.map((item) => item.path)).toEqual([
      'subscription-ends',
      'fulfillments',
      'fulfillments',
    ])
    expect(received[0]?.body).toEqual(end)
    expect(received[1]?.body).toEqual(cycle)
    expect(received[2]?.body).toEqual(cycle)
    // O Members recebeu a credencial exclusiva da BORDA e o consumidor, nada do cliente.
    for (const item of received)
      expect({ token: item.token, consumer: item.consumer }).toEqual({
        token: DELIVERY,
        consumer: 'funnel',
      })
  })

  test('segredo errado ou outro consumidor: a borda recusa e nada chega ao Members', async () => {
    received.length = 0
    const { cycle, end } = extraCycleAfterEnd()
    await expect(
      delivery('funnel', 'segredo-que-a-borda-nao-conhece-0001').fulfill(cycle),
    ).rejects.toThrow('(401)')
    await expect(delivery('admin', OTHER_SECRET).fulfill(cycle)).rejects.toThrow('(403)')
    await expect(delivery('admin', OTHER_SECRET).endSubscription(end)).rejects.toThrow()
    expect(received).toEqual([])
  })

  test('comando fora do contrato estrito: o Members recusa (400) antes do serviço e a entrega fica pendente no funil', async () => {
    received.length = 0
    const { cycle } = extraCycleAfterEnd()
    const forged = { ...cycle, generation: 0 } as ComponentFulfillmentCommand
    await expect(delivery().fulfill(forged)).rejects.toThrow(
      'Entrega não aceita pelo Members (400).',
    )
    expect(received).toEqual([])
  })
})
