import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { RecurringAmountService } from '../../src/application/subscription/recurring-amount.service'
import { RecurringAmountReviewService } from '../../src/application/subscription/recurring-amount-review.service'
import {
  CurrentRecurringReviewAuthority,
  RecurringReviewAuthorityUnavailableError,
} from '../../src/domain/subscription/current-recurring-review-authority'
import { RecurringAmountConflictError } from '../../src/domain/subscription/recurring-amount'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { DrizzleRecurringAmountReviewRepository } from '../../src/infrastructure/persistence/drizzle/recurring-amount-review.repository'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { FakePixGateway, silentLogger } from '../fakes/in-memory'
import { syntheticReviewAuthority } from '../fakes/recurring-review-authority'
import { InMemorySubscriptionOperationRepository } from '../fakes/subscription-operation-repository'
import { openIsolatedPeriodDatabase } from './isolated-period-database'

const base = process.env.TEST_DATABASE_URL
const ACTOR = '00000000-0000-4000-8000-000000000059'
const NOW = new Date('2026-12-05T00:00:00.000Z')
const fail = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )

describe.skipIf(!base)('FAM59/60: conciliação da execução recorrente', () => {
  let isolated: Awaited<ReturnType<typeof openIsolatedPeriodDatabase>>
  beforeAll(async () => {
    if (!base) throw new Error('TEST_DATABASE_URL ausente')
    isolated = await openIsolatedPeriodDatabase(base)
    await migrate(isolated.connection.db, {
      migrationsFolder: path.resolve(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
  }, 60000)
  afterAll(async () => isolated?.close(), 15000)
  async function setup(proof: 'UNKNOWN' | 'ACKNOWLEDGED' = 'UNKNOWN') {
    const subscriptions = new DrizzleSubscriptionRepository(isolated.connection.db)
    const subscription = SubscriptionAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(29700),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'plan-family-review',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    const providerId = `provider-${subscription.id}`
    subscription.registerProviderSubscription(providerId)
    subscription.activate()
    await subscriptions.save(subscription)
    const gateway = new FakePixGateway()
    gateway.subscriptionPlanIds.set(providerId, 'plan-family-review')
    gateway.planIntervals.set('plan-family-review', 1)
    gateway.recurringAmounts.set(providerId, 29700n)
    gateway.subscriptionNextExecution = '2026-12-20'
    gateway.setSubscriptionCharges(providerId, [
      { chargeId: 'initial', status: 'PAID', createdAt: new Date('2026-11-20T12:00:00.000Z') },
    ])
    const put = gateway.updateSubscriptionAmount.bind(gateway)
    let puts = 0,
      latePut: (() => Promise<void>) | undefined
    gateway.updateSubscriptionAmount = async (id, amount) => {
      puts++
      if (proof === 'ACKNOWLEDGED') {
        await put(id, amount)
        gateway.setSubscriptionCharges(providerId, [
          { chargeId: 'new-after-ack', status: 'PAID', createdAt: NOW },
        ])
        return
      }
      if (puts === 1) {
        latePut = () => put(id, amount)
        throw new Error('Timeout after dispatch; provider may still finish')
      }
      return put(id, amount)
    }
    const amounts = new RecurringAmountService(
      subscriptions,
      new InMemorySubscriptionOperationRepository(),
      gateway,
      silentLogger,
      () => NOW,
    )
    const first = { key: 'original-uncertain', amountCents: 34690, itemName: 'Family + one extra' }
    expect((await amounts.request('funnel', subscription.id, first)).state).toBe('review')
    const review = new RecurringAmountReviewService(
      new DrizzleRecurringAmountReviewRepository(isolated.connection.db, subscriptions),
      gateway,
      silentLogger,
      () => NOW,
    )
    return {
      subscriptions,
      subscription,
      gateway,
      providerId,
      amounts,
      review,
      first,
      puts: () => puts,
      late: async () => latePut?.(),
    }
  }
  test('UNKNOWN nunca vira abandono por GET do preço anterior nem libera segundo PUT', async () => {
    const f = await setup()
    const resolution = {
      consumerId: 'funnel',
      key: f.first.key,
      resolution: 'previous_amount' as const,
      note: 'Synthetic review, old amount visible only',
    }
    const error = await fail(
      f.review.resolve(
        ACTOR,
        f.subscription.id,
        resolution,
        await syntheticReviewAuthority(f.subscription.id, 'resolve', resolution),
      ),
    )
    expect(error).toBeInstanceOf(RecurringAmountConflictError)
    expect(f.puts()).toBe(1)
  })
  test('UNKNOWN não vira confirmação por coincidência do preço novo sem ACK original', async () => {
    const f = await setup()
    f.gateway.recurringAmounts.set(f.providerId, 34690n)
    const command = {
      consumerId: 'funnel',
      key: f.first.key,
      resolution: 'new_amount' as const,
      note: 'Synthetic matching amount without ACK',
    }
    expect(
      await fail(
        f.review.resolve(
          ACTOR,
          f.subscription.id,
          command,
          await syntheticReviewAuthority(f.subscription.id, 'resolve', command),
        ),
      ),
    ).toBeInstanceOf(RecurringAmountConflictError)
    expect(
      (await f.subscriptions.findById(f.subscription.id))?.recurringAmountChanges[0]?.state,
    ).toBe('REVIEW')
  })
  const command = (f: Awaited<ReturnType<typeof setup>>) => ({
    consumerId: 'funnel',
    key: f.first.key,
    resolution: 'new_amount' as const,
    note: 'Synthetic current-source and original ACK reconciliation',
  })
  const authority = (
    id: string,
    body: unknown,
    deadline = new Date(Date.now() + 1500).toISOString(),
  ) =>
    CurrentRecurringReviewAuthority.capture({
      actor: {
        userId: ACTOR,
        sessionId: '00000000-0000-4000-8000-000000000060',
        sessionExpiresAt: deadline,
      },
      subscriptionId: id,
      kind: 'resolve',
      body,
      read: async (request) => {
        const at = Date.now()
        return {
          state: 'resolved',
          request,
          accountId: ACTOR,
          role: 'admin',
          userVersion: 1,
          checkedAt: new Date(at).toISOString(),
          validUntil: new Date(at + 2000).toISOString(),
        }
      },
    })
  test('original ACK plus current provider amount confirms once; replay does not read or write provider', async () => {
    const f = await setup('ACKNOWLEDGED'),
      body = command(f)
    const original = (await f.subscriptions.findById(f.subscription.id))?.recurringAmountChanges[0]
      ?.execution
    const done = await f.review.resolve(
      ACTOR,
      f.subscription.id,
      body,
      await authority(f.subscription.id, body),
    )
    expect(done.change.currentCents).toBe(34690)
    f.gateway.getSubscription = async () => {
      throw new Error('No provider read for accepted replay')
    }
    expect(
      (
        await f.review.resolve(
          ACTOR,
          f.subscription.id,
          body,
          await authority(f.subscription.id, body),
        )
      ).change.currentCents,
    ).toBe(34690)
    expect(
      (await f.subscriptions.findById(f.subscription.id))?.recurringAmountChanges[0]?.execution,
    ).toEqual(original)
    expect(f.puts()).toBe(1)
    const changed = { ...body, note: `${body.note} changed` }
    expect(
      await fail(
        f.review.resolve(
          ACTOR,
          f.subscription.id,
          changed,
          await authority(f.subscription.id, changed),
        ),
      ),
    ).toBeInstanceOf(RecurringAmountConflictError)
  })
  test('an original ACK does not authorize a different current provider amount', async () => {
    const f = await setup('ACKNOWLEDGED'),
      body = command(f)
    f.gateway.recurringAmounts.set(f.providerId, 29700n)
    expect(
      await fail(
        f.review.resolve(ACTOR, f.subscription.id, body, await authority(f.subscription.id, body)),
      ),
    ).toBeInstanceOf(RecurringAmountConflictError)
    expect(
      (await f.subscriptions.findById(f.subscription.id))?.recurringAmountChanges[0]?.state,
    ).toBe('REVIEW')
  })
  test('row lock waiting consumes the original Admin window and cannot commit a resolution', async () => {
    const f = await setup('ACKNOWLEDGED'),
      body = command(f),
      blocker = await isolated.connection.sql.reserve()
    let pending: Promise<unknown> | undefined
    await blocker`begin`
    await blocker`select id from payments.subscriptions where id=${f.subscription.id} for update`
    const [owner] = await blocker`select pg_backend_pid() as pid`
    const deadline = new Date(Date.now() + 1000).toISOString()
    try {
      let finished = false
      pending = fail(
        f.review.resolve(
          ACTOR,
          f.subscription.id,
          body,
          await authority(f.subscription.id, body, deadline),
        ),
      ).then((value) => {
        finished = true
        return value
      })
      let witnessed = false
      while (!finished && Date.now() < Date.parse(deadline)) {
        const waiting = await isolated.connection
          .sql`select 1 from pg_stat_activity where datname=current_database() and ${owner?.pid}=any(pg_blocking_pids(pid))`
        if (waiting.length) {
          witnessed = true
          break
        }
        await Bun.sleep(5)
      }
      expect(witnessed).toBe(true)
      expect(await pending).toBeInstanceOf(RecurringReviewAuthorityUnavailableError)
    } finally {
      await blocker`rollback`
      blocker.release()
      await pending
    }
    const saved = await f.subscriptions.findById(f.subscription.id)
    expect(saved?.recurringAmountChanges[0]?.state).toBe('REVIEW')
    expect(saved?.amount.amountInCents).toBe(29700n)
  })
  test('late deferred callback is witnessed and flushed before the original JWT guard; amount/metadata/outbox roll back', async () => {
    const f = await setup('ACKNOWLEDGED'),
      body = command(f),
      blocker = await isolated.connection.sql.reserve()
    const key = 596000,
      [owner] = await blocker`select pg_backend_pid() as pid`
    const before = await isolated.connection
      .sql`select count(*)::int as n from payments.outbox where aggregate_id=${f.subscription.id}`
    await blocker`select pg_advisory_lock(${key})`
    await isolated.connection.sql.unsafe(`create function payments.fam5960_deferred() returns trigger language plpgsql as $$ begin if new.id='${f.subscription.id}'::uuid then perform pg_advisory_xact_lock(${key}); end if; return null; end $$;
      create constraint trigger zz_fam5960_deferred after update on payments.subscriptions deferrable initially deferred for each row execute function payments.fam5960_deferred()`)
    let pending: Promise<unknown> | undefined
    const deadline = new Date(Date.now() + 1000).toISOString()
    try {
      let finished = false
      pending = fail(
        f.review.resolve(
          ACTOR,
          f.subscription.id,
          body,
          await authority(f.subscription.id, body, deadline),
        ),
      ).then((value) => {
        finished = true
        return value
      })
      let witnessed = false
      while (!finished && Date.now() < Date.parse(deadline)) {
        const waiting = await isolated.connection
          .sql`select 1 from pg_locks l join pg_stat_activity a on a.pid=l.pid where l.locktype='advisory' and l.classid=0 and l.objid=${key}::oid and l.objsubid=1 and not l.granted and a.datname=current_database() and ${owner?.pid}=any(pg_blocking_pids(l.pid))`
        if (waiting.length) {
          witnessed = true
          break
        }
        await Bun.sleep(5)
      }
      expect(witnessed).toBe(true)
      while (Date.now() <= Date.parse(deadline)) await Bun.sleep(5)
      await blocker`select pg_advisory_unlock(${key})`
      expect(await pending).toBeInstanceOf(RecurringReviewAuthorityUnavailableError)
    } finally {
      await blocker`select pg_advisory_unlock_all()`
      blocker.release()
      await pending
      await isolated.connection.sql.unsafe(
        'drop trigger zz_fam5960_deferred on payments.subscriptions; drop function payments.fam5960_deferred()',
      )
    }
    const saved = await f.subscriptions.findById(f.subscription.id)
    expect(saved?.recurringAmountChanges[0]?.state).toBe('REVIEW')
    expect(saved?.amount.amountInCents).toBe(29700n)
    expect(
      (
        await isolated.connection
          .sql`select count(*)::int as n from payments.outbox where aggregate_id=${f.subscription.id}`
      )[0]?.n,
    ).toBe(before[0]?.n)
  })
})
