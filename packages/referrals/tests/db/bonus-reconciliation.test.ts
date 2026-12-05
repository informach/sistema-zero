import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { BonusReconciliationService } from '../../src/application/conversions/bonus-reconciliation.service'
import { RecordConversionService } from '../../src/application/conversions/record-conversion.service'
import { SweepConversionsService } from '../../src/application/conversions/sweep-conversions.service'
import { DrizzleBonusReconciliationRepository } from '../../src/infrastructure/persistence/drizzle/bonus-reconciliation.repository'
import { DrizzleReferralRepository } from '../../src/infrastructure/persistence/drizzle/referral.repository'
import { InMemoryAcquisitionRepository } from '../fakes/acquisitions'
import { InMemoryCampaignRepository } from '../fakes/campaigns'
import { FakeReferralsGateway, InMemoryReferralRepository, silentLogger } from '../fakes/in-memory'
import { bonusDeferredBarrier } from '../support/bonus-deferred-barrier'
import {
  act,
  adminAuthority,
  evidence,
  financialFact,
  paymentId,
  refund,
  uuid,
} from '../support/bonus-financial-facts'
import {
  createIsolatedBonusDatabase,
  type IsolatedBonusDatabase,
} from '../support/isolated-bonus-database'

const url = process.env.TEST_DATABASE_URL
let pg: IsolatedBonusDatabase | null = null
const run = url ? test : test.skip
const actorId = uuid('77')
let id = ''
let repo: DrizzleBonusReconciliationRepository
let legacy: DrizzleReferralRepository
let sourceFact = financialFact()
let service: BonusReconciliationService
beforeAll(async () => {
  if (!url) return
  pg = await createIsolatedBonusDatabase(url)
  await migrate(pg.db, {
    migrationsFolder: `${import.meta.dir}/../../src/infrastructure/persistence/drizzle/migrations`,
    migrationsTable: 'referrals_migrations',
  })
  repo = new DrizzleBonusReconciliationRepository(pg.db)
  legacy = new DrizzleReferralRepository(pg.db)
  service = new BonusReconciliationService(repo, {
    async read() {
      return evidence(sourceFact)
    },
  })
})
afterAll(async () => {
  await pg?.close()
})
beforeEach(async () => {
  if (!pg) return
  await pg.sql`truncate referrals.conversion_bonus_reconciliation_entries, referrals.conversions, referrals.codes, referrals.ambassadors cascade`
  const created = await legacy.createAmbassadorWithCode({
    name: 'Indicador teste',
    email: 'ambassador@example.test',
    pageToken: crypto.randomUUID().repeat(2),
    code: 'teste-abcd',
  })
  if (created.kind !== 'created') throw new Error('fixture ambassador failed')
  await legacy.insertConversion({
    codeId: created.code.id,
    ambassadorId: created.ambassador.id,
    redemptionId: null,
    subscriberEmail: 'family-secret@example.test',
    audience: 'kids',
    paymentId,
    subscriptionId: null,
    offerSlug: 'family-test',
    amountCents: 372900n,
    bonusCents: 26000,
    status: 'pending',
    paidAt: new Date(Date.now() - 10000),
    maturesAt: new Date(Date.now() - 1000),
  })
  const rows = await repo.listCandidates(null, 50)
  id = rows[0]?.id ?? ''
  sourceFact = financialFact()
})

