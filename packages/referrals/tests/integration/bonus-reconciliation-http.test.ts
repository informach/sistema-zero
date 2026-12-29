import { expect, test } from 'bun:test'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import { AmbassadorAdminService } from '../../src/application/ambassadors/ambassador-admin.service'
import { BonusReconciliationService } from '../../src/application/conversions/bonus-reconciliation.service'
import { BonusUnavailableError } from '../../src/domain/bonus-reconciliation'
import { CurrentBonusAdminAuthority } from '../../src/domain/current-bonus-admin-authority'
import { adminRoutes } from '../../src/interfaces/http/admin.routes'
import { FakeReferralsGateway, InMemoryReferralRepository, silentLogger } from '../fakes/in-memory'
import { evidence, financialFact, uuid } from '../support/bonus-financial-facts'

const actor = uuid('70'),
  id = uuid('71'),
  session = uuid('72'),
  token = 'private-disposable-referrals-token'
const headers = {
  'content-type': 'application/json',
  'x-internal-token': token,
  'x-auth-user-id': actor,
  'x-auth-user-role': 'admin',
  'x-auth-user-status': 'active',
  'x-auth-regular-session-id': session,
  'x-auth-session-expires-at': new Date(Date.now() + 60000).toISOString(),
}
const command = {
  operationId: uuid('73'),
  expectedLedgerVersion: '1',
  expectedBonusCents: 26000,
  reference: 'Pix manual conferido',
}
test('new financial HTTP writes require current regular admin; forged fields/stale role/kids/support/inactive/no source cause zero effects', async () => {
  const repo = new InMemoryReferralRepository()
  let writes = 0
  let sourceRole: 'admin' | 'staff' = 'admin'
  let active = true
  let sourceFails = false
  let authorityCalls = 0
  // Explicit repository/source protocol doubles. Real SQL and Auth/Gateway are qualified separately.
  const bonus = new BonusReconciliationService(
    {
      async findPayment() {
        return financialFact().paymentId
      },
      async listCandidates() {
        return []
      },
      async replay() {
        return null
      },
      async views() {
        return new Map()
      },
      async history() {
        return []
      },
      async apply() {
        writes++
        return null
      },
    },
    {
      async read() {
        return evidence(financialFact())
      },
    },
  )
  const app = new Elysia()
    .onError(({ error, set }) => {
      set.status =
        error instanceof ForbiddenError
          ? 403
          : error instanceof UnauthorizedError
            ? 401
            : error instanceof BonusUnavailableError
              ? 503
              : 500
      return { error: 'request refused' }
    })
    .use(
      adminRoutes({
        repo,
        ambassadors: new AmbassadorAdminService(
          repo,
          new FakeReferralsGateway(),
          { funnelPublicUrl: 'https://example.test', adultGiftEnabled: true },
          silentLogger,
        ),
        internalToken: token,
        requireAdminEnabled: true,
        bonusReconciliation: bonus,
        bonusAdminAuthority: {
          capture: (human, conversionId, kind, body) => {
            authorityCalls++
            if (sourceFails) return Promise.reject(new BonusUnavailableError())
            return CurrentBonusAdminAuthority.capture({
              actor: human,
              id: conversionId,
              kind,
              body,
              read: async (request) =>
                active
                  ? {
                      state: 'resolved',
                      request,
                      accountId: request.actor.userId,
                      role: sourceRole,
                      userVersion: 1,
                      checkedAt: new Date().toISOString(),
                      validUntil: new Date(Date.now() + 1500).toISOString(),
                    }
                  : { state: 'denied', request },
            })
          },
        },
      }),
    )
  const send = (extraHeaders: Record<string, string> = {}, body: unknown = command) =>
    app.handle(
      new Request(`http://local/referrals/admin/conversions/${id}/mark-paid`, {
        method: 'POST',
        headers: { ...headers, ...extraHeaders },
        body: JSON.stringify(body),
      }),
    )
  expect((await send({}, { ...command, actorId: uuid('99') })).status).toBe(400)
  expect((await send({}, { ...command, recipient: 'other-person@example.test' })).status).toBe(400)
  expect((await send({ 'x-auth-account-id': actor })).status).toBe(403)
  expect((await send({ 'x-auth-impersonator-id': uuid('98') })).status).toBe(403)
  expect((await send({ 'x-auth-user-status': 'suspended' })).status).toBe(403)
  expect((await send({ 'x-auth-regular-session-id': '' })).status).toBe(401)
  expect(authorityCalls).toBe(0)
  sourceRole = 'staff'
  expect((await send()).status).toBe(403)
  sourceRole = 'admin'
  active = false
  expect((await send()).status).toBe(403)
  sourceFails = true
  active = true
  expect((await send()).status).toBe(503)
  expect(writes).toBe(0)
})
