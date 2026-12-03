import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import path from 'node:path'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { normalizeFinancialCaptures } from '../../../members/src/domain/entitlement/financial-coverage'
import { FirstChargeSetupService } from '../../src/application/create-subscription/first-charge-setup.service'
import { PlanChangeCreditService } from '../../src/application/create-subscription/plan-change-credit.service'
import { GetPaymentService } from '../../src/application/get-payment/get-payment.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import { RefundPaymentService } from '../../src/application/refund-payment/refund-payment.service'
import { buildCyclePayment } from '../../src/application/subscription/cycle-payment'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import type { RefundResult } from '../../src/domain/ports/payment-gateway.port'
import { DomainEvent } from '../../src/domain/shared/domain-event'
import { ValidationError } from '../../src/domain/shared/errors'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { ConcurrencyConflictError } from '../../src/infrastructure/persistence/drizzle/concurrency.error'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceJournal } from '../../src/infrastructure/persistence/drizzle/financial-source-journal'
import { DrizzleIdempotencyStore } from '../../src/infrastructure/persistence/drizzle/idempotency.store'
import { DrizzleMetricsRepository } from '../../src/infrastructure/persistence/drizzle/metrics.repository'
import { DrizzlePaidPeriodRecoveryQueue } from '../../src/infrastructure/persistence/drizzle/paid-period-recovery.repository'
import { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { DrizzleSubscriptionBillingRepository } from '../../src/infrastructure/persistence/drizzle/subscription-billing.repository'
import { RefundReconciliationWorker } from '../../src/infrastructure/workers/refund-reconciliation-worker'
import { FakePixGateway, InMemoryWebhookInbox, silentLogger } from '../fakes/in-memory'
import { prepareTestDatabase } from './test-database'

/**
 * Testes de ATOMICIDADE contra um Postgres REAL — as únicas invariantes que os
 * fakes em memória não conseguem provar (não há transação para dar rollback):
 *
 *  1. `save` grava agregado + eventos do outbox na MESMA transação (CLAUDE.md
 *     item 3): uma falha entre as duas escritas reverte AMBAS.
 *  2. O perdedor da concorrência otimista não deixa evento órfão no outbox real.
 *  3. A unique parcial `payments_txid_uq` vale no banco (migration 0002).
 *  4. A reciclagem de reserva de idempotência expirada é atômica sob concorrência.
 *
 * Usa o Postgres de dev (Docker, porta 5433) num banco DEDICADO
 * `sistemazero_test` (criado aqui; nunca toca os dados de dev do `sistemazero`).
 * Sem Postgres alcançável, a suíte é PULADA (skip) — `bun test` continua verde
 * em ambientes sem Docker/CI sem infra. Override: `TEST_DATABASE_URL`.
 */
const testDatabaseUrl = await prepareTestDatabase()
if (!testDatabaseUrl) {
  console.warn(
    '[tests/db] Postgres indisponível (porta 5433?) — testes de atomicidade PULADOS. ' +
      'Suba o Docker do banco ou defina TEST_DATABASE_URL para rodá-los.',
  )
}

/**
 * Evento envenenado: `event_name = null` viola a NOT NULL de `payments.outbox`
 * DENTRO da transação do `save`, DEPOIS da escrita do pagamento — exatamente a
 * falha-no-meio que prova (ou refuta) o rollback conjunto.
 */
class PoisonEvent extends DomainEvent {
  readonly eventName = null as unknown as string
  toPayload(): Record<string, unknown> {
    return { poison: true }
  }
}

/** `addEvent` é protected (restrição só de compile-time) — o teste injeta a falha por cast. */
function addPoisonEvent(payment: PaymentAggregate): void {
  ;(payment as unknown as { addEvent(event: DomainEvent): void }).addEvent(
    new PoisonEvent(payment.id),
  )
}

function newPixPayment(id?: string): PaymentAggregate {
  return PaymentAggregate.create({
    id,
    consumerId: 'sys-test',
    amount: Money.fromCents(1000),
    method: PaymentMethod.pix(),
    idempotencyKey: IdempotencyKey.create(`idem-${crypto.randomUUID()}`),
  })
}

/**
 * ⚠️ NÃO use `expect(...).rejects` com promises do drizzle/postgres-js aqui:
 * o postgres-js usa THENABLES preguiçosos e o `.rejects` do bun:test interage
 * mal com eles quando a falha vem de uma query dentro de transação — a rejeição
 * só era entregue quando o pool morria no teardown (timeout de 5s no teste +
 * "(unnamed)" fantasma + CONNECTION_ENDED). try/catch é determinístico.
 */
async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
    return null
  } catch (error) {
    return error
  }
}