run(
  'partial before paid/reordered events: one original bonus, terminal receipts survive webhook pruning, extra does not reduce it',
  async () => {
    if (!pg) return
    sourceFact = {
      ...sourceFact,
      version: 3,
      partialRefunds: [
        refund(sourceFact, { component: 'extra', amount: '26950' }),
        refund(sourceFact, { id: uuid('10') }),
      ],
    }
    const result = await service.reconcilePayment(paymentId)
    expect(result?.view.effectiveBonusCents).toBe(13000)
    await pg.sql`truncate referrals.processed_webhooks`
    await service.reconcilePayment(paymentId)
    expect((await repo.history(id)).filter((e) => e.data.kind === 'refund').length).toBe(2)
    expect((await service.refresh(id))?.originalBonusCents).toBe(26000)
    await service.sweep(1)
    const status = await pg.sql`select status from referrals.conversions where id=${id}`
    expect(status[0]?.status).toBe('eligible')
  },
)
run(
  'manual payout then two partials/full refund: immutable paid amount, contractual debt and explicit replayable settlement only',
  async () => {
    if (!pg) return
    await service.sweep(50)
    const first = await service.refresh(id)
    if (!first) throw new Error('no view')
    const action = {
      kind: 'payment',
      actorId,
      command: {
        operationId: crypto.randomUUID(),
        expectedLedgerVersion: first.ledgerVersion,
        expectedBonusCents: 26000,
        reference: 'Pix manual conferido',
      },
    } as const
    const accepted = await act(service, id, action)
    expect(accepted.paidBonusCents).toBe(26000)
    sourceFact = {
      ...sourceFact,
      version: 2,
      partialRefunds: [refund(sourceFact, { amount: '79750' })],
    }
    const afterA = await service.refresh(id)
    expect(afterA?.effectiveBonusCents).toBe(19500)
    sourceFact = {
      ...sourceFact,
      version: 3,
      partialRefunds: [
        ...sourceFact.partialRefunds,
        refund(sourceFact, { id: uuid('10'), amount: '79750' }),
      ],
    }
    const current = await service.refresh(id)
    expect(current?.contractualOutstandingCents).toBe(13000)
    expect(await act(service, id, action)).toEqual(accepted)
    if (!current) throw new Error('no current')
    const settlement = {
      kind: 'settlement',
      actorId,
      command: {
        operationId: crypto.randomUUID(),
        expectedLedgerVersion: current.ledgerVersion,
        amountCents: 13000,
        reference: 'Acordo documentado e recebido fora do sistema',
      },
    } as const
    const settled = await act(service, id, settlement)
    expect(settled.contractualOutstandingCents).toBe(0)
    expect(await act(service, id, settlement)).toEqual(settled)
    sourceFact = { ...sourceFact, version: 4, status: 'REFUNDED', fullRefundState: 'SUCCEEDED' }
    expect((await service.refresh(id))?.contractualOutstandingCents).toBe(13000)
    const row =
      await pg.sql`select bonus_cents, paid_bonus_cents from referrals.conversions where id=${id}`
    expect(row[0]?.bonus_cents).toBe(26000)
    expect(row[0]?.paid_bonus_cents).toBe(26000)
  },
)
run(
  'unknown/source outage, stale CAS and racing payout/settlement never fabricate payment or split effects',
  async () => {
    if (!pg) return
    await service.sweep(50)
    const old = await service.refresh(id)
    if (!old) throw new Error('view')
    sourceFact = {
      ...sourceFact,
      version: 2,
      partialRefunds: [refund(sourceFact, { state: 'UNKNOWN' })],
    }
    const action = {
      kind: 'payment',
      actorId,
      command: {
        operationId: crypto.randomUUID(),
        expectedLedgerVersion: old.ledgerVersion,
        expectedBonusCents: 26000,
        reference: 'stale operator decision',
      },
    } as const
    const results = await Promise.allSettled([act(service, id, action), act(service, id, action)])
    expect(results.every((r) => r.status === 'rejected')).toBe(true)
    const row =
      await pg.sql`select status, paid_bonus_cents from referrals.conversions where id=${id}`
    expect(row[0]?.status).toBe('eligible')
    expect(row[0]?.paid_bonus_cents).toBeNull()
    expect((await repo.history(id)).some((e) => e.data.kind === 'payment')).toBe(false)
    const unavailable = new BonusReconciliationService(repo, {
      async read() {
        throw new Error('source unavailable with secret')
      },
    })
    let refused = false
    try {
      await act(unavailable, id, action)
    } catch {
      refused = true
    }
    expect(refused).toBe(true)
    sourceFact = { ...sourceFact, version: 3, partialRefunds: [] }
    const fresh = await service.refresh(id)
    if (!fresh) throw new Error('view')
    const duplicate = {
      ...action,
      command: {
        ...action.command,
        operationId: crypto.randomUUID(),
        expectedLedgerVersion: fresh.ledgerVersion,
      },
    }
    const concurrent = await Promise.all([act(service, id, duplicate), act(service, id, duplicate)])
    expect(concurrent[0]).toEqual(concurrent[1])
    expect((await repo.history(id)).filter((e) => e.data.kind === 'payment').length).toBe(1)
  },
)
run(
  'legacy unclassified refund requires explicit documentary agreement, never guessed allocation',
  async () => {
    if (!pg) return
    sourceFact = {
      ...sourceFact,
      version: 2,
      allocation: null,
      partialRefunds: [refund(sourceFact, { legacy: true })],
    }
    const hold = await service.refresh(id)
    expect(hold?.effectiveBonusCents).toBeNull()
    expect(hold?.reviewState).toBe('needs_review')
    if (!hold) throw new Error('view')
    const result = await act(service, id, {
      kind: 'legacy_review',
      actorId,
      command: {
        operationId: crypto.randomUUID(),
        expectedLedgerVersion: hold.ledgerVersion,
        refundIds: sourceFact.partialRefunds.map((r) => r.id),
        agreedNetBonusCents: 13000,
        reference:
          'Contrato e comprovantes revisados; valor líquido acordado sem classificar a compra legada',
      },
    })
    expect(result.effectiveBonusCents).toBe(13000)
    expect((await repo.history(id)).filter((e) => e.data.kind === 'legacy_review').length).toBe(1)
  },
)
run(
  'old mature/pay writers are rejected; original deadline after INSERT rolls back all effects',
  async () => {
    if (!pg) return
    let oldWriterRefused = false
    try {
      await legacy.matureConversions(new Date(), 50)
    } catch {
      oldWriterRefused = true
    }
    expect(oldWriterRefused).toBe(true)
    expect((await pg.sql`select status from referrals.conversions where id=${id}`)[0]?.status).toBe(
      'pending',
    )
    let inserted = false
    let pending: Promise<boolean> | undefined
    await pg.sql.unsafe(
      `create function referrals.test_wait_bonus_commit() returns trigger language plpgsql as $$ begin if new.data->>'kind'='source' then perform pg_advisory_xact_lock(738001); end if; return null; end $$; create trigger test_wait_bonus_commit after insert on referrals.conversion_bonus_reconciliation_entries for each row execute function referrals.test_wait_bonus_commit()`,
    )
    const locker = await pg.sql.reserve()
    try {
      await locker`select pg_advisory_lock(738001)`
      // Start the same 200 ms lease after fixture DDL/lock setup, not before it.
      const ready = evidence(sourceFact)
      const deadline = new Date(Date.now() + 200).toISOString()
      // Observe rejection immediately: statement_timeout can fire while this test polls locks.
      // Always settle before teardown so no work reaches the next test's freshly seeded row.
      pending = repo
        .apply(paymentId, {
          ...ready,
          validUntil: deadline,
          assertCurrent() {
            const now = ready.assertCurrent()
            if (now >= Date.parse(deadline)) throw new Error('clipped window closed')
            return now
          },
        })
        .then(
          () => false,
          () => true,
        )
      for (let attempt = 0; attempt < 500; attempt++) {
        const waiting =
          await pg.sql`select 1 from pg_locks where locktype='advisory' and objid=738001 and granted=false`
        if (waiting.length) {
          inserted = true
          break
        }
      }
      expect(inserted).toBe(true)
      // SQL server observes its own clock. The lock is released only after the original deadline.
      while (Date.now() <= Date.parse(deadline)) await pg.sql`select 1`
      await locker`select pg_advisory_unlock(738001)`
      expect(await pending).toBe(true)
      expect((await repo.history(id)).length).toBe(0)
      expect(
        (await pg.sql`select bonus_basis_context from referrals.conversions where id=${id}`)[0]
          ?.bonus_basis_context,
      ).toBeNull()
    } finally {
      await locker`select pg_advisory_unlock_all()`
      await pending
      locker.release()
      await pg.sql.unsafe(
        'drop trigger test_wait_bonus_commit on referrals.conversion_bonus_reconciliation_entries; drop function referrals.test_wait_bonus_commit()',
      )
    }
  },
)

