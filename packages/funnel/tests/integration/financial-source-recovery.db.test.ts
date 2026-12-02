import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'
import { PAYMENTS_SOURCE_CONSUMER_HEADER } from '@sistemazero/core/commerce'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createApplication } from '../../../api-gateway/src/composition-root'
import { loadEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { financialRecoveryRoute } from '../../../api-gateway/src/infrastructure/config/financial-recovery-route'
import { fakeForwarder } from '../../../api-gateway/tests/helpers'
import { createFunnelRepo } from '../../../funnel/src/db/repo'
import { schema } from '../../../funnel/src/db/schema'
import { handleFinancialRecovery } from '../../../funnel/src/server/financial-recovery-http'
import { financialRecoveryFixture } from '../../../funnel/tests/fakes/financial-recovery'
import { FinancialSourceRecoveryGateway } from '../../../members/src/infrastructure/gateways/financial-source-recovery.gateway'
import {
  createMultiplayerRig,
  OWNED_RIG_CLEANUP_TIMEOUT_MS,
} from '../../../multiplayer/tests/helpers/rig'

describe.skipIf(!process.env.MP_TEST_DATABASE_URL)(
  'read-only recovery in disposable owner SQL',
  () => {
    let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
      ownerSql: ReturnType<typeof postgres>,
      repo: ReturnType<typeof createFunnelRepo>
    beforeAll(async () => {
      rig = await createMultiplayerRig({ isolatedDatabase: true })
      try {
        // The owning package supplies its own driver version; the rig owns the verified child DB.
        ownerSql = postgres(rig.db.databaseUrl, {
          max: 2,
          onnotice() {},
          connection: { statement_timeout: 5000, lock_timeout: 1500 },
        })
        const db = drizzle(ownerSql, { schema, casing: 'snake_case' })
        await migrate(db, {
          migrationsFolder: fileURLToPath(
            new URL('../../../funnel/src/db/migrations/', import.meta.url),
          ),
          migrationsTable: 'funil_migrations',
        })
        repo = createFunnelRepo(db)
      } catch (error) {
        try {
          await ownerSql?.end({ timeout: 5 })
        } finally {
          await rig.dispose()
        }
        throw error
      }
    }, 60_000)
    afterAll(async () => {
      try {
        await ownerSql?.end({ timeout: 5 })
      } finally {
        await rig?.dispose()
      }
    }, OWNED_RIG_CLEANUP_TIMEOUT_MS)

    test.each([
      { subscription: false, bindSource: true, bindBuyer: true, expected: 'resolved' },
      { subscription: true, bindSource: true, bindBuyer: true, expected: 'resolved' },
      { subscription: false, bindSource: true, bindBuyer: false, expected: 'buyer-required' },
      {
        subscription: true,
        bindSource: false,
        bindBuyer: false,
        expected: 'source-binding-required',
      },
    ])('Members to real Gateway/Funnel HTTP and original SQL stays read-only: %p', async (options) => {
      const f = await financialRecoveryFixture(repo, options),
        observation = await f.observation(),
        before = await ownerSql<
          { body: unknown }[]
        >`select row_to_json(c) as body from funil.accepted_purchase_contracts c where id=${f.original.id}`,
        token = 'controlled-original-recovery-token',
        secret = 'controlled-members-recovery-hmac-secret'
      let moneyReads = 0,
        forwards = 0
      const gateway = await createApplication(
        loadEnv({ TRUST_PROXY: 'true', TRUSTED_PROXY_HOPS: '1' }),
        {
          rawConfig: {
            services: {
              funnel: {
                name: 'funnel',
                upstreamGroups: { default: [{ url: 'http://funnel.test.invalid' }] },
              },
            },
            routes: [
              financialRecoveryRoute({
                funnelInternalToken: token,
                paymentsConsumerId: f.facts.consumerId,
              }),
            ],
            consumers: [{ id: 'members', hmacSecret: secret }],
          },
          forwarder: fakeForwarder(async (upstream) => {
            forwards++
            expect(upstream.path).toBe('/api/internal/financial-source-recovery')
            expect(upstream.headers.get(PAYMENTS_SOURCE_CONSUMER_HEADER)).toBe(f.facts.consumerId)
            const response = await handleFinancialRecovery(
              new Request(`http://funnel.test.invalid${upstream.path}`, {
                method: 'POST',
                headers: upstream.headers,
                body: upstream.body,
                signal: upstream.signal,
              }),
              {
                repo,
                internalToken: token,
                clock: () => new Date(f.now.getTime() + 100),
                gateway: {
                  async observeFinancialSource(reference) {
                    moneyReads++
                    expect(reference).toEqual(observation.reference)
                    return { status: 200, body: observation }
                  },
                },
              },
            )
            expect(response.headers.get('cache-control')).toBe('no-store')
            return response
          }),
        },
      )
      try {
        const client = new FinancialSourceRecoveryGateway({
          gatewayUrl: 'http://gateway.test.invalid',
          hmacSecret: secret,
          fetchImpl: (url, init) => {
            // In-process HTTP has no socket peer; supply the configured trusted proxy's synthetic IP.
            const headers = new Headers(init?.headers)
            headers.set('x-forwarded-for', '203.0.113.40')
            return gateway.handle(new Request(url, { ...init, headers }))
          },
        })
        const result = await client.recover(
          { reference: observation.reference },
          { expectedConsumerId: f.facts.consumerId },
        )
        expect(result.status).toBe(options.expected)
        if (result.status === 'resolved') {
          expect(result.accountId).toBe(f.accountId)
          expect(result.receipt.commercial).toEqual(f.commercial)
          expect(result.receipt.initialPaymentId).toBe(f.paymentId)
        } else expect(Object.hasOwn(result, 'accountId')).toBe(false)
        expect(forwards).toBe(1)
        expect(moneyReads).toBe(1)
        expect([
          ...(await ownerSql<
            { body: unknown }[]
          >`select row_to_json(c) as body from funil.accepted_purchase_contracts c where id=${f.original.id}`),
        ]).toEqual([...before])
        expect(await ownerSql`select 1 from funil.processed_webhooks`).toHaveLength(0)
      } finally {
        await gateway.stop()
      }
    })
  },
)
