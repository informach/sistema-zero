import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { createApplication } from '../../../api-gateway/src/composition-root'
import { earlyExitAuthorityGatewayRoutes } from '../../../api-gateway/src/infrastructure/config/early-exit-authority-routes'
import { loadEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { familyAccountGatewayRoutes } from '../../../api-gateway/src/infrastructure/config/family-account-routes'
import { earlyExitAuthServer } from '../../../auth/tests/support/early-exit-authority-fixture'
import { familyShowcaseAuthFixture } from '../../../auth/tests/support/family-showcase-v2-fixture'
import { RecurringReviewAuthorityClient } from '../../../payments/src/infrastructure/gateways/recurring-review-authority.client'
import { BonusAdminAuthorityClient } from '../../../referrals/src/infrastructure/gateways/bonus-admin-authority.client'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { gatewayFamilyAccountAuthority } from '../../src/server/family-order/account-authority.gateway'
import {
  familyAccountActions,
  handleFamilyAccountAction,
} from '../../src/server/family-order/account-http'
import { createRecurringRiders } from '../../src/server/family-order/recurring-riders'

function gatewayHeaders(input?: HeadersInit): Record<string, string> {
  const headers: Record<string, string> = {}
  new Headers(input).forEach((value, key) => {
    headers[key] = value
  })
  return headers
}

const base = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
const TOKEN = 'synthetic-fam49-private-token'
const SECRET = 'synthetic-fam49-funnel-hmac-32-characters'

/** Auth SQL/login/JWT/OwnRegular e Gateway/Funnel HTTP reais; família e store rider são dublês declarados. */
describe.skipIf(!base)('FAM49: conta regular atual antes das ações de cobrança', () => {
  let auth: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
  beforeAll(async () => {
    if (!base) throw new Error('URL local ausente')
    auth = await familyShowcaseAuthFixture(base)
  }, 120000)
  afterAll(async () => auth?.close(), 30000)

  for (const denied of ['revoked_sid', 'suspended_account'] as const) {
    test(`JWT assinado ainda recente não permite lista/retirada após ${denied}`, async () => {
      const actor = await auth.session(),
        familyId = randomUUID(),
        orderId = randomUUID(),
        componentId = randomUUID()
      const counters = { buyerFamily: 0, list: 0, leave: 0, credits: 0, grant: 0, revoke: 0 }
      const riders = createRecurringRiders({
        family: {
          async buyerFamily(accountId) {
            expect(accountId).toBe(actor.userId)
            counters.buyerFamily++
            // Dublê explícito: fato familiar positivo; não pretende qualificar o SID.
            return { familyId, assertCurrent() {}, remainingMs: () => 2000 }
          },
        },
        store: {
          claim: async () => [],
          prepare: async () => null,
          resolve: async () => {},
          reviewIntent: async () => {
            throw new Error('Manual reviews outside this probe')
          },
          reviews: async () => {
            throw new Error('Manual reviews outside this probe')
          },
          outcome: async () => {
            throw new Error('Manual reviews outside this probe')
          },
          reopenReview: async () => {
            throw new Error('Manual reviews outside this probe')
          },
          endReview: async () => {
            throw new Error('Manual reviews outside this probe')
          },
          async list() {
            counters.list++
            return []
          },
          async requestLeave() {
            counters.leave++
            return {
              orderId,
              componentId,
              state: 'leaving',
              monthlyCents: 1000,
              coveredUntil: null,
              joinedAt: null,
              leftAt: null,
              leaveRequestedAt: new Date().toISOString(),
            }
          },
        },
        reviewReceipts: {
          read: async () => {
            throw new Error('Manual receipt outside this probe')
          },
        },
        payments: {
          async change() {
            throw new Error('Payments não deve ser chamado')
          },
        },
        clock: () => new Date(),
        log: () => {},
      })
      const authServer = earlyExitAuthServer(auth.connection, () => new Date(), TOKEN)
      let authStopped = false
      const creditView = { otherAdult: true, courses: [] }
      // Dublê de aplicação do benefício, não pagamento ou autorização financeira real.
      const actions = familyAccountActions({
        riders,
        subscribe: {
          async quoteForAccount() {
            throw new Error('Cotação fora desta prova.')
          },
          async orderForAccount() {
            throw new Error('Compra fora desta prova.')
          },
          async statusForAccount() {
            throw new Error('Pedido fora desta prova.')
          },
          async workshopQuoteForAccount() {
            throw new Error('Oficina fora desta prova.')
          },
          async workshopOrderForAccount() {
            throw new Error('Oficina fora desta prova.')
          },
          async workshopGroupQuoteForAccount() {
            throw new Error('Oficina fora desta prova.')
          },
          async workshopGroupOrderForAccount() {
            throw new Error('Oficina fora desta prova.')
          },
        },
        library: {
          async offersForAccount() {
            throw new Error('Vitrine fora desta prova.')
          },
          async quoteForAccount() {
            throw new Error('Cotação da biblioteca fora desta prova.')
          },
        },
        courseCredit: {
          async listForAccount() {
            counters.credits++
            return creditView
          },
          async authorizeForAccount() {
            counters.grant++
            return creditView
          },
          async revokeForAccount() {
            counters.revoke++
            return creditView
          },
        },
      })
      let authority: ReturnType<typeof gatewayFamilyAccountAuthority>
      const funnelServer = Bun.serve({
        port: 0,
        fetch: (request) =>
          handleFamilyAccountAction(
            request,
            new URL(request.url).pathname.split('/').at(-1) ?? '',
            { internalToken: TOKEN, actions, authority },
          ),
      })
      const gateway = await createApplication(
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
            consumers: ['funnel', 'referrals', 'payments', 'other'].map((id) => ({
              id,
              hmacSecret: SECRET,
              allowedCidrs: ['203.0.113.0/24'],
            })),
            services: {
              auth: {
                name: 'auth',
                upstreamGroups: {
                  default: [{ id: 'auth', url: `http://127.0.0.1:${authServer.port}` }],
                },
                retry: { maxRetries: 0 },
              },
              funnel: {
                name: 'funnel',
                upstreamGroups: {
                  default: [{ id: 'funnel', url: `http://127.0.0.1:${funnelServer.port}` }],
                },
                retry: { maxRetries: 0 },
              },
            },
            routes: [
              ...familyAccountGatewayRoutes({ funnelInternalToken: TOKEN }),
              ...earlyExitAuthorityGatewayRoutes(
                [{ type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } }],
                TOKEN,
              ),
            ],
          },
        },
      )
      const server = Bun.serve({ port: 0, fetch: gateway.handle })
      const gatewayUrl = `http://127.0.0.1:${server.port}`
      const proxyFetch: typeof fetch = Object.assign(
        (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) =>
          fetch(input, {
            ...init,
            headers: {
              ...gatewayHeaders(init?.headers),
              'x-forwarded-for': '203.0.113.7',
            },
          }),
        { preconnect: fetch.preconnect },
      )
      const clientFor = (consumerId: string) =>
        createGatewayClient({
          baseUrl: gatewayUrl,
          consumerId,
          hmacSecret: SECRET,
          fetchImpl: proxyFetch,
        })
      const source = clientFor('funnel')
      authority = gatewayFamilyAccountAuthority(source)
      const call = (action: string) =>
        fetch(`${gatewayUrl}/funnel/internal/family-account/${action}`, {
          method: 'POST',
          headers: {
            authorization: `Bearer ${actor.tokens.accessToken}`,
            'content-type': 'application/json',
            'x-forwarded-for': '203.0.113.7',
          },
          body: JSON.stringify(
            action === 'recurring-rider-leave'
              ? { orderId, componentId }
              : action === 'course-credit-authorize' ||
                  action === 'course-credit-authorization-revoke'
                ? { sourcePaymentId: orderId }
                : {},
          ),
        })
      try {
        // Consumidor Referrals real da fonte Auth atual, pelo Gateway HMAC real.
        const bonus = new BonusAdminAuthorityClient({
          baseUrl: gatewayUrl,
          hmacSecret: SECRET,
          fetchImpl: proxyFetch,
        })
        const recurringReview = new RecurringReviewAuthorityClient({
          baseUrl: gatewayUrl,
          hmacSecret: SECRET,
          fetchImpl: proxyFetch,
        })
        const subscriptionId = randomUUID()
        const reviewCommand = {
          key: 'original-operation',
          resolution: 'keep_review',
          note: 'Conferência da equipe',
        }
        const conversionId = randomUUID()
        const bonusActor = {
          userId: actor.userId,
          sessionId: actor.sessionId,
          sessionExpiresAt: actor.sessionExpiresAt,
        }
        await auth.connection.sql`update auth.users set role='admin' where id=${actor.userId}`
        const bonusAuthority = await bonus.capture(bonusActor, conversionId, 'refresh', {})
        expect(() =>
          bonusAuthority.assertFor(actor.userId, conversionId, 'refresh', {}),
        ).not.toThrow()
        const recurringAuthority = await recurringReview.capture(
          bonusActor,
          subscriptionId,
          'resolve',
          reviewCommand,
        )
        expect(() =>
          recurringAuthority.assertFor(subscriptionId, 'resolve', reviewCommand),
        ).not.toThrow()
        await auth.connection.sql`update auth.users set role='customer' where id=${actor.userId}`
        expect(
          await recurringReview.capture(bonusActor, subscriptionId, 'resolve', reviewCommand).then(
            () => null,
            (error: unknown) => error,
          ),
        ).toBeInstanceOf(ForbiddenError)
        expect(
          await bonus.capture(bonusActor, conversionId, 'refresh', {}).then(
            () => null,
            (error: unknown) => error,
          ),
        ).toBeInstanceOf(ForbiddenError)
        const ownRequest = {
          purpose: 'own_regular_session',
          actor: { userId: actor.userId, sessionId: actor.sessionId },
        }
        const referralWitness = await clientFor('referrals').postSigned(
          '/auth/internal/own-regular-session',
          ownRequest,
        )
        expect(referralWitness.status).toBe(200)
        expect(referralWitness.body).toMatchObject({ state: 'resolved', accountId: actor.userId })
        const paymentWitness = await clientFor('payments').postSigned(
          '/auth/internal/own-regular-session',
          ownRequest,
        )
        expect(paymentWitness.status).toBe(200)
        expect(paymentWitness.body).toMatchObject({ state: 'resolved', accountId: actor.userId })
        expect(
          (await clientFor('other').postSigned('/auth/internal/own-regular-session', ownRequest))
            .status,
        ).toBe(403)
        expect((await call('recurring-riders')).status).toBe(200)
        expect((await call('recurring-rider-leave')).status).toBe(200)
        for (const action of [
          'course-credits',
          'course-credit-authorize',
          'course-credit-authorization-revoke',
        ])
          expect((await call(action)).status).toBe(200)
        expect(counters).toEqual({
          buyerFamily: 2,
          list: 1,
          leave: 1,
          credits: 1,
          grant: 1,
          revoke: 1,
        })
        counters.buyerFamily = counters.list = counters.leave = 0
        counters.credits = counters.grant = counters.revoke = 0
        if (denied === 'revoked_sid')
          await auth.connection
            .sql`update auth.refresh_token_families set revoked_at=now() where id=${actor.sessionId}`
        else
          await auth.connection
            .sql`update auth.users set status='suspended' where id=${actor.userId}`
        const witness = await source.postSigned('/auth/internal/own-regular-session', {
          purpose: 'own_regular_session',
          actor: { userId: actor.userId, sessionId: actor.sessionId },
        })
        expect(witness.status).toBe(200)
        expect(witness.body).toMatchObject({ state: 'denied' })
        const referralDenied = await clientFor('referrals').postSigned(
          '/auth/internal/own-regular-session',
          ownRequest,
        )
        expect(referralDenied.status).toBe(200)
        expect(referralDenied.body).toMatchObject({ state: 'denied' })
        expect(
          await recurringReview.capture(bonusActor, subscriptionId, 'resolve', reviewCommand).then(
            () => null,
            (error: unknown) => error,
          ),
        ).toBeInstanceOf(ForbiddenError)
        const paymentDenied = await clientFor('payments').postSigned(
          '/auth/internal/own-regular-session',
          ownRequest,
        )
        expect(paymentDenied.status).toBe(200)
        expect(paymentDenied.body).toMatchObject({ state: 'denied' })
        expect(
          await bonus.capture(bonusActor, conversionId, 'refresh', {}).then(
            () => null,
            (error: unknown) => error,
          ),
        ).toBeInstanceOf(ForbiddenError)

        const statuses = [
          (await call('recurring-riders')).status,
          (await call('recurring-rider-leave')).status,
          (await call('course-credits')).status,
          (await call('course-credit-authorize')).status,
          (await call('course-credit-authorization-revoke')).status,
        ]
        expect({ statuses, counters }).toEqual({
          statuses: [401, 401, 401, 401, 401],
          counters: { buyerFamily: 0, list: 0, leave: 0, credits: 0, grant: 0, revoke: 0 },
        })
        authServer.stop(true)
        authStopped = true
        for (const action of [
          'recurring-riders',
          'recurring-rider-leave',
          'course-credits',
          'course-credit-authorize',
          'course-credit-authorization-revoke',
        ]) {
          const unavailable = await call(action)
          expect(unavailable.status).toBe(503)
          expect(await unavailable.json()).toMatchObject({
            error: { code: 'FAMILY_ACCOUNT_AUTHORITY_UNAVAILABLE' },
          })
        }
        expect(counters).toEqual({
          buyerFamily: 0,
          list: 0,
          leave: 0,
          credits: 0,
          grant: 0,
          revoke: 0,
        })
      } finally {
        server.stop(true)
        funnelServer.stop(true)
        if (!authStopped) authServer.stop(true)
        await gateway.stop()
      }
    }, 15000)
  }
})