run(
  'deferred COMMIT guard enforces original Admin JWT expiry while Payments frame remains valid, rolling back payout and ledger',
  async () => {
    if (!pg) return
    await service.sweep(50)
    const current = await service.refresh(id)
    if (!current) throw new Error('missing view')
    const before = (await repo.history(id)).length
    const locker = await pg.sql.reserve()
    const frame = evidence(sourceFact)
    const deadline = new Date(Date.now() + 300).toISOString()
    // Test-only deferred witness runs before the real deferred guard. It removes only its own
    // statement timeout to isolate COMMIT validation from the independently tested query timeout.
    await pg.sql.unsafe(
      `create function referrals.test_bonus_deferred_wait() returns trigger language plpgsql as $$ begin if new.data->>'kind'='payment' then perform set_config('statement_timeout','0',true); perform pg_advisory_xact_lock(738002); end if; return null; end $$; create constraint trigger a_test_bonus_deferred_wait after insert on referrals.conversion_bonus_reconciliation_entries deferrable initially deferred for each row execute function referrals.test_bonus_deferred_wait()`,
    )
    try {
      await locker`select pg_advisory_lock(738002)`
      const action = {
        kind: 'payment',
        actorId,
        command: {
          operationId: crypto.randomUUID(),
          expectedLedgerVersion: current.ledgerVersion,
          expectedBonusCents: 26000,
          reference: 'Commit witness only',
        },
      } as const
      const authority = await adminAuthority(id, action, deadline)
      const pending = repo.apply(paymentId, frame, { conversionId: id, action, authority }).then(
        () => false,
        () => true,
      )
      let witnessed = false
      for (let attempt = 0; attempt < 1000; attempt++) {
        const waiting =
          await pg.sql`select 1 from pg_locks l join pg_stat_activity a on a.pid=l.pid where l.locktype='advisory' and l.objid=738002 and l.mode='ExclusiveLock' and not l.granted and a.datname=current_database()`
        if (waiting.length) {
          witnessed = true
          break
        }
      }
      expect(witnessed).toBe(true)
      while (Date.now() <= Date.parse(deadline)) await pg.sql`select 1`
      await locker`select pg_advisory_unlock(738002)`
      expect(await pending).toBe(true)
      const state =
        await pg.sql`select status,paid_bonus_cents from referrals.conversions where id=${id}`
      expect(state[0]?.status).toBe('eligible')
      expect(state[0]?.paid_bonus_cents).toBeNull()
      expect((await repo.history(id)).length).toBe(before)
    } finally {
      await locker`select pg_advisory_unlock_all()`
      locker.release()
      await pg.sql.unsafe(
        'drop trigger a_test_bonus_deferred_wait on referrals.conversion_bonus_reconciliation_entries; drop function referrals.test_bonus_deferred_wait()',
      )
    }
  },
)

