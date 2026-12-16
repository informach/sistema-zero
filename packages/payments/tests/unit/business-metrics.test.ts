import { describe, expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { type AnyElysia, Elysia } from 'elysia'
import {
  BusinessMetricsService,
  RecordExitReasonService,
} from '../../src/application/business-metrics/business-metrics.service'
import { SubscriptionCancellationPendingError } from '../../src/application/cancel-subscription/cancel-subscription.service'
import { SubscriptionNotFoundError } from '../../src/domain/subscription/subscription.errors'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { businessMetricsRoutes } from '../../src/interfaces/http/routes/business-metrics.routes'
import { myRoutes } from '../../src/interfaces/http/routes/my.routes'

/**
 * Leituras de negócio e contas de teste (melhoria do admin, Lote 12): a equipe lê, a
 * administração marca; o motivo da saída entra no cancelamento pela conta, só da própria
 * assinatura.
 */
const TOKEN = 'token-interno'
const ADMIN_ID = '22222222-2222-4222-8222-222222222222'
const SUB = '33333333-3333-4333-8333-333333333333'

function withErrors(routes: AnyElysia) {
  return new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(routes)
}

function fakeRepository() {
  const marked: { email: string | null; accountUserId: string | null }[] = []
  return {
    marked,
    listExclusions: async () => [],
    addExclusion: async (input: { email: string | null; accountUserId: string | null }) => {
      if (marked.some((row) => row.email === input.email)) return null
      marked.push(input)
      return {
        id: '44444444-4444-4444-8444-444444444444',
        accountUserId: input.accountUserId,
        email: input.email,
        reason: 'Conta da equipe',
        markedBy: { userId: ADMIN_ID, name: 'Helena' },
        markedAt: new Date().toISOString(),
      }
    },
    removeExclusion: async () => false,
    businessStats: async () => ({}) as never,
  }
}

const headers = (role: string, extra: Record<string, string> = {}): Record<string, string> => ({
  'x-internal-token': TOKEN,
  'x-auth-user-id': ADMIN_ID,
  'x-auth-user-role': role,
  'x-auth-user-status': 'active',
  'x-auth-user-name': encodeURIComponent('Helena'),
  'content-type': 'application/json',
  ...extra,
})

describe('contas de teste e leitura de negócio', () => {
  test('a equipe lê; marcar é da administração, com a própria sessão', async () => {
    const repository = fakeRepository()
    const server = withErrors(
      businessMetricsRoutes({
        businessMetrics: new BusinessMetricsService(repository),
        requireAdminEnabled: true,
        internalToken: TOKEN,
      }),
    )
    const call = (method: string, path: string, h: Record<string, string>, body?: unknown) =>
      server.handle(
        new Request(`http://payments.test/payments/admin${path}`, {
          method,
          headers: h,
          body: body === undefined ? undefined : JSON.stringify(body),
        }),
      )
    expect((await call('GET', '/metrics-exclusions', headers('staff'))).status).toBe(200)
    const body = { email: 'Teste@Exemplo.com', reason: 'Conta da equipe' }
    expect((await call('POST', '/metrics-exclusions', headers('staff'), body)).status).toBe(403)
    expect(
      (
        await call(
          'POST',
          '/metrics-exclusions',
          headers('admin', { 'x-auth-impersonator-id': 'outra' }),
          body,
        )
      ).status,
    ).toBe(403)
    expect((await call('POST', '/metrics-exclusions', headers('admin'), body)).status).toBe(201)
    expect(repository.marked[0]?.email).toBe('teste@exemplo.com')
    expect((await call('POST', '/metrics-exclusions', headers('admin'), body)).status).toBe(409)
    expect(
      (await call('POST', '/metrics-exclusions', headers('admin'), { reason: 'Sem alvo' })).status,
    ).toBe(400)
    expect((await call('DELETE', `/metrics-exclusions/${SUB}`, headers('admin'))).status).toBe(404)
    // A lista inteira das contas de teste é da equipe (o professor não lê).
    expect((await call('GET', '/metrics-exclusions', headers('professor'))).status).toBe(403)
  })

  test('o período da leitura vai até 400 dias e o começo vem antes do fim', () => {
    const service = new BusinessMetricsService(fakeRepository())
    expect(() =>
      service.stats({
        from: new Date('2026-12-02'),
        to: new Date('2026-12-01'),
        prepaidOfferIds: [],
      }),
    ).toThrow('O começo do período vem antes do fim.')
    expect(() =>
      service.stats({
        from: new Date('2025-01-01'),
        to: new Date('2026-12-01'),
        prepaidOfferIds: [],
      }),
    ).toThrow('O período vai até 400 dias.')
  })
})

describe('motivo da saída no cancelamento pela conta', () => {
  const ACCOUNT = '5a5a5a5a-5a5a-4a5a-8a5a-5a5a5a5a5a5a'
  type Outcome = 'ok' | 'pending' | 'not-found'
  function app(outcome: Outcome) {
    const order: string[] = []
    const reasons: unknown[] = []
    const server = withErrors(
      myRoutes({
        listMyPayments: {} as never,
        getMyPayment: {} as never,
        listMySubscriptions: {} as never,
        cancelSubscription: {
          executeForEmail: async () => {
            order.push('cancel')
            if (outcome === 'pending') throw new SubscriptionCancellationPendingError()
            if (outcome === 'not-found') throw new SubscriptionNotFoundError(SUB)
            return { id: SUB, status: 'CANCELED' }
          },
        } as never,
        recordExitReason: new RecordExitReasonService(
          { findByEmailAndId: async () => ({ id: SUB }) },
          {
            recordExitReason: async (...args: unknown[]) => {
              order.push('reason')
              reasons.push(args.slice(0, 3))
            },
          },
        ),
        updateSubscriptionCard: {} as never,
        retrySubscriptionCharge: {} as never,
        cardConfig: { environment: 'sandbox' },
        internalToken: TOKEN,
      } as never),
    )
    const cancel = (body?: unknown) =>
      server.handle(
        new Request(`http://payments.test/payments/my/subscriptions/${SUB}`, {
          method: 'DELETE',
          headers: {
            'x-internal-token': TOKEN,
            'x-auth-user-id': ACCOUNT,
            'x-auth-user-email': 'ana@exemplo.com',
            // Mesa da família, lote 6: cancelar pede login recente (15 min).
            'x-auth-regular-session-id': '6b6b6b6b-6b6b-4b6b-8b6b-6b6b6b6b6b6b',
            'x-auth-session-auth-time': String(Math.floor(Date.now() / 1000) - 60),
            'content-type': 'application/json',
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        }),
      )
    return { cancel, order, reasons }
  }

  test('grava o motivo depois que o cancelamento é aceito; sem motivo, cancela como sempre', async () => {
    const withReason = app('ok')
    expect((await withReason.cancel({ reason: 'preco' })).status).toBe(200)
    expect(withReason.order).toEqual(['cancel', 'reason'])
    expect(withReason.reasons).toEqual([[SUB, 'preco', ACCOUNT]])
    const without = app('ok')
    expect((await without.cancel()).status).toBe(200)
    expect(without.order).toEqual(['cancel'])
  })

  test('aguardando a operadora o motivo fica; cancelamento recusado não grava motivo', async () => {
    const pending = app('pending')
    expect((await pending.cancel({ reason: 'pouco_uso' })).status).toBe(409)
    expect(pending.order).toEqual(['cancel', 'reason'])
    const other = app('not-found')
    expect((await other.cancel({ reason: 'preco' })).status).toBe(404)
    expect(other.order).toEqual(['cancel'])
  })

  test('motivo fora da lista é recusado antes de cancelar', async () => {
    const invalid = app('ok')
    expect((await invalid.cancel({ reason: 'qualquer' })).status).toBe(400)
    expect(invalid.order).toEqual([])
  })
})