describe.skipIf(!testDatabaseUrl)('Atomicidade no Postgres real (outbox/version/unique)', () => {
  let conn: DbConnection
  let repo: DrizzlePaymentRepository

  beforeAll(async () => {
    conn = createDbConnection(testDatabaseUrl as string, { max: 5 })
    // Mesmo journal do drizzle-kit (drizzle.config.ts): tabela própria do package
    // no schema `drizzle`. A migration 0000 cria o schema `payments` do zero.
    await migrate(conn.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '..',
        '..',
        'src',
        'infrastructure',
        'persistence',
        'drizzle',
        'migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    repo = new DrizzlePaymentRepository(conn.db)
  }, 60_000)

  afterAll(async () => {
    await conn?.close()
  })

  beforeEach(async () => {
    await conn.sql`
      truncate table payments.entitlement_source_heads, payments.entitlement_source_snapshots,
                     payments.subscriptions, payments.payments, payments.outbox,
                     payments.idempotency_keys, payments.webhook_deliveries
      restart identity cascade
    `
  })

  test('contrato aceito acompanha pagamento e outbox no mesmo commit e rollback', async () => {
    const contractId = crypto.randomUUID(),
      hash = 'a'.repeat(64)
    const create = () =>
      PaymentAggregate.create({
        consumerId: 'funnel',
        amount: Money.fromCents(1000),
        method: PaymentMethod.pix(),
        idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
        metadata: {
          purchaseContractId: contractId,
          purchaseContractHash: hash,
          privateField: 'not-in-event',
        },
      })
    const paid = create()
    paid.markPaid(new Date('2026-11-30T10:00:00Z'))
    await repo.save(paid)
    const [event] =
      await conn.sql`select payload from payments.outbox where aggregate_id=${paid.id} and event_name='payment.paid'`
    expect(event?.payload).toMatchObject({ purchaseContract: { version: 1, id: contractId, hash } })
    expect(JSON.stringify(event?.payload)).not.toContain('not-in-event')
    const failed = create()
    failed.markPaid()
    addPoisonEvent(failed)
    expect(await rejectionOf(repo.save(failed))).not.toBeNull()
    expect(await repo.findById(failed.id)).toBeNull()
    expect(
      await conn.sql`select id from payments.outbox where aggregate_id=${failed.id}`,
    ).toHaveLength(0)
    expect(failed.events.length).toBeGreaterThan(0)
  })

  test('fila de período pago é atômica, concorrente e só conclui com prova de resolução', async () => {
    const make = async () => {
      const subscription = SubscriptionAggregate.create({
        consumerId: 'funnel',
        amount: Money.fromCents(1000),
        card: { brand: 'visa', last4: '4242' },
        providerPlanId: 'local-plan',
        intervalMonths: 1,
        idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
        metadata: { purchaseContractId: crypto.randomUUID(), purchaseContractHash: 'a'.repeat(64) },
      })
      subscription.registerProviderSubscription(`local-provider-${crypto.randomUUID()}`)
      subscription.activate()
      const chargeId = `local-charge-${crypto.randomUUID()}`
      subscription.recordCharge(chargeId)
      await new DrizzleSubscriptionRepository(conn.db).save(subscription)
      return {
        subscription,
        payment: buildCyclePayment({ subscription, chargeId, status: 'PAID' }),
        chargeId,
      }
    }
    const a = await make(),
      b = await make(),
      failed = await make()
    addPoisonEvent(failed.payment)
    expect(await rejectionOf(repo.save(failed.payment))).not.toBeNull()
    expect(
      await conn.sql`select payment_id from payments.paid_period_recovery where payment_id=${failed.payment.id}`,
    ).toHaveLength(0)
    await repo.save(a.payment)
    await repo.save(b.payment)
    const queue = new DrizzlePaidPeriodRecoveryQueue(conn.db)
    expect(await queue.completeResolved(a.payment.id)).toBe(false)
    const [one, two] = await Promise.all([
      queue.claimDue({ limit: 1, retryAfterMs: 120_000 }),
      new DrizzlePaidPeriodRecoveryQueue(conn.db).claimDue({ limit: 1, retryAfterMs: 120_000 }),
    ])
    expect(one).toHaveLength(1)
    expect(two).toHaveLength(1)
    expect(one[0]?.paymentId).not.toBe(two[0]?.paymentId)
    expect(await queue.claimDue({ limit: 10, retryAfterMs: 120_000 })).toHaveLength(0)
    const current = await repo.findById(a.payment.id)
    if (!current) throw new Error('Expected actual paid capture')
    const now = new Date()
    current.confirmObservedSubscriptionPeriod({
      subscriptionId: a.subscription.id,
      provider: 'EFI',
      providerPaymentId: a.chargeId,
      providerSubscriptionId: a.subscription.providerSubscriptionId!,
      amount: Money.fromCents(1000),
      period: { startsAt: '2026-09-16T12:00:00.000Z', endsAt: '2026-10-16T12:00:00.000Z' },
      observedAt: now,
      confirmedAt: now,
      observationId: crypto.randomUUID(),
    })
    await repo.save(current)
    expect(await queue.completeResolved(current.id)).toBe(true)
    expect(
      await conn.sql`select payment_id from payments.paid_period_recovery where payment_id=${current.id}`,
    ).toHaveLength(0)
    expect(
      await conn.sql`select payment_id from payments.paid_period_recovery where payment_id=${b.payment.id}`,
    ).toHaveLength(1)
    await conn.sql`update payments.payments set cycle_access='{"version":2,"kind":"VERIFIED_PERIOD","period":{}}'::jsonb where id=${b.payment.id}`
    expect(await rejectionOf(queue.completeResolved(b.payment.id))).not.toBeNull()
    expect(
      await conn.sql`select payment_id from payments.paid_period_recovery where payment_id=${b.payment.id}`,
    ).toHaveLength(1)
    await conn.sql`update payments.payments set cycle_access=${JSON.stringify(b.payment.cycleAccess)}::jsonb where id=${b.payment.id}`
    const refundable = await repo.findById(b.payment.id)
    if (!refundable) throw new Error('Expected synthetic capture')
    refundable.refund({ refundedAt: now, providerRefundId: 'controlled-local-refund' })
    await repo.save(refundable)
    expect(await queue.completeResolved(refundable.id)).toBe(true)
  })

  async function creditSource() {
    const accountId = crypto.randomUUID(),
      changeId = crypto.randomUUID(),
      targetLeadId = crypto.randomUUID()
    const subscription = SubscriptionAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(6990),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'qa-credit-plan',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
      metadata: { accountUserId: accountId },
    })
    subscription.registerProviderSubscription('qa-credit-source')
    subscription.activate()
    await new DrizzleSubscriptionRepository(conn.db).save(subscription)
    const startsAt = new Date(`${saoPauloDayKey()}T03:00:00.000Z`)
    const period = {
      startsAt: startsAt.toISOString(),
      endsAt: new Date(startsAt.getTime() + 30 * 86_400_000).toISOString(),
    }
    const source = buildCyclePayment({
      subscription,
      chargeId: 'qa-credit-capture',
      status: 'PAID',
      cycleAccess: { version: 1, kind: 'VERIFIED_PERIOD', period },
    })
    await repo.save(source)
    const input = {
      sourcePaymentId: source.id,
      consumerId: 'funnel',
      accountId,
      changeId,
      targetLeadId,
      creditCents: 6990,
      targetIdempotencyKey: crypto.randomUUID(),
      targetRequestHash: 'frozen',
      accountEmail: 'qa@example.test',
    }
    const required = async () => {
      const row = await repo.findById(source.id)
      if (!row) throw new Error('Expected capture')
      return row
    }
    return { subscription, source, input, required, period }
  }

  async function unpaidCreditReversal() {
    const f = await creditSource(),
      subscriptions = new DrizzleSubscriptionRepository(conn.db)
    const reserved = await f.required(),
      past = new Date(Date.now() - 180_000)
    const { claim } = reserved.reservePlanChangeCredit(f.input, past)
    await repo.save(reserved)
    const executing = await f.required()
    const started = executing.startPlanChangeCredit(
      claim.changeId,
      claim.targetSubscriptionId,
      past,
    )
    if (!started) throw new Error('Expected original credit execution')
    await repo.save(executing)
    const unknown = await f.required()
    unknown.observePlanChangeCredit(
      started.changeId,
      started.targetSubscriptionId,
      started.executionId,
      'UNKNOWN',
      null,
      past,
    )
    await repo.save(unknown)
    const target = SubscriptionAggregate.create({
      id: claim.targetSubscriptionId,
      consumerId: 'funnel',
      amount: Money.fromCents(9700),
      firstChargeAmountInCents: 2710,
      intervalMonths: 1,
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: '31',
      idempotencyKey: IdempotencyKey.create(claim.targetIdempotencyKey),
      metadata: {
        accountUserId: claim.accountId,
        leadId: claim.targetLeadId,
        planChangeId: claim.changeId,
        planChangeCreditSource: f.source.id,
      },
    })
    target.registerProviderSubscription('811')
    target.registerFirstCharge('492')
    target.activate()
    target.cancel()
    await subscriptions.save(target)
    const cash = buildCyclePayment({ subscription: target, chargeId: '492', status: 'FAILED' })
    await repo.save(cash)
    const gateway = new FakePixGateway()
    gateway.observeCreatedCharge = async ({ id }) => ({
      providerPaymentId: id,
      localReference: target.id,
      method: 'CREDIT_CARD',
      currency: 'BRL',
      amountInCents: 2710n,
      status: 'FAILED',
      paidAt: null,
    })
    gateway.observeCreatedSubscription = async (id) => ({
      providerSubscriptionId: id,
      localReference: target.id,
      method: 'CREDIT_CARD',
      currency: 'BRL',
      amountInCents: 9700n,
      status: 'CANCELED',
      planId: '31',
      intervalMonths: 1,
      repeats: null,
    })
    const source = await f.required(),
      credits = new PlanChangeCreditService(repo, subscriptions, gateway)
    const basis = await credits.releaseIfReverted(source)
    if (!basis) throw new Error('Expected qualified unpaid reversal basis')
    source.requestRefund(new Date())
    return { ...f, source, cash, target, basis, subscriptions, gateway }
  }

  test.each([
    'unchanged',
    'paid',
    'revised',
    'poison',
    'expired',
  ] as const)('credit reversal persists only with its original dependency read through commit: %s', async (scenario) => {
    const f = await unpaidCreditReversal()
    if (scenario === 'unchanged') {
      expect(await rejectionOf(repo.save(f.source))).not.toBeNull()
      expect(
        await rejectionOf(
          repo.save(f.source, { providerReadStartedAt: f.basis.providerReadStartedAt }),
        ),
      ).not.toBeNull()
      await repo.save(f.source, f.basis)
      expect((await f.required()).planChangeCredit?.state).toBe('RELEASED')
      expect((await f.required()).refundOperation?.state).toBe('EXECUTING')
    } else {
      if (scenario === 'paid') {
        const cash = await repo.findById(f.cash.id)
        if (!cash?.subscriptionId || !cash.providerPaymentId)
          throw new Error('Expected owned target cash')
        cash.confirmSubscriptionChargePaid({
          subscriptionId: cash.subscriptionId,
          provider: 'EFI',
          providerPaymentId: cash.providerPaymentId,
          amount: cash.amount,
          paidAt: new Date(),
        })
        await repo.save(cash)
      } else if (scenario === 'revised') {
        const target = await f.subscriptions.findById(f.target.id)
        if (!target) throw new Error('Expected target')
        await f.subscriptions.save(target)
      } else if (scenario === 'poison') addPoisonEvent(f.source)
      const basis =
        scenario === 'expired'
          ? { ...f.basis, providerReadStartedAt: new Date(Date.now() - 15_000) }
          : f.basis
      expect(await rejectionOf(repo.save(f.source, basis))).not.toBeNull()
      expect((await f.required()).planChangeCredit?.state).toBe('UNKNOWN')
      expect((await f.required()).refundOperation).toBeNull()
    }
    expect(f.gateway.refundedCard).toHaveLength(0)
  })

  test('cash arriving after a qualified unpaid reversal remains recorded without resurrecting the released financing', async () => {
    const f = await unpaidCreditReversal()
    await repo.save(f.source, f.basis)
    expect((await f.required()).planChangeCredit).toMatchObject({
      state: 'RELEASED',
      releaseReason: 'TARGET_UNPAID_AND_CANCELED',
    })
    const parent = (await f.subscriptions.findById(f.target.id))!
    parent.registerInitialProviderPayment('492')
    await f.subscriptions.save(parent)
    await f.subscriptions.bindInitialPayment({
      subscriptionId: parent.id,
      consumerId: parent.consumerId,
      provider: parent.provider,
      providerSubscriptionId: parent.providerSubscriptionId!,
      providerPaymentId: '492',
      paymentId: f.cash.id,
    })
    const cash = (await repo.findById(f.cash.id))!,
      paidAt = new Date(),
      period = {
        startsAt: paidAt.toISOString(),
        endsAt: new Date(paidAt.getTime() + 30 * 86_400_000).toISOString(),
      }
    cash.confirmSubscriptionChargePaid({
      subscriptionId: parent.id,
      provider: parent.provider,
      providerPaymentId: '492',
      amount: cash.amount,
      paidAt,
      access: { version: 1, kind: 'VERIFIED_PERIOD', period },
    })
    await repo.save(cash)
    await f.subscriptions.recordPaidCycle({
      subscriptionId: parent.id,
      consumerId: parent.consumerId,
      provider: parent.provider,
      providerSubscriptionId: parent.providerSubscriptionId!,
      chargeId: '492',
      paidAt,
    })
    const current = await new DrizzleFinancialSourceJournal(conn.db).observe(
      { kind: 'subscription', id: parent.id },
      parent.consumerId,
    )
    expect(current.snapshot.facts.captures).toMatchObject([
      {
        paymentId: cash.id,
        state: 'PAID',
        amountInCents: '2710',
        ledgerConfirmed: true,
        financing: { status: 'unqualified' },
      },
    ])
    const normalized = normalizeFinancialCaptures(current.snapshot, {
      accessPolicy: { mode: 'billing_cycle', durationValue: null, durationUnit: null },
      oneTimeStartsAt: null,
    })
    expect(normalized.captures).toEqual([])
    expect(normalized.review).toEqual([{ paymentId: cash.id, reason: 'FINANCING_UNQUALIFIED' }])
    expect((await repo.findById(cash.id))?.status).toBe('PAID')
    expect((await f.required()).planChangeCredit?.state).toBe('RELEASED')
  })

  test('credit reversal holds the target source until its own commit across two connections', async () => {
    if (!testDatabaseUrl) throw new Error('Expected owned disposable database')
    const f = await unpaidCreditReversal(),
      other = createDbConnection(testDatabaseUrl, { max: 2 })
    let announce = () => {},
      release = () => {}
    const entered = new Promise<void>((resolve) => {
        announce = resolve
      }),
      gate = new Promise<void>((resolve) => {
        release = resolve
      })
    let saving: Promise<unknown> | undefined,
      writing: Promise<unknown> | undefined,
      holding: Promise<unknown> | undefined
    let saveComplete = false,
      writeComplete = false
    const waiters = async (count: number) => {
      const deadline = Date.now() + 1000
      while (Date.now() < deadline) {
        const [row] =
          await conn.sql`select count(*)::int n from pg_locks where locktype='advisory' and not granted and database=(select oid from pg_database where datname=current_database())`
        if (row && row.n >= count) return
        await Bun.sleep(5)
      }
      throw new Error(`Expected ${count} actual advisory lock waiters`)
    }
    try {
      await conn.sql`create function payments.mp13_pause_credit_reversal() returns trigger language plpgsql as $$ begin
        if NEW.metadata->'planChangeCredit'->>'releaseReason'='TARGET_UNPAID_AND_CANCELED' then
          perform pg_advisory_xact_lock(hashtextextended('mp13-credit-reversal-test',0));
        end if; return NEW; end $$`
      await conn.sql`create trigger hold_credit_reversal_commit before update on payments.payments for each row execute function payments.mp13_pause_credit_reversal()`
      holding = Promise.resolve(
        other.sql.begin(async (tx) => {
          await tx`select pg_advisory_xact_lock(hashtextextended('mp13-credit-reversal-test',0))`
          announce()
          await gate
        }),
      )
      await Promise.race([
        entered,
        holding.then(() => {
          throw new Error('Gate ended before entering')
        }),
      ])
      saving = repo.save(f.source, f.basis).then(() => {
        saveComplete = true
      })
      await waiters(1)
      const competing = new DrizzlePaymentRepository(other.db),
        cash = await competing.findById(f.cash.id)
      if (!cash) throw new Error('Expected current target cash')
      writing = competing.save(cash).then(() => {
        writeComplete = true
      })
      await waiters(2)
      expect(saveComplete).toBe(false)
      expect(writeComplete).toBe(false)
      expect((await f.required()).planChangeCredit?.state).toBe('UNKNOWN')
      release()
      await saving
      await writing
      expect((await f.required()).planChangeCredit?.state).toBe('RELEASED')
      expect((await repo.findById(f.cash.id))?.version).toBe(
        f.basis.creditReversal!.targetPaymentVersion + 1,
      )
    } finally {
      release()
      await Promise.allSettled([holding, saving, writing])
      await conn.sql`drop trigger if exists hold_credit_reversal_commit on payments.payments`
      await conn.sql`drop function if exists payments.mp13_pause_credit_reversal()`
      await other.close()
    }
  }, 10_000)

  test('credit reversal SQL rejects a missing release reason even with an otherwise current read', async () => {
    const f = await unpaidCreditReversal(),
      claim = f.source.planChangeCredit
    if (!claim) throw new Error('Expected owned release')
    const metadata = { ...f.source.metadata, planChangeCredit: { ...claim, releaseReason: null } }
    expect(
      await rejectionOf(
        conn.sql.begin(async (tx) => {
          await tx`select set_config('payments.provider_settlement_read',${JSON.stringify({ paymentId: f.source.id, startedAt: f.basis.providerReadStartedAt.toISOString() })},true)`
          await tx`select set_config('payments.credit_reversal_read',${JSON.stringify({ sourcePaymentId: f.source.id, sourcePaymentVersion: f.source.version, ...f.basis.creditReversal })},true)`
          await tx`update payments.payments set metadata=${JSON.stringify(metadata)}::jsonb,version=version+1 where id=${f.source.id}`
        }),
      ),
    ).toMatchObject({ code: '23514', constraint_name: 'credit_reversal_source' })
    expect((await f.required()).planChangeCredit?.state).toBe('UNKNOWN')
  })

  test('lookup canônico usa consumidor e chave no banco real, lendo o estado atual sem nova venda', async () => {
    const payment = newPixPayment()
    await repo.save(payment)
    const other = PaymentAggregate.create({
      consumerId: 'another-consumer',
      amount: Money.fromCents(1000),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(payment.idempotencyKey),
    })
    await repo.save(other)
    const paidAt = new Date('2026-12-01T12:05:00.000Z')
    const persisted = await repo.findById(payment.id)
    if (!persisted) throw new Error('Pagamento persistido ausente.')
    persisted.markPaid(paidAt)
    await repo.save(persisted)
    const read = new GetPaymentService(repo)
    expect(await read.byIdempotencyKey(payment.consumerId, payment.idempotencyKey)).toMatchObject({
      id: payment.id,
      status: 'PAID',
      paidAt: paidAt.toISOString(),
    })
    expect(await read.byIdempotencyKey(other.consumerId, payment.idempotencyKey)).toMatchObject({
      id: other.id,
      status: 'PENDING',
      paidAt: null,
    })
    expect(
      await rejectionOf(read.byIdempotencyKey('not-the-owner', payment.idempotencyKey)),
    ).toMatchObject({ code: 'PAYMENT_NOT_FOUND' })
    const rows = await conn.sql`select id from payments.payments`
    expect(rows).toHaveLength(2)
  })

  test('review011 SQL: crédito venceu CAS; refund concorrente não chama banco e projeção conserva valor/período busy', async () => {
    const f = await creditSource()
    const credit = await f.required(),
      staleRefund = await f.required()
    credit.reservePlanChangeCredit(f.input, new Date())
    staleRefund.requestRefund(new Date())
    await repo.save(credit)
    expect(await rejectionOf(repo.save(staleRefund))).toBeInstanceOf(ConcurrencyConflictError)
    const executing = await f.required()
    const claim = executing.planChangeCredit
    if (!claim) throw new Error('Expected funding claim')
    executing.startPlanChangeCredit(f.input.changeId, claim.targetSubscriptionId, new Date())
    await repo.save(executing)
    const gateway = new FakePixGateway()
    const refund = new RefundPaymentService(repo, gateway, silentLogger)
    expect(await rejectionOf(refund.execute(f.source.id))).toMatchObject({ code: 'CREDIT_IN_USE' })
    expect(gateway.refundedCard).toHaveLength(0)
    const projection = (
      await new DrizzleSubscriptionBillingRepository(conn.db).readForSubscriptions(
        [f.subscription.id],
        new Date(),
      )
    ).get(f.subscription.id)
    expect(projection).toMatchObject({
      fundingBusy: true,
      paidPeriod: f.period,
      paidCycle: { paymentId: f.source.id, amountInCents: 6990 },
    })
  })

  test('review011 SQL: refund venceu CAS; crédito concorrente e retry não podem reservar captura', async () => {
    const f = await creditSource()
    const staleCredit = await f.required(),
      refund = await f.required()
    staleCredit.reservePlanChangeCredit(f.input, new Date())
    const operation = refund.requestRefund(new Date())
    if (!operation) throw new Error('Expected refund')
    await repo.save(refund)
    expect(await rejectionOf(repo.save(staleCredit))).toBeInstanceOf(ConcurrencyConflictError)
    const unknown = await f.required()
    unknown.observeRefund(operation.executionId, 'UNKNOWN', 'NETWORK_UNKNOWN', new Date())
    await repo.save(unknown)
    const credits = new PlanChangeCreditService(
      repo,
      new DrizzleSubscriptionRepository(conn.db),
      new FakePixGateway(),
    )
    expect(
      await rejectionOf(
        credits.reserve({
          consumerId: 'funnel',
          idempotencyKey: f.input.targetIdempotencyKey,
          requestHash: f.input.targetRequestHash,
          amountInCents: 9700,
          firstChargeAmountInCents: 2710,
          intervalMonths: 1,
          customer: { name: 'QA', email: 'qa@example.test', document: '52998224725' },
          metadata: {
            accountUserId: f.input.accountId,
            leadId: f.input.targetLeadId,
            planChangeId: f.input.changeId,
          },
          planChangeCredit: f.input,
        }),
      ),
    ).toMatchObject({ code: 'CREDIT_SOURCE_BUSY' })
    const projection = (
      await new DrizzleSubscriptionBillingRepository(conn.db).readForSubscriptions(
        [f.subscription.id],
        new Date(),
      )
    ).get(f.subscription.id)
    expect(projection).toMatchObject({
      fundingBusy: true,
      paidPeriod: f.period,
      paidCycle: { paymentId: f.source.id, amountInCents: 6990 },
    })
  })

  test('review011 SQL: refund preempta RESERVED no mesmo CAS; executor antigo não ganha autoridade', async () => {
    const f = await creditSource()
    const reserved = await f.required()
    reserved.reservePlanChangeCredit(f.input, new Date())
    await repo.save(reserved)
    const staleExecution = await f.required(),
      refund = await f.required()
    const claim = staleExecution.planChangeCredit
    if (!claim) throw new Error('Expected funding claim')
    expect(
      staleExecution.startPlanChangeCredit(
        f.input.changeId,
        claim.targetSubscriptionId,
        new Date(),
      ),
    ).not.toBeNull()
    refund.requestRefund(new Date())
    await repo.save(refund)
    expect(await rejectionOf(repo.save(staleExecution))).toBeInstanceOf(ConcurrencyConflictError)
    const current = await f.required()
    expect(current.planChangeCredit?.state).toBe('RELEASED')
    expect(current.refundOperation?.state).toBe('EXECUTING')
  })

  test('review011 SQL: worker encontra e encerra rascunho sem provedor após preempção durável', async () => {
    const f = await creditSource()
    const source = await f.required()
    const { claim } = source.reservePlanChangeCredit(f.input, new Date())
    await repo.save(source)
    const subscriptions = new DrizzleSubscriptionRepository(conn.db)
    const target = SubscriptionAggregate.create({
      id: claim.targetSubscriptionId,
      consumerId: 'funnel',
      amount: Money.fromCents(9700),
      firstChargeAmountInCents: 2710,
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'plan',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(claim.targetIdempotencyKey),
      metadata: {
        planChangeCreditSource: f.source.id,
        planChangeId: claim.changeId,
        accountUserId: claim.accountId,
        leadId: claim.targetLeadId,
      },
    })
    await subscriptions.save(target)
    await conn.sql`update payments.subscriptions set created_at=now()-interval '2 minutes' where id=${target.id}`
    expect(
      (await subscriptions.claimFirstChargeSetups(10)).some((row) => row.id === target.id),
    ).toBe(false)
    // JSON histórico não-array não pode quebrar o seletor nem liberar um rascunho ativo.
    await conn.sql`update payments.payments set metadata=jsonb_set(metadata, '{planChangeCreditHistory}', '{}'::jsonb) where id=${f.source.id}`
    expect(
      (await subscriptions.claimFirstChargeSetups(10)).some((row) => row.id === target.id),
    ).toBe(false)
    await conn.sql`update payments.payments set metadata=metadata-'planChangeCreditHistory' where id=${f.source.id}`
    const released = await f.required()
    released.releaseUnstartedPlanChangeCredit(
      claim.changeId,
      claim.targetSubscriptionId,
      new Date(),
    )
    await repo.save(released)
    // C1 passa ao histórico; a geração C2 permanece intocada pelo fechamento de T1.
    const next = await f.required()
    const second = next.reservePlanChangeCredit(f.input, new Date()).claim
    await repo.save(next)
    expect(
      (await subscriptions.claimFirstChargeSetups(10)).some((row) => row.id === target.id),
    ).toBe(true)
    const gateway = new FakePixGateway()
    const setup = new FirstChargeSetupService(
      subscriptions,
      repo,
      gateway,
      new HandleSubscriptionNotificationService(
        subscriptions,
        repo,
        gateway,
        new InMemoryWebhookInbox(),
        silentLogger,
      ),
      silentLogger,
    )
    await setup.resume(target.id)
    expect((await subscriptions.findById(target.id))?.status).toBe('CANCELED')
    expect((await subscriptions.findById(target.id))?.cancellationRecord?.origin).toBe('CONSUMER')
    expect((await f.required()).planChangeCredit?.targetSubscriptionId).toBe(
      second.targetSubscriptionId,
    )
    expect((await f.required()).planChangeCredit?.state).toBe('RESERVED')
    await conn.sql`update payments.subscriptions set first_charge_next_attempt_at=null where id=${target.id}`
    expect(
      (await subscriptions.claimFirstChargeSetups(10)).some((row) => row.id === target.id),
    ).toBe(false)
    expect(gateway.preparationCount).toBe(0)
    expect(gateway.activationCount).toBe(0)
  })

  test('save grava pagamento + evento do outbox juntos (commit conjunto)', async () => {
    const payment = newPixPayment()
    await repo.save(payment)

    const [row] = await conn.sql`
      select status, version from payments.payments where id = ${payment.id}`
    expect(row?.status).toBe('PENDING')
    const events = await conn.sql`
      select event_name from payments.outbox where aggregate_id = ${payment.id}`
    expect(events.map((e) => e.event_name).sort()).toEqual([
      'entitlement_source.changed',
      'payment.created',
    ])
  })

  test('review009 SQL: B lê depois do claim persistido e não envia outro estorno; confirmação e outbox únicos', async () => {
    let enter = () => {}
    let release = () => {}
    const entered = new Promise<void>((resolve) => {
      enter = resolve
    })
    const held = new Promise<void>((resolve) => {
      release = resolve
    })
    class HeldRefundGateway extends FakePixGateway {
      effects = 0
      override async refundCardCharge(id: string, amount: Money): Promise<RefundResult> {
        this.effects++
        if (this.effects === 1) {
          enter()
          await held
        }
        return super.refundCardCharge(id, amount)
      }
    }
    const payment = PaymentAggregate.create({
      consumerId: 'sys-test',
      amount: Money.fromCents(1000),
      method: PaymentMethod.creditCard({
        token: 'tok',
        brand: 'visa',
        last4: '4242',
        installments: 1,
      }),
      idempotencyKey: IdempotencyKey.create(`refund-${crypto.randomUUID()}`),
      metadata: { offerId: 'offer-frozen', purchasedOffer: { price: 1000, version: 1 } },
    })
    payment.registerProviderCharge({ providerPaymentId: 'charge-review009-sql' })
    payment.markPaid()
    await repo.save(payment)
    const gateway = new HeldRefundGateway()
    const service = new RefundPaymentService(repo, gateway, silentLogger)
    const first = service.execute(payment.id).then(
      (value) => ({ value }),
      (error: unknown) => ({ error }),
    )
    await entered
    try {
      const [claimed] =
        await conn.sql`select metadata->'refundOperation'->>'state' as state from payments.payments where id = ${payment.id}`
      expect(claimed?.state).toBe('EXECUTING')
      await service.execute(payment.id)
    } finally {
      release()
    }
    await first
    expect(gateway.effects).toBe(1)
    const stored = await repo.findById(payment.id)
    expect(stored?.status).toBe('PAID')
    expect(stored?.refundOperation?.state).toBe('UNKNOWN')
    expect(stored?.metadata.purchasedOffer).toEqual({ price: 1000, version: 1 })
    const [events] =
      await conn.sql`select count(*)::int as count from payments.outbox where aggregate_id = ${payment.id} and event_name = 'payment.refunded'`
    expect(events?.count).toBe(0)
  })

  test('review009 SQL: operação JSONB malformada não vira ausência e não dispara efeito', async () => {
    const payment = newPixPayment()
    payment.registerProviderCharge({ providerPaymentId: 'pix-review009', txid: 'txid-review009' })
    payment.markPaid()
    await repo.save(payment)
    const invalid = JSON.stringify({ state: 'READY' })
    await conn.sql`update payments.payments set metadata = jsonb_set(metadata, '{refundOperation}', ${invalid}::jsonb) where id = ${payment.id}`
    const gateway = new FakePixGateway()
    const service = new RefundPaymentService(repo, gateway, silentLogger)
    expect(await rejectionOf(service.execute(payment.id))).toBeInstanceOf(ValidationError)
    expect(gateway.refundedPix).toHaveLength(0)
  })

  test('review009 SQL: cursor progride após operação corrompida com batch 1 em dois ticks', async () => {
    class ProcessingGateway extends FakePixGateway {
      override async refundCardCharge(id: string, _amount: Money): Promise<RefundResult> {
        return { providerRefundId: id, status: 'PROCESSING' }
      }
    }
    const invalid = newPixPayment('10000000-0000-4000-8000-000000000001')
    invalid.registerProviderCharge({
      providerPaymentId: 'pix-invalid-review009',
      txid: 'invalid-refund-txid',
    })
    invalid.markPaid()
    await repo.save(invalid)
    const corrupt = JSON.stringify({ state: 'UNKNOWN' })
    await conn.sql`update payments.payments set metadata = jsonb_set(metadata, '{refundOperation}', ${corrupt}::jsonb), updated_at = now() - interval '10 minutes' where id = ${invalid.id}`
    const valid = PaymentAggregate.create({
      id: '20000000-0000-4000-8000-000000000002',
      consumerId: 'sys-test',
      amount: Money.fromCents(1000),
      method: PaymentMethod.creditCard({
        token: 'tok',
        brand: 'visa',
        last4: '4242',
        installments: 1,
      }),
      idempotencyKey: IdempotencyKey.create(`refund-valid-${crypto.randomUUID()}`),
    })
    valid.registerProviderCharge({ providerPaymentId: 'charge-valid-review009' })
    valid.markPaid()
    await repo.save(valid)
    const gateway = new ProcessingGateway()
    const service = new RefundPaymentService(repo, gateway, silentLogger)
    expect((await service.execute(valid.id)).status).toBe('PAID')
    gateway.cardStatus = 'REFUNDED'
    const version = (await repo.findById(valid.id))?.version
    await conn.sql`update payments.payments set updated_at = now() - interval '10 minutes' where id = ${valid.id}`
    const worker = new RefundReconciliationWorker(repo, service, silentLogger, {
      intervalMs: 1000,
      batchSize: 1,
      staleAfterMs: 0,
    })
    await worker.tick()
    expect((await repo.findById(valid.id))?.status).toBe('PAID')
    expect((await repo.findById(valid.id))?.version).toBe(version)
    await worker.tick()
    expect((await repo.findById(valid.id))?.status).toBe('PAID')
    expect((await repo.findById(valid.id))?.version).toBe((version ?? 0) + 1)
    expect((await repo.findById(valid.id))?.refundOperation?.state).toBe('UNKNOWN')
    const [untouched] =
      await conn.sql`select status from payments.payments where id = ${invalid.id}`
    expect(untouched?.status).toBe('PAID')
    expect(gateway.refundedPix).toHaveLength(0)
  })

  test('falha no meio da transação (INSERT novo) → NADA fica gravado (rollback conjunto)', async () => {
    const payment = newPixPayment()
    addPoisonEvent(payment) // o INSERT do outbox vai violar NOT NULL após o INSERT do pagamento

    expect(await rejectionOf(repo.save(payment))).toBeInstanceOf(Error)

    const payments = await conn.sql`select 1 from payments.payments where id = ${payment.id}`
    const events = await conn.sql`select 1 from payments.outbox where aggregate_id = ${payment.id}`
    expect(payments.length).toBe(0) // o pagamento NÃO sobrou sem evento
    expect(events.length).toBe(0)
  })

  test('falha após o UPDATE (markPaid) → status NÃO muda e nenhum evento vaza', async () => {
    const payment = newPixPayment()
    await repo.save(payment) // seed limpo (PENDING, version 0)

    const loaded = await repo.findById(payment.id)
    expect(loaded).not.toBeNull()
    loaded?.markPaid()
    if (loaded) addPoisonEvent(loaded)

    expect(await rejectionOf(repo.save(loaded as PaymentAggregate))).toBeInstanceOf(Error)

    // A invariante central: o UPDATE p/ PAID foi REVERTIDO junto com o outbox —
    // não existe "pagamento pago sem evento" nem "evento sem pagamento pago".
    const [row] = await conn.sql`
      select status, version from payments.payments where id = ${payment.id}`
    expect(row?.status).toBe('PENDING')
    expect(row?.version).toBe(0)
    const paid = await conn.sql`
      select 1 from payments.outbox
      where aggregate_id = ${payment.id} and event_name = 'payment.paid'`
    expect(paid.length).toBe(0)
  })

  test('corrida de version no banco real: perdedor não grava evento duplicado', async () => {
    const payment = newPixPayment()
    await repo.save(payment)

    const a = await repo.findById(payment.id)
    const b = await repo.findById(payment.id)
    a?.markPaid()
    await repo.save(a as PaymentAggregate) // vence (version 0 → 1)

    b?.markPaid()
    expect(await rejectionOf(repo.save(b as PaymentAggregate))).toBeInstanceOf(
      ConcurrencyConflictError,
    )

    const paid = await conn.sql`
      select 1 from payments.outbox
      where aggregate_id = ${payment.id} and event_name = 'payment.paid'`
    expect(paid.length).toBe(1) // exatamente UM payment.paid
    const [row] = await conn.sql`
      select status, version from payments.payments where id = ${payment.id}`
    expect(row?.status).toBe('PAID')
    expect(row?.version).toBe(1)
  })

  test('ciclo quitado conserva recusa; conferência do período e evento fazem rollback juntos', async () => {
    const parent = SubscriptionAggregate.create({
      consumerId: 'sys-test',
      amount: Money.fromCents(9700),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'qa-local-plan',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    parent.registerProviderSubscription('qa-provider')
    await new DrizzleSubscriptionRepository(conn.db).save(parent)
    const payment = PaymentAggregate.create({
      consumerId: 'sys-test',
      amount: Money.fromCents(9700),
      method: PaymentMethod.recurringCard({ brand: 'visa', last4: '4242' }),
      subscriptionId: parent.id,
      idempotencyKey: IdempotencyKey.create(`cycle-${crypto.randomUUID()}`),
    })
    payment.registerProviderCharge({ providerPaymentId: 'qa-period-charge' })
    payment.markFailed('Recusa original de teste')
    await repo.save(payment)
    const failed = await repo.findById(payment.id)
    if (!failed?.subscriptionId) throw new Error('Ciclo QA ausente')
    const failedAt = failed.toSnapshot().updatedAt
    failed.confirmSubscriptionChargePaid({
      subscriptionId: failed.subscriptionId,
      provider: 'EFI',
      providerPaymentId: 'qa-period-charge',
      amount: Money.fromCents(9700),
      paidAt: new Date('2026-10-24T12:00:00Z'),
    })
    await repo.save(failed)
    const paid = await repo.findById(payment.id)
    if (!paid) throw new Error('Pagamento QA ausente')
    expect(paid.toSnapshot()).toMatchObject({
      priorFailureReason: 'Recusa original de teste',
      priorFailedAt: failedAt,
      failureReason: null,
      cycleAccess: { version: 1, kind: 'REVIEW_REQUIRED', reason: 'PERIOD_UNAVAILABLE' },
    })
    const authority = {
      actorId: 'qa-admin',
      requestId: crypto.randomUUID(),
      providerSubscriptionId: 'qa-provider',
      sourceObservedAt: new Date('2026-10-24T13:00:00Z'),
    }
    const period = { startsAt: '2026-09-16T12:00:00.000Z', endsAt: '2026-10-16T12:00:00.000Z' }
    paid.confirmSubscriptionPeriod(period, new Date('2026-10-24T13:00:00Z'), authority)
    addPoisonEvent(paid)
    expect(await rejectionOf(repo.save(paid))).toBeInstanceOf(Error)
    expect(paid.events).toHaveLength(2)
    expect(paid.events[0]?.eventName).toBe('payment.subscription_period_confirmed')
    expect(paid.events[1]?.eventName as unknown).toBeNull()
    expect((await repo.findById(payment.id))?.cycleAccess?.kind).toBe('REVIEW_REQUIRED')
    expect((await repo.findById(payment.id))?.toSnapshot().periodConfirmation).toBeNull()
    const uncommitted = await conn.sql`
      select 1 from payments.outbox where aggregate_id = ${payment.id}
      and event_name = 'payment.subscription_period_confirmed'`
    expect(uncommitted).toHaveLength(0)
    const retry = await repo.findById(payment.id)
    if (!retry) throw new Error('Pagamento QA ausente')
    retry.confirmSubscriptionPeriod(period, new Date('2026-10-24T13:00:00Z'), authority)
    await repo.save(retry)
    expect(retry.events).toHaveLength(0)
    expect((await repo.findById(payment.id))?.cycleAccess).toEqual({
      version: 1,
      kind: 'VERIFIED_PERIOD',
      period,
    })
    expect((await repo.findById(payment.id))?.toSnapshot().periodConfirmation?.actorId).toBe(
      'qa-admin',
    )
    const events = await conn.sql`
      select event_name from payments.outbox where aggregate_id = ${payment.id}
      and event_name in ('payment.paid', 'payment.failed', 'payment.subscription_period_confirmed')`
    expect(events.map((event) => event.event_name).sort()).toEqual([
      'payment.failed',
      'payment.paid',
      'payment.subscription_period_confirmed',
    ])
  })

  test('payments_txid_uq: 2º pagamento com o MESMO txid falha (23505); txid NULL não colide', async () => {
    const txid = `txid${crypto.randomUUID().replaceAll('-', '')}`.slice(0, 32)
    const p1 = newPixPayment()
    p1.registerProviderCharge({ providerPaymentId: txid, txid })
    await repo.save(p1)

    const p2 = newPixPayment()
    p2.registerProviderCharge({ providerPaymentId: 'outro', txid })
    // O drizzle embrulha o erro do driver em DrizzleQueryError → o código PG
    // (23505 unique_violation) fica em `cause`.
    const error = await rejectionOf(repo.save(p2))
    expect(error).toMatchObject({ cause: { code: '23505' } })

    // Controle do índice PARCIAL (WHERE txid IS NOT NULL): vários NULL convivem.
    await repo.save(newPixPayment())
    await repo.save(newPixPayment())
  })

  test('idempotência: reciclagem CONCORRENTE de reserva expirada → exatamente UMA adquire', async () => {
    const store = new DrizzleIdempotencyStore(conn.db)
    const input = {
      consumerId: 'sys-test',
      key: 'idem-recycle-1',
      requestHash: 'hash-a',
      inFlightTtlSeconds: 60,
    }
    const first = await store.reserve(input)
    expect(first.kind).toBe('acquired')

    // A request "morreu": expira a reserva na marra.
    await conn.sql`
      update payments.idempotency_keys set expires_at = now() - interval '1 minute'
      where consumer_id = ${input.consumerId} and key = ${input.key}`

    // Duas réplicas reciclam ao mesmo tempo: o DELETE condicional + INSERT ON
    // CONFLICT garantem UM único vencedor (sem duas reservas vivas).
    const results = await Promise.all([store.reserve(input), store.reserve(input)])
    const acquired = results.filter((r) => r.kind === 'acquired')
    expect(acquired.length).toBe(1)

    const rows = await conn.sql`
      select state from payments.idempotency_keys
      where consumer_id = ${input.consumerId} and key = ${input.key}`
    expect(rows.length).toBe(1)
    expect(rows[0]?.state).toBe('IN_FLIGHT')
  })

  test('fim de mês da Efí não é contado como atraso antes do último dia', async () => {
    await conn.sql`
      insert into payments.subscriptions (
        id, consumer_id, status, provider, provider_subscription_id,
        provider_plan_id, interval_months, amount_in_cents, currency, card,
        idempotency_key, cycles_completed, metadata, last_charge_at,
        created_at, updated_at
      ) values (
        gen_random_uuid(), 'sys-test', 'ACTIVE', 'EFI', 'sub-eom',
        'plan-1', 1, 9700, 'BRL', '{"brand":"visa","last4":"4242"}'::jsonb,
        'idem-eom', 2, '{}'::jsonb, '2026-02-28T15:00:00Z',
        '2026-01-31T15:00:00Z', '2026-02-28T15:00:00Z'
      )
    `
    // Move o `now()` real para o ponto médio entre o cálculo antigo (28/03)
    // e o calendário correto da Efí (31/03), sem relógio fake no código de produção.
    const [clock] = await conn.sql<{ grace_days: number }[]>`
      select (
        extract(epoch from (now() - timestamptz '2026-03-30T03:00:00Z')) / 86400
      )::float8 as grace_days
    `
    if (!clock) throw new Error('relógio do Postgres esperado')

    const metrics = await new DrizzleMetricsRepository(conn.db, clock.grace_days).getMetrics()

    expect(metrics.subscriptionsOverdue).toBe(0)
  })

  test('claim de assinatura rotaciona quando o total excede o lote', async () => {
    for (let i = 1; i <= 4; i += 1) {
      await conn.sql`
        insert into payments.subscriptions (
          id, consumer_id, status, provider, provider_subscription_id,
          provider_plan_id, interval_months, amount_in_cents, currency, card,
          idempotency_key, cycles_completed, metadata, last_charge_at,
          created_at, updated_at
        ) values (
          gen_random_uuid(), 'sys-test', 'ACTIVE', 'EFI', ${`sub-rotation-${i}`},
          'plan-1', 1, 9700, 'BRL', '{"brand":"visa","last4":"4242"}'::jsonb,
          ${`idem-rotation-${i}`}, 1, '{}'::jsonb, '2026-01-01T12:00:00Z',
          '2026-01-01T12:00:00Z', '2026-01-01T12:00:00Z'
        )
      `
    }
    const subscriptions = new DrizzleSubscriptionRepository(conn.db)

    const first = await subscriptions.claimActiveForReconcile(2)
    const second = await subscriptions.claimActiveForReconcile(2)
    const visited = new Set([...first, ...second].map((subscription) => subscription.id))

    expect(first).toHaveLength(2)
    expect(second).toHaveLength(2)
    expect(visited.size).toBe(4)
    const [marked] = await conn.sql<{ count: number }[]>`
      select count(*)::int as count
        from payments.subscriptions
       where last_reconciled_at is not null
    `
    expect(marked?.count).toBe(4)
  })
})