run(
  'held bonuses do not starve later maturation or notices across complete keyset pages',
  async () => {
    if (!pg) return
    const [seed] =
      await pg.sql`select code_id,ambassador_id from referrals.conversions where id=${id}`
    if (!seed) throw new Error('seed conversion missing')
    for (let index = 0; index < 6; index++)
      await legacy.insertConversion({
        codeId: seed.code_id,
        ambassadorId: seed.ambassador_id,
        redemptionId: null,
        subscriberEmail: `separate-${index}@example.test`,
        audience: 'kids',
        paymentId: crypto.randomUUID(),
        subscriptionId: null,
        offerSlug: 'test',
        amountCents: 372900n,
        bonusCents: 26000,
        status: 'pending',
        paidAt: new Date(),
        maturesAt: new Date(Date.now() - 1),
      })
    const candidates = await repo.listCandidates(null, 50)
    const held = new Set(candidates.slice(0, 3).map((r) => r.paymentId))
    const source = {
      async read(ids: readonly string[]) {
        const facts = ids.map((paymentId) =>
          financialFact({ paymentId, fullRefundState: held.has(paymentId) ? 'UNKNOWN' : null }),
        )
        return { ...evidence(facts[0] ?? financialFact()), facts }
      },
    }
    const qualified = new BonusReconciliationService(repo, source, silentLogger)
    expect(await qualified.sweep(2)).toBe(4)
    const gateway = new FakeReferralsGateway()
    const sweep = new SweepConversionsService(
      legacy,
      gateway,
      { batchSize: 2, funnelPublicUrl: 'https://example.test' },
      silentLogger,
      undefined,
      qualified,
    )
    expect(await sweep.notify()).toBe(4)
    expect(gateway.calls.filter((c) => c.kind === 'sendEmail').length).toBe(4)
    const counts =
      await pg.sql`select status,count(*)::int as count from referrals.conversions group by status`
    expect(counts.find((r) => r.status === 'pending')?.count).toBe(3)
  },
)

