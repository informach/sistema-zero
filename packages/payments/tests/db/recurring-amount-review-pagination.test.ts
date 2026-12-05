import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { RecurringAmountReviewService } from '../../src/application/subscription/recurring-amount-review.service'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { DrizzleRecurringAmountReviewRepository } from '../../src/infrastructure/persistence/drizzle/recurring-amount-review.repository'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { FakePixGateway, silentLogger } from '../fakes/in-memory'
import { syntheticReviewAuthority } from '../fakes/recurring-review-authority'
import { openIsolatedPeriodDatabase } from './isolated-period-database'

const base = process.env.TEST_DATABASE_URL
describe.skipIf(!base)(
  'FAM74: nenhuma mensalidade escondida atrás das cem revisões mantidas',
  () => {
    let isolated: Awaited<ReturnType<typeof openIsolatedPeriodDatabase>>
    let service: RecurringAmountReviewService
    let expected: string[]
    beforeAll(async () => {
      if (!base) throw new Error('Local PostgreSQL required')
      isolated = await openIsolatedPeriodDatabase(base)
      await migrate(isolated.connection.db, {
        migrationsFolder: path.resolve(
          import.meta.dir,
          '../../src/infrastructure/persistence/drizzle/migrations',
        ),
        migrationsTable: 'payments_migrations',
        migrationsSchema: 'drizzle',
      })
      const writer = new DrizzleSubscriptionRepository(isolated.connection.db)
      const repo = new DrizzleRecurringAmountReviewRepository(isolated.connection.db, writer)
      const provider = new FakePixGateway()
      provider.getSubscription = async () => {
        throw new Error('List must not read provider')
      }
      service = new RecurringAmountReviewService(repo, provider, silentLogger)
      for (let i = 0; i < 101; i++) {
        const item = SubscriptionAggregate.create({
          consumerId: 'funnel',
          amount: Money.fromCents(29700),
          card: { brand: 'visa', last4: '4242' },
          providerPlanId: 'plan-test',
          intervalMonths: 1,
          idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
        })
        item.registerProviderSubscription(`fixture-${item.id}`)
        item.activate()
        const at = new Date()
        item.requestRecurringAmount(
          {
            consumerId: 'funnel',
            key: `original-${item.id}`,
            toCents: 34690n,
            itemName: 'Base + extra',
            knownChargeIds: [],
          },
          at,
        )
        const execution = crypto.randomUUID()
        item.claimRecurringAmountExecution(`original-${item.id}`, 'funnel', execution, at)
        item.settleRecurringAmountExecution(
          `original-${item.id}`,
          'funnel',
          execution,
          'UNKNOWN',
          'Uncertain original call',
          at,
        )
        item.resolveRecurringAmount(
          `original-${item.id}`,
          'funnel',
          'REVIEW',
          'Keep original execution in review',
          at,
        )
        await writer.save(item)
      }
      // All cursor timestamps share one millisecond: truncating PostgreSQL microseconds skips rows.
      await isolated.connection
        .sql`with ordered as (select id,row_number() over(order by id) n from payments.subscriptions) update payments.subscriptions s set created_at='2026-12-01T12:00:00Z'::timestamptz + ordered.n * interval '1 microsecond' from ordered where s.id=ordered.id`
      expected = (
        await isolated.connection.sql`select id from payments.subscriptions order by created_at,id`
      ).map((row) => String(row.id))
    }, 60000)
    afterAll(async () => isolated?.close(), 15000)
    test('três páginas alcançam a101ª sem resolver as100anteriores e sem truncarµs', async () => {
      const result: string[] = []
      let cursor: string | undefined
      for (let n = 0; n < 3; n++) {
        const query = { limit: 50, ...(cursor ? { cursor } : {}) }
        const page = await service.list(await syntheticReviewAuthority(null, 'list', query), query)
        expect(page.items.length).toBe(n < 2 ? 50 : 1)
        result.push(...page.items.map((item) => item.subscriptionId))
        if (n < 2) expect(typeof page.nextCursor).toBe('string')
        else expect(page.nextCursor).toBeNull()
        cursor = page.nextCursor ?? undefined
      }
      expect(result).toEqual(expected)
      const [row] = await isolated.connection
        .sql`select count(*)::int n from payments.subscriptions where metadata->'recurringAmountChanges' @> '[{"state":"REVIEW"}]'::jsonb`
      expect(row?.n).toBe(101)
    })
    test('uma página não reutiliza autorização de outra consulta', async () => {
      const current = await syntheticReviewAuthority(null, 'list', { limit: 50 })
      await expect(service.list(current, { limit: 1 })).rejects.toThrow(
        'Autorização de outra revisão',
      )
    })
  },
)