run(
  'late deferred trigger AFTER the window guard cannot commit payout after original JWT expiration',
  async () => {
    if (!pg) return
    await service.sweep(50)
    const current = await service.refresh(id)
    if (!current) throw new Error('missing view')
    const before = (await repo.history(id)).length
    const barrier = await bonusDeferredBarrier(pg, 'payment')
    try {
      const action = {
        kind: 'payment',
        actorId,
        command: {
          operationId: crypto.randomUUID(),
          expectedLedgerVersion: current.ledgerVersion,
          expectedBonusCents: 26000,
          reference: 'Synthetic after-guard payout witness',
        },
      } as const
      const frame = evidence(sourceFact)
      const deadline = new Date(Date.now() + 1500).toISOString()
      const authority = await adminAuthority(id, action, deadline)
      const pending = repo.apply(paymentId, frame, { conversionId: id, action, authority }).then(
        () => false,
        () => true,
      )
      const reachedDeferred = await barrier.witnessThroughExpiry(pending, deadline)
      expect(reachedDeferred).toBe(true)
      expect(await pending).toBe(true)
      const rows =
        await pg.sql`select status,paid_bonus_cents from referrals.conversions where id=${id}`
      expect(rows[0]?.status).toBe('eligible')
      expect(rows[0]?.paid_bonus_cents).toBeNull()
      expect((await repo.history(id)).length).toBe(before)
    } finally {
      await barrier.close()
    }
  },
)

for (const mode of ['partial', 'mature'] as const) {
  run(
    `after-guard deferred work rolls back ${mode} ledger/eligibility when original Payments frame closes`,
    async () => {
      if (!pg) return
      if (mode === 'partial') await service.sweep(50)
      else await service.refresh(id)
      const expectedStatus = mode === 'partial' ? 'eligible' : 'pending'
      const before = (await repo.history(id)).length
      sourceFact = { ...sourceFact, version: 2, partialRefunds: [refund(sourceFact)] }
      const barrier = await bonusDeferredBarrier(pg, mode === 'mature' ? 'mature' : 'source')
      try {
        const frame = evidence(sourceFact)
        const pending = repo.apply(paymentId, frame, { mature: mode === 'mature' }).then(
          () => false,
          () => true,
        )
        const reachedDeferred = await barrier.witnessThroughExpiry(pending, frame.validUntil)
        expect(reachedDeferred).toBe(true)
        expect(await pending).toBe(true)
        const rows =
          await pg.sql`select status,paid_bonus_cents,bonus_cents from referrals.conversions where id=${id}`
        expect(rows[0]?.status).toBe(expectedStatus)
        expect(rows[0]?.paid_bonus_cents).toBeNull()
        expect(rows[0]?.bonus_cents).toBe(26000)
        expect((await repo.history(id)).length).toBe(before)
      } finally {
        await barrier.close()
      }
    },
  )
}

run(
  'FAM69: settled event reconciles immutable base; refunding only an extra never reduces the bonus',
  async () => {
    if (!pg) return
    sourceFact = {
      ...sourceFact,
      version: 2,
      partialRefunds: [refund(sourceFact, { component: 'extra', amount: '26950' })],
    }
    const memory = new InMemoryReferralRepository()
    const forbidden = async (): Promise<never> => {
      throw new Error('Aggregate-only source must not price a native bonus')
    }
    const consumer = new RecordConversionService(
      memory,
      new InMemoryAcquisitionRepository(memory),
      new InMemoryCampaignRepository(memory),
      {
        getPayment: forbidden,
        getSubscriptionCreatedAt: forbidden,
        readPaidHistory: forbidden,
      },
      { getOfferById: forbidden },
      { conversionOfferSlugs: [], bonusAmountCents: 26000, matureHours: 180 },
      silentLogger,
      undefined,
      service,
    )
    const delivery = {
      deliveryId: crypto.randomUUID(),
      eventName: 'payment.partially_refunded',
      payload: { paymentId, partialRefundId: uuid('9') },
    }
    expect(await consumer.execute(delivery)).toEqual({ kind: 'ok' })
    expect((await service.refresh(id))?.effectiveBonusCents).toBe(26000)
    expect((await service.refresh(id))?.originalBonusCents).toBe(26000)
    expect(await consumer.execute(delivery)).toEqual({ kind: 'ok' })
    const stored =
      await pg.sql`select bonus_cents, bonus_before_refund_cents from referrals.conversions where id=${id}`
    expect(stored[0]?.bonus_cents).toBe(26000)
    expect(stored[0]?.bonus_before_refund_cents).toBeNull()
  },
)
