import { describe, expect, test } from 'bun:test'
import { FAMILY_ORDER_BILLING_SOURCE } from '@sistemazero/core/commerce/family-order'
import {
  FAMILY_CASH_ALLOCATION_KEY,
  familyCashAllocationCanonical,
} from '@sistemazero/core/commerce/family-refund-attribution'
import { familyBonusBasisMetadata } from '@sistemazero/core/referrals'
import { type AnyElysia, Elysia } from 'elysia'
import { CancelSubscriptionService } from '../../src/application/cancel-subscription/cancel-subscription.service'
import { FamilyBillingService } from '../../src/application/family-billing/family-billing.service'
import {
  FAMILY_NOTICE_MAX_ATTEMPTS,
  FAMILY_SUBSCRIPTION_CANCELED_TEMPLATE_KEY,
  FAMILY_SUBSCRIPTION_PAUSED_TEMPLATE_KEY,
  FamilySubscriptionNoticeService,
  FamilySubscriptionNoticeSweeper,
} from '../../src/application/family-billing/family-subscription-notice.service'
import { ListMyPaymentsService } from '../../src/application/list-my-payments/list-my-payments.service'
import { ListMySubscriptionsService } from '../../src/application/list-my-subscriptions/list-my-subscriptions.service'
import { PauseSubscriptionService } from '../../src/application/subscription-pause/pause-subscription.service'
import {
  type FamilyAdultContact,
  type FamilyBillingScope,
  type FamilySubscriptionAction,
  type FamilySubscriptionActionRepository,
  type FamilySubscriptionNotice,
  type FamilySubscriptionNoticeLease,
  type FamilySubscriptionNoticeRepository,
  type FamilySubscriptionReadRepository,
  familyIdOfSubscription,
} from '../../src/domain/family-billing/family-billing'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { paymentKindOf } from '../../src/domain/payment/payment-kind'
import type { PaymentMyReadRepository } from '../../src/domain/ports/payment-my-read.port'
import type { SubscriptionMyReadRepository } from '../../src/domain/ports/subscription-my-read.port'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { emptySubscriptionBilling } from '../../src/domain/subscription/subscription-billing'
import type { PauseReminder } from '../../src/domain/subscription-pause/pause-reminder'
import type { PauseReminderRepository } from '../../src/domain/subscription-pause/pause-reminder.port'
import type { RecoveryMessageRequest } from '../../src/domain/subscription-recovery/recovery-messaging.port'
import { Customer } from '../../src/domain/value-objects/customer'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import type { Logger } from '../../src/infrastructure/logging/logger'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { myRoutes } from '../../src/interfaces/http/routes/my.routes'
import {
  FakePixGateway,
  InMemoryPaymentRepository,
  InMemorySubscriptionRepository,
  silentLogger,
} from '../fakes/in-memory'
import { InMemorySubscriptionBillingRepository } from '../fakes/subscription-billing-repository'
import { InMemorySubscriptionOperationRepository } from '../fakes/subscription-operation-repository'

// Mesa da família, lote 6: qualquer adulto CONFIRMADO e ATUAL vê a assinatura do pacote e o
// histórico e pausa ou cancela a renovação; a família vem do Auth (nunca do corpo nem da query);
// outra família ou assinatura comum é 404; os dois adultos recebem o aviso, sem duplicar.
// Revisão de segurança: o histórico mostra as compras do outro adulto só quando são da família e
// numa visão mínima; o login recente vale pela sessão que o Auth leu; o aviso é durável.

const TOKEN = 'token-interno-de-teste'
const NOW = new Date('2026-12-16T15:00:00.000Z')
const NOW_SECONDS = Math.floor(NOW.getTime() / 1000)
const PAID_END = '2027-01-05T03:00:00.000Z'
const FAMILY = '40000000-0000-4000-8000-000000000001'
const OTHER_FAMILY = '40000000-0000-4000-8000-000000000002'
const ANA = '41000000-0000-4000-8000-00000000000a'
const BRUNO = '41000000-0000-4000-8000-00000000000b'
const CARLA = '41000000-0000-4000-8000-00000000000c'
const DIEGO = '41000000-0000-4000-8000-00000000000d'
const EMAILS: Record<string, string> = {
  [ANA]: 'ana@example.com',
  [BRUNO]: 'bruno@example.com',
  [CARLA]: 'carla@example.com',
  [DIEGO]: 'diego@example.com',
}
/** A sessão regular de cada adulto (o Auth confere que é da conta e lê a hora no banco). */
const sidOf = (accountId: string) => `45000000-0000-4000-8000-0000000000${accountId.slice(-2)}`

function scopeOf(familyId: string, adults: string[], manager: string): FamilyBillingScope {
  const names: Record<string, string> = { [ANA]: 'Ana', [BRUNO]: 'Bruno', [CARLA]: 'Carla' }
  return {
    familyId,
    familyVersion: 3,
    principalAccountId: adults[0] ?? manager,
    adultAccountIds: adults,
    adultFirstNames: Object.fromEntries(adults.map((id) => [id, names[id] ?? null])),
    callerCanManageBilling: false,
  }
}

let sequence = 0
function familySubscription(
  options: { familyId?: string; email?: string; interval?: number } = {},
) {
  sequence += 1
  const familyId = options.familyId ?? FAMILY
  const sub = SubscriptionAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(29_700),
    card: { brand: 'visa', last4: '4242' },
    providerPlanId: 'plan-family',
    intervalMonths: options.interval ?? 1,
    idempotencyKey: IdempotencyKey.create(`idem-family-billing-${sequence}`),
    customer: Customer.create({
      name: 'Ana Souza',
      email: options.email ?? EMAILS[ANA] ?? '',
      document: '52998224725',
    }),
    metadata: {
      billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE,
      familyOrderId: `42000000-0000-4000-8000-${String(sequence).padStart(12, '0')}`,
      familyId,
      ...familyBonusBasisMetadata({
        offerId: '43000000-0000-4000-8000-000000000001',
        listPriceCents: 29_700,
        eligiblePaidCents: 29_700,
        cycleMonths: 1,
      }),
    },
  })
  sub.registerProviderSubscription(`efi-family-${sequence}`)
  sub.activate()
  return sub
}

function commonSubscription(email: string) {
  sequence += 1
  const sub = SubscriptionAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(4_700),
    card: { brand: 'visa', last4: '0087' },
    providerPlanId: 'plan-1',
    intervalMonths: 1,
    idempotencyKey: IdempotencyKey.create(`idem-common-${sequence}`),
    customer: Customer.create({ name: 'Ana Souza', email, document: '52998224725' }),
  })
  sub.registerProviderSubscription(`efi-common-${sequence}`)
  sub.activate()
  return sub
}

function setup(options: { authorityDown?: boolean; enqueueFails?: boolean } = {}) {
  let now = NOW
  const clock = () => now
  const subscriptions = new InMemorySubscriptionRepository()
  const payments = new InMemoryPaymentRepository()
  const gateway = new FakePixGateway()
  const operations = new InMemorySubscriptionOperationRepository()
  const billing = new InMemorySubscriptionBillingRepository()
  const emailOf = (item: { toSnapshot(): { customer?: { email: string } | null } }) =>
    item.toSnapshot().customer?.email?.toLowerCase() ?? null

  const myRead: SubscriptionMyReadRepository = {
    async listByEmail(email) {
      return [...subscriptions.byId.values()].filter((s) => emailOf(s) === email.toLowerCase())
    },
    async findByEmailAndId(email, id) {
      const s = subscriptions.byId.get(id)
      return s && emailOf(s) === email.toLowerCase() ? s : null
    },
  }
  // A mesma régua do repositório real: só o pedido familiar DESTA família.
  const familyRead: FamilySubscriptionReadRepository = {
    async listByFamily(familyId) {
      return [...subscriptions.byId.values()].filter((s) => familyIdOfSubscription(s) === familyId)
    },
    async findByFamilyAndId(familyId, id) {
      const s = subscriptions.byId.get(id)
      return s && familyIdOfSubscription(s) === familyId ? s : null
    },
  }
  const paymentsRead: PaymentMyReadRepository = {
    async listByEmail({ email, limit, offset, kind }) {
      const all = [...payments.byId.values()]
        .filter((p) => emailOf(p) === email.toLowerCase())
        .filter((p) => !kind || paymentKindOf(p) === kind)
      return { items: all.slice(offset, offset + limit), total: all.length }
    },
    // A mesma régua do SQL: as de quem vê, e as do outro adulto só quando são da família.
    async listForFamily({ ownEmail, otherEmails, familyId, limit, offset, kind }) {
      const others = new Set(otherEmails.map((email) => email.toLowerCase()))
      const familySubs = [...subscriptions.byId.values()].filter(
        (s) => familyIdOfSubscription(s) === familyId,
      )
      const ofFamily = (p: PaymentAggregate) =>
        String(p.metadata.familyId ?? '').toLowerCase() === familyId ||
        familySubs.some(
          (s) =>
            s.id === p.subscriptionId ||
            (typeof p.metadata.familyOrderId === 'string' &&
              s.metadata.familyOrderId === p.metadata.familyOrderId),
        )
      const all = [...payments.byId.values()]
        .filter((p) => {
          const email = emailOf(p) ?? ''
          return email === ownEmail || (others.has(email) && ofFamily(p))
        })
        .filter((p) => !kind || paymentKindOf(p) === kind)
      return { items: all.slice(offset, offset + limit), total: all.length }
    },
    async findByEmailAndId() {
      return null
    },
  }

  // A trava: a primeira ação gravada vence (a corrida do banco é provada em tests/db).
  const claimRows = new Map<string, FamilySubscriptionAction>()
  const claims: FamilySubscriptionActionRepository = {
    async find(id) {
      return claimRows.get(id) ?? null
    },
    async claim(action) {
      const current = claimRows.get(action.subscriptionId)
      if (current) return { claimed: false, current }
      claimRows.set(action.subscriptionId, action)
      return { claimed: true, current: action }
    },
    async release(action) {
      if (claimRows.get(action.subscriptionId)?.actorAccountId === action.actorAccountId)
        claimRows.delete(action.subscriptionId)
    },
  }

  const reminders: PauseReminder[] = []
  const reminderRepository: Pick<PauseReminderRepository, 'request'> = {
    async request(input) {
      const row: PauseReminder = {
        subscriptionId: input.subscriptionId,
        consumerId: input.consumerId,
        actorId: input.actorId,
        days: input.days,
        pausedFrom: input.pausedFrom,
        remindAt: input.remindAt,
        state: 'PENDING',
        attempts: 0,
        nextAttemptAt: input.remindAt,
        messageId: null,
        skipReason: null,
        createdAt: input.now,
        resolvedAt: null,
      }
      reminders.push(row)
      return row
    },
  }

  const scopes = new Map<string, FamilyBillingScope | null>([
    [ANA, { ...scopeOf(FAMILY, [ANA, BRUNO], ANA), callerCanManageBilling: true }],
    [BRUNO, scopeOf(FAMILY, [ANA, BRUNO], ANA)],
    [CARLA, scopeOf(OTHER_FAMILY, [CARLA], CARLA)],
    // Ex-membro: o Auth não tem mais família para a conta.
    [DIEGO, null],
  ])
  // As sessões regulares vivas no Auth: a hora da última autenticação REAL, por sessão.
  const sessions = new Map<string, { accountId: string; authenticatedAt: number }>(
    [ANA, BRUNO, CARLA, DIEGO].map((id) => [
      sidOf(id),
      { accountId: id, authenticatedAt: NOW_SECONDS - 60 },
    ]),
  )
  const authorityCalls: string[] = []
  const authority = {
    async readScope(accountId: string, read?: { regularSessionId?: string }) {
      authorityCalls.push(accountId)
      if (options.authorityDown)
        throw new (
          await import('../../src/domain/family-billing/family-billing')
        ).FamilyBillingUnavailableError()
      const scope = scopes.get(accountId) ?? null
      if (!scope || !read?.regularSessionId) return scope
      const session = sessions.get(read.regularSessionId)
      return {
        ...scope,
        session:
          session?.accountId === accountId ? { authenticatedAt: session.authenticatedAt } : null,
      }
    },
  }
  const contacts = {
    async read(ids: readonly string[]): Promise<FamilyAdultContact[]> {
      const names: Record<string, string> = { [ANA]: 'Ana Souza', [BRUNO]: 'Bruno Lima' }
      return ids.map((id) => ({
        accountId: id,
        email: EMAILS[id] ?? '',
        firstName: names[id] ?? null,
      }))
    },
  }

  // O Messaging deduplica pela chave de idempotência (como o serviço real).
  const sent: RecoveryMessageRequest[] = []
  const delivered = new Map<string, RecoveryMessageRequest>()
  const messagingState = { down: false }
  const messaging = {
    async send(request: RecoveryMessageRequest) {
      if (messagingState.down) throw new Error('messaging fora do ar')
      sent.push(request)
      if (!delivered.has(request.idempotencyKey)) delivered.set(request.idempotencyKey, request)
      return {
        id: request.idempotencyKey,
        status: 'QUEUED' as const,
        acceptedAt: NOW,
        deliveredAt: null,
      }
    },
  }

  const cancel = new CancelSubscriptionService(
    subscriptions,
    gateway,
    silentLogger,
    operations,
    myRead,
    clock,
    120_000,
    undefined,
    familyRead,
  )
  const pause = new PauseSubscriptionService(
    myRead,
    cancel,
    reminderRepository,
    billing,
    silentLogger,
    clock,
    familyRead,
  )
  const list = new ListMySubscriptionsService(
    myRead,
    operations,
    billing,
    clock,
    undefined,
    familyRead,
  )
  // Os avisos duráveis: a mesma régua do repositório real (um por adulto, posse com token).
  const noticeRows = new Map<string, FamilySubscriptionNotice & { messageId: string | null }>()
  const notifiedActions = new Set<string>()
  const actionKey = (action: FamilySubscriptionAction) =>
    `${action.subscriptionId}:${action.action}:${action.actorAccountId}:${action.requestedAt.toISOString()}`
  const leases = new Map<string, string>()
  let enqueueFailures = options.enqueueFails ? 1 : 0
  const noticeRepository: FamilySubscriptionNoticeRepository = {
    async enqueue({ action, recipients, reminderDays }) {
      if (enqueueFailures > 0) {
        enqueueFailures -= 1
        throw new Error('banco fora do ar')
      }
      const current = claimRows.get(action.subscriptionId)
      if (!current || actionKey(current) !== actionKey(action)) return 0
      let created = 0
      for (const accountId of recipients) {
        const key = `${action.subscriptionId}:${accountId}`
        if (noticeRows.has(key)) continue
        noticeRows.set(key, {
          subscriptionId: action.subscriptionId,
          accountId,
          familyId: action.familyId,
          action: action.action,
          actorAccountId: action.actorAccountId,
          reminderDays,
          state: 'PENDING',
          attempts: 0,
          nextAttemptAt: now,
          messageId: null,
        })
        created += 1
      }
      notifiedActions.add(actionKey(action))
      return created
    },
    async listUnnotified({ olderThan, limit }) {
      return [...claimRows.values()]
        .filter((action) => !notifiedActions.has(actionKey(action)))
        .filter((action) => action.requestedAt <= olderThan)
        .filter((action) => subscriptions.byId.get(action.subscriptionId)?.cancelRequestedAt)
        .slice(0, limit)
        .map((action) => ({ ...action, reminderDays: action.reminderDays ?? null }))
    },
    async claimDue({ now: at, limit, leaseMs }) {
      const due = [...noticeRows.entries()]
        .filter(([, row]) => row.state === 'PENDING' && row.nextAttemptAt <= at)
        .slice(0, limit)
      return due.map(([key, row]): FamilySubscriptionNoticeLease => {
        const token = crypto.randomUUID()
        leases.set(key, token)
        const { messageId: _id, ...notice } = row
        return { notice: { ...notice }, token, leaseUntil: new Date(at.getTime() + leaseMs) }
      })
    },
    async markSent(lease, messageId) {
      finish(lease, { state: 'SENT', messageId })
    },
    async markSkipped(lease) {
      finish(lease, { state: 'SKIPPED' })
    },
    async postpone(lease, nextAttemptAt) {
      finish(lease, { attempts: lease.notice.attempts + 1, nextAttemptAt })
    },
    async markFailed(lease) {
      finish(lease, { state: 'FAILED', attempts: lease.notice.attempts + 1 })
    },
  }
  function finish(
    lease: FamilySubscriptionNoticeLease,
    patch: Partial<FamilySubscriptionNotice & { messageId: string | null }>,
  ) {
    const key = `${lease.notice.subscriptionId}:${lease.notice.accountId}`
    const row = noticeRows.get(key)
    if (!row || leases.get(key) !== lease.token) throw new Error('posse perdida')
    leases.delete(key)
    noticeRows.set(key, { ...row, ...patch })
  }
  const logs: Array<{ level: string; event: string }> = []
  const logger: Logger = {
    debug() {},
    info() {},
    warn(event: string) {
      logs.push({ level: 'warn', event })
    },
    error(event: string) {
      logs.push({ level: 'error', event })
    },
  }
  const noticeService = new FamilySubscriptionNoticeService({
    authority,
    contacts: {
      async read(ids) {
        return (await contacts.read(ids)).filter((contact) => contact.email !== '')
      },
    },
    messaging,
    billing,
    notices: noticeRepository,
    familyLink: 'https://familia.example.invalid/conta/assinatura',
    logger,
    clock,
  })
  const sweeper = new FamilySubscriptionNoticeSweeper({
    authority,
    notices: noticeRepository,
    logger,
    clock,
  })
  /** O trabalhador: entrega o que está na hora (como `FamilySubscriptionNoticeWorker.tick`). */
  async function deliver() {
    const outcomes: string[] = []
    for (const lease of await noticeRepository.claimDue({ now, limit: 20, leaseMs: 60_000 }))
      outcomes.push(await noticeService.process(lease))
    return outcomes
  }
  let wakes = 0
  const familyBilling = new FamilyBillingService({
    authority,
    contacts,
    familyRead,
    myRead,
    subscriptions,
    claims,
    cancel,
    pause,
    list,
    payments: new ListMyPaymentsService(paymentsRead),
    notices: noticeRepository,
    wakeNotices: () => {
      wakes += 1
    },
    logger: silentLogger,
    clock,
  })
  const app = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: silentLogger })
      set.status = result.status
      return result.body
    })
    .use(
      myRoutes({
        listMyPayments: new ListMyPaymentsService(paymentsRead),
        getMyPayment: {} as never,
        listMySubscriptions: list,
        cancelSubscription: cancel,
        pauseSubscription: pause,
        updateSubscriptionCard: {} as never,
        retrySubscriptionCharge: {} as never,
        cardConfig: { environment: 'sandbox' },
        internalToken: TOKEN,
        familyBilling,
        clock,
      }) as AnyElysia,
    )

  async function seed(sub: SubscriptionAggregate) {
    await subscriptions.save(sub)
    billing.views.set(sub.id, {
      ...emptySubscriptionBilling(),
      paidPeriod: { startsAt: '2026-12-05T03:00:00.000Z', endsAt: PAID_END },
    })
    return sub.id
  }
  async function seedPayment(
    email: string,
    metadata: Record<string, unknown>,
    subscriptionId?: string,
  ) {
    const payment = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(9_700),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(`family-history-${crypto.randomUUID()}`),
      customer: Customer.create({ name: 'Nome Completo', email, document: '52998224725' }),
      metadata,
      ...(subscriptionId ? { subscriptionId } : {}),
    })
    // Com o Pix já criado: a visão completa traria o copia e cola.
    payment.registerProviderCharge({
      providerPaymentId: `txid${payment.id.replaceAll('-', '')}`,
      txid: `txid${payment.id.replaceAll('-', '')}`,
      pixQrCode: { copiaECola: `pix-copia-e-cola-${payment.id}` },
    })
    await payments.save(payment)
    return payment.id
  }
  return {
    app,
    seed,
    seedPayment,
    subscriptions,
    gateway,
    reminders,
    sent,
    delivered,
    claimRows,
    authorityCalls,
    scopes,
    sessions,
    noticeRows,
    messagingState,
    logs,
    deliver,
    sweeper,
    wakes: () => wakes,
    setNow(value: Date) {
      now = value
    },
  }
}

type Extra = Record<string, string>
function adult(accountId: string, authTime: number | null = NOW_SECONDS - 60, extra: Extra = {}) {
  return {
    'x-internal-token': TOKEN,
    'x-auth-user-email': EMAILS[accountId] ?? '',
    'x-auth-user-id': accountId,
    'x-auth-regular-session-id': sidOf(accountId),
    ...(authTime === null ? {} : { 'x-auth-session-auth-time': String(authTime) }),
    'content-type': 'application/json',
    ...extra,
  }
}
type App = ReturnType<typeof setup>['app']
const list = (app: App, headers: Extra) =>
  app.handle(new Request('http://payments.test/payments/my/family-subscriptions', { headers }))
const pauseCall = (app: App, id: string, headers: Extra, reminderDays = 30) =>
  app.handle(
    new Request(`http://payments.test/payments/my/family-subscriptions/${id}/pause`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ reminderDays }),
    }),
  )
const cancelCall = (app: App, id: string, headers: Extra, body?: unknown) =>
  app.handle(
    new Request(`http://payments.test/payments/my/family-subscriptions/${id}`, {
      method: 'DELETE',
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  )
const codeOf = async (response: Response) =>
  ((await response.json()) as { error: { code: string } }).error.code

describe('cobrança da família: ver e pausar', () => {
  test('o segundo adulto, que não paga, lista e pausa a assinatura do pacote', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    const listed = await list(f.app, adult(BRUNO))
    expect(listed.status).toBe(200)
    const view = (await listed.json()) as {
      items: Array<Record<string, unknown>>
      adults: Array<{ firstName: string | null; isYou: boolean }>
      principalFirstName: string | null
      callerCanManageBilling: boolean
    }
    expect(view.items).toHaveLength(1)
    expect(view.items[0]).toMatchObject({
      id,
      payerFirstName: 'Ana',
      isMine: false,
      canManageCard: false,
    })
    // Nunca o e-mail, o nome completo, o CPF nem a metadata de quem paga.
    const text = JSON.stringify(view)
    for (const secret of ['ana@example.com', 'Souza', '52998224725', 'familyOrderId'])
      expect(text.includes(secret)).toBe(false)
    expect(view.adults).toEqual([
      { firstName: 'Ana', isYou: false },
      { firstName: 'Bruno', isYou: true },
    ])
    expect(view.principalFirstName).toBe('Ana')
    expect(view.callerCanManageBilling).toBe(false)

    // Quem paga e tem manage_billing vê o cartão como dele.
    const own = (await (await list(f.app, adult(ANA))).json()) as {
      items: Array<Record<string, unknown>>
    }
    expect(own.items[0]).toMatchObject({ isMine: true, canManageCard: true })

    const paused = await pauseCall(f.app, id, adult(BRUNO), 60)
    expect(paused.status).toBe(200)
    expect(((await paused.json()) as { reminder: { days: number } }).reminder.days).toBe(60)
    const stored = await f.subscriptions.findById(id)
    expect(stored?.cancellationRecord).toMatchObject({ origin: 'CUSTOMER', actorId: BRUNO })
    expect(f.reminders.map((row) => row.actorId)).toEqual([BRUNO])
    expect(f.gateway.canceledSubscriptionIds).toHaveLength(1)
  })

  test('a família vem do Auth: corpo e query com outra família não mudam nada', async () => {
    const f = setup()
    const id = await f.seed(
      familySubscription({ familyId: OTHER_FAMILY, email: 'carla@example.com' }),
    )
    const withQuery = await f.app.handle(
      new Request(
        `http://payments.test/payments/my/family-subscriptions?familyId=${OTHER_FAMILY}`,
        {
          headers: adult(BRUNO),
        },
      ),
    )
    expect(withQuery.status).toBe(200)
    expect(((await withQuery.json()) as { items: unknown[] }).items).toHaveLength(0)
    const withBody = await f.app.handle(
      new Request(`http://payments.test/payments/my/family-subscriptions/${id}/pause`, {
        method: 'POST',
        headers: adult(BRUNO),
        body: JSON.stringify({ reminderDays: 30, familyId: OTHER_FAMILY }),
      }),
    )
    expect(withBody.status).toBe(400)
    expect((await f.subscriptions.findById(id))?.cancelRequestedAt).toBeNull()
  })

  test('assinatura de outra família e assinatura comum respondem 404, sem efeito', async () => {
    const f = setup()
    const foreign = await f.seed(
      familySubscription({ familyId: OTHER_FAMILY, email: 'carla@example.com' }),
    )
    // Comum, do próprio e-mail de quem pede: não é do pacote da família.
    const common = await f.seed(commonSubscription('ana@example.com'))
    for (const id of [foreign, common]) {
      const paused = await pauseCall(f.app, id, adult(ANA))
      expect(paused.status).toBe(404)
      const canceled = await cancelCall(f.app, id, adult(ANA))
      expect(canceled.status).toBe(404)
    }
    // O adulto da outra família não alcança a nossa.
    const ours = await f.seed(familySubscription())
    expect((await pauseCall(f.app, ours, adult(CARLA))).status).toBe(404)
    expect((await cancelCall(f.app, ours, adult(CARLA))).status).toBe(404)
    for (const id of [foreign, common, ours])
      expect((await f.subscriptions.findById(id))?.cancelRequestedAt).toBeNull()
    expect(f.gateway.canceledSubscriptionIds).toHaveLength(0)
    expect(f.claimRows.size).toBe(0)
  })

  test('ex-membro e conta sem família recebem 403 FAMILY_BILLING_SCOPE_REQUIRED', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    for (const response of [
      await list(f.app, adult(DIEGO)),
      await pauseCall(f.app, id, adult(DIEGO)),
      await cancelCall(f.app, id, adult(DIEGO)),
    ]) {
      expect(response.status).toBe(403)
      expect(await codeOf(response)).toBe('FAMILY_BILLING_SCOPE_REQUIRED')
    }
    expect((await f.subscriptions.findById(id))?.cancelRequestedAt).toBeNull()
  })

  test('suporte, perfil da criança, contexto Kids e desktop são recusados antes do Auth', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    for (const extra of [
      { 'x-auth-impersonator-id': '46000000-0000-4000-8000-000000000001' },
      { 'x-auth-account-id': '46000000-0000-4000-8000-000000000002' },
      { 'x-auth-kids-context': 'student' },
      { 'x-auth-desktop-device-id': 'desktop-qa' },
    ] as Extra[]) {
      for (const response of [
        await list(f.app, adult(ANA, NOW_SECONDS - 60, extra)),
        await pauseCall(f.app, id, adult(ANA, NOW_SECONDS - 60, extra)),
        await cancelCall(f.app, id, adult(ANA, NOW_SECONDS - 60, extra)),
      ])
        expect(response.status).toBe(403)
    }
    const noToken = await list(f.app, { ...adult(ANA), 'x-internal-token': 'errado' })
    expect(noToken.status).toBe(401)
    const noAccount = await list(f.app, { ...adult(ANA), 'x-auth-user-id': 'qa-sem-uuid' })
    expect(noAccount.status).toBe(401)
    expect(f.authorityCalls).toHaveLength(0)
    expect((await f.subscriptions.findById(id))?.cancelRequestedAt).toBeNull()
  })

  test('Auth fora do ar é 503 FAMILY_BILLING_UNAVAILABLE, nunca "sem família"', async () => {
    const f = setup({ authorityDown: true })
    const id = await f.seed(familySubscription())
    const response = await pauseCall(f.app, id, adult(ANA))
    expect(response.status).toBe(503)
    expect(await codeOf(response)).toBe('FAMILY_BILLING_UNAVAILABLE')
    expect((await f.subscriptions.findById(id))?.cancelRequestedAt).toBeNull()
  })
})

describe('cobrança da família: login recente', () => {
  test('sem cabeçalho, hora 0 e 16 min recusam com PARENT_REAUTH_REQUIRED; 14 min passa', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    const stale = [
      adult(BRUNO, null),
      adult(BRUNO, 0),
      adult(BRUNO, NOW_SECONDS - 16 * 60),
      // Sem a sessão regular, a hora sozinha não vale.
      (() => {
        const { 'x-auth-regular-session-id': _drop, ...rest } = adult(BRUNO)
        return rest
      })(),
    ]
    for (const headers of stale) {
      for (const response of [
        await pauseCall(f.app, id, headers),
        await cancelCall(f.app, id, headers),
      ]) {
        expect(response.status).toBe(403)
        const body = (await response.json()) as {
          error: { code: string; message: string; maxAgeSeconds: number }
        }
        expect(body.error.code).toBe('PARENT_REAUTH_REQUIRED')
        expect(body.error.maxAgeSeconds).toBe(900)
        expect(body.error.message.startsWith('Confirme que é você')).toBe(true)
      }
    }
    // Ver não pede login recente.
    expect((await list(f.app, adult(BRUNO, null))).status).toBe(200)
    expect((await f.subscriptions.findById(id))?.cancelRequestedAt).toBeNull()
    expect(f.claimRows.size).toBe(0)
    expect((await pauseCall(f.app, id, adult(BRUNO, NOW_SECONDS - 14 * 60))).status).toBe(200)
  })

  test('a hora vale pela sessão que o Auth leu: velha, desconhecida, morta ou de outra conta recusa', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    const refuse = async (headers: Extra) => {
      for (const response of [
        await pauseCall(f.app, id, headers),
        await cancelCall(f.app, id, headers),
      ]) {
        expect(response.status).toBe(403)
        expect(await codeOf(response)).toBe('PARENT_REAUTH_REQUIRED')
      }
    }
    // O cabeçalho diz "há 1 minuto", mas a última autenticação real foi há 16 minutos.
    f.sessions.set(sidOf(BRUNO), { accountId: BRUNO, authenticatedAt: NOW_SECONDS - 16 * 60 })
    await refuse(adult(BRUNO))
    // Hora desconhecida no Auth.
    f.sessions.set(sidOf(BRUNO), { accountId: BRUNO, authenticatedAt: 0 })
    await refuse(adult(BRUNO))
    // Sessão revogada (o Auth não a encontra viva).
    f.sessions.delete(sidOf(BRUNO))
    await refuse(adult(BRUNO))
    // A sessão de outra conta (a da Ana) no pedido do Bruno.
    await refuse(adult(BRUNO, NOW_SECONDS - 60, { 'x-auth-regular-session-id': sidOf(ANA) }))
    expect((await f.subscriptions.findById(id))?.cancelRequestedAt).toBeNull()
    expect(f.claimRows.size).toBe(0)
    expect(f.gateway.canceledSubscriptionIds).toHaveLength(0)
    // Ver não lê sessão nenhuma.
    expect((await list(f.app, adult(BRUNO))).status).toBe(200)
    // Entrou de novo: passa.
    f.sessions.set(sidOf(BRUNO), { accountId: BRUNO, authenticatedAt: NOW_SECONDS - 30 })
    expect((await pauseCall(f.app, id, adult(BRUNO))).status).toBe(200)
  })

  test('as rotas my antigas de pausa e cancelamento pedem o mesmo login recente', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    const paused = await f.app.handle(
      new Request(`http://payments.test/payments/my/subscriptions/${id}/pause`, {
        method: 'POST',
        headers: adult(ANA, NOW_SECONDS - 16 * 60),
        body: JSON.stringify({ reminderDays: 30 }),
      }),
    )
    expect(paused.status).toBe(403)
    expect(await codeOf(paused)).toBe('PARENT_REAUTH_REQUIRED')
    const canceled = await f.app.handle(
      new Request(`http://payments.test/payments/my/subscriptions/${id}`, {
        method: 'DELETE',
        headers: adult(ANA, 0),
      }),
    )
    expect(canceled.status).toBe(403)
    expect(await codeOf(canceled)).toBe('PARENT_REAUTH_REQUIRED')
    expect((await f.subscriptions.findById(id))?.cancelRequestedAt).toBeNull()
  })
})

describe('cobrança da família: uma ação só e o aviso aos dois adultos', () => {
  test('pausa e cancelamento ao mesmo tempo aplicam uma ação só', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    const [paused, canceled] = await Promise.all([
      pauseCall(f.app, id, adult(BRUNO)),
      cancelCall(f.app, id, adult(ANA)),
    ])
    const statuses = [paused.status, canceled.status].sort()
    expect(statuses).toEqual([200, 409])
    const loser = paused.status === 409 ? paused : canceled
    expect(await codeOf(loser)).toBe('FAMILY_SUBSCRIPTION_ACTION_TAKEN')
    expect(f.gateway.canceledSubscriptionIds).toHaveLength(1)
    expect(await f.deliver()).toEqual(['sent', 'sent'])
    const winner = f.claimRows.get(id)
    expect(winner?.action).toBe(paused.status === 200 ? 'pause' : 'cancel')
    // Só o aviso da ação aceita, um por adulto.
    const keys = [...f.delivered.keys()].sort()
    const template =
      winner?.action === 'pause'
        ? FAMILY_SUBSCRIPTION_PAUSED_TEMPLATE_KEY
        : FAMILY_SUBSCRIPTION_CANCELED_TEMPLATE_KEY
    expect(keys).toEqual([`${template}:${id}:${ANA}`, `${template}:${id}:${BRUNO}`].sort())
    // Depois, a outra ação também é recusada; a mesma segue idempotente.
    const other =
      winner?.action === 'pause'
        ? cancelCall(f.app, id, adult(ANA))
        : pauseCall(f.app, id, adult(ANA))
    expect((await other).status).toBe(409)
  })

  test('dois prazos na mesma assinatura preservam a primeira escolha', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    const one = await pauseCall(f.app, id, adult(BRUNO), 60)
    const two = await pauseCall(f.app, id, adult(ANA), 30)
    expect(one.status).toBe(200)
    expect(two.status).toBe(200)
    expect(await two.json()).toMatchObject({ reminder: { days: 60 } })
    expect(f.claimRows.get(id)?.reminderDays).toBe(60)
    expect(await f.deliver()).toEqual(['sent', 'sent'])
    for (const req of f.sent) expect(req.variables.dias).toBe('60')
    expect(f.gateway.canceledSubscriptionIds).toHaveLength(1)
  })

  test('o aviso vai aos dois adultos, com quem pediu, e repetir não duplica', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    expect((await pauseCall(f.app, id, adult(BRUNO), 30)).status).toBe(200)
    // Gravado antes de sair: um aviso por adulto, entregue pelo trabalhador.
    expect([...f.noticeRows.values()].map((row) => row.state)).toEqual(['PENDING', 'PENDING'])
    expect(f.wakes()).toBe(1)
    expect(f.sent).toHaveLength(0)
    expect(await f.deliver()).toEqual(['sent', 'sent'])
    expect(f.sent).toHaveLength(2)
    const byAccount = new Map(
      f.sent.map((request) => [request.idempotencyKey.split(':').at(-1), request]),
    )
    expect(byAccount.get(BRUNO)).toMatchObject({
      channel: 'email',
      templateKey: FAMILY_SUBSCRIPTION_PAUSED_TEMPLATE_KEY,
      recipient: { name: 'Bruno', email: 'bruno@example.com' },
      variables: {
        nome: 'Bruno',
        quem: 'Você',
        data: '05/01/2027, 00:00 (horário de Brasília)',
        dias: '30',
        link: 'https://familia.example.invalid/conta/compras',
      },
    })
    expect(byAccount.get(ANA)).toMatchObject({
      recipient: { name: 'Ana', email: 'ana@example.com' },
      variables: {
        nome: 'Ana',
        quem: 'Bruno',
        data: '05/01/2027, 00:00 (horário de Brasília)',
        dias: '30',
        link: 'https://familia.example.invalid/conta/compras',
      },
    })
    // A outra aba do Bruno e a Ana pedindo a mesma pausa: nenhum aviso novo, nenhum e-mail novo.
    expect((await pauseCall(f.app, id, adult(BRUNO), 30)).status).toBe(200)
    expect((await pauseCall(f.app, id, adult(ANA), 30)).status).toBe(200)
    expect(await f.deliver()).toEqual([])
    expect(f.noticeRows.size).toBe(2)
    expect(f.delivered.size).toBe(2)
    expect(new Set(f.sent.map((request) => request.idempotencyKey)).size).toBe(2)
    // O aviso cita quem pediu PRIMEIRO (a trava), nunca quem repetiu.
    for (const request of f.sent.filter((item) => item.idempotencyKey.endsWith(ANA)))
      expect(request.variables.quem).toBe('Bruno')
    expect(f.gateway.canceledSubscriptionIds).toHaveLength(1)
  })

  test('pela rota my antiga de quem paga, a mesma trava e o mesmo aviso', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    const canceled = await f.app.handle(
      new Request(`http://payments.test/payments/my/subscriptions/${id}`, {
        method: 'DELETE',
        headers: adult(ANA),
      }),
    )
    expect(canceled.status).toBe(200)
    expect(f.claimRows.get(id)).toMatchObject({ action: 'cancel', actorAccountId: ANA })
    await f.deliver()
    expect([...f.delivered.keys()].sort()).toEqual(
      [
        `${FAMILY_SUBSCRIPTION_CANCELED_TEMPLATE_KEY}:${id}:${ANA}`,
        `${FAMILY_SUBSCRIPTION_CANCELED_TEMPLATE_KEY}:${id}:${BRUNO}`,
      ].sort(),
    )
    const late = await pauseCall(f.app, id, adult(BRUNO))
    expect(late.status).toBe(409)
    expect(await codeOf(late)).toBe('FAMILY_SUBSCRIPTION_ACTION_TAKEN')
  })

  test('assinatura comum pela rota my segue sem trava e sem aviso', async () => {
    const f = setup()
    const id = await f.seed(commonSubscription('ana@example.com'))
    const canceled = await f.app.handle(
      new Request(`http://payments.test/payments/my/subscriptions/${id}`, {
        method: 'DELETE',
        headers: adult(ANA),
      }),
    )
    expect(canceled.status).toBe(200)
    expect(f.claimRows.size).toBe(0)
    expect(f.noticeRows.size).toBe(0)
    expect(f.sent).toHaveLength(0)
  })

  test('pausa recusada (plano anual) solta a trava: o cancelamento segue possível', async () => {
    const f = setup()
    const id = await f.seed(familySubscription({ interval: 12 }))
    const paused = await pauseCall(f.app, id, adult(BRUNO))
    expect(paused.status).toBe(409)
    expect(await codeOf(paused)).toBe('SUBSCRIPTION_PAUSE_UNAVAILABLE')
    expect(f.claimRows.size).toBe(0)
    expect(f.noticeRows.size).toBe(0)
    const canceled = await cancelCall(f.app, id, adult(BRUNO), { reason: 'preco' })
    expect(canceled.status).toBe(200)
    expect((await f.subscriptions.findById(id))?.cancellationRecord).toMatchObject({
      actorId: BRUNO,
    })
  })
})

describe('cobrança da família: quem paga saiu da família', () => {
  test('a assinatura segue visível e pausável, sem cartão e sem nome de quem paga', async () => {
    const f = setup()
    const id = await f.seed(familySubscription({ email: 'ex-adulto@example.com' }))
    for (const viewer of [ANA, BRUNO]) {
      const view = (await (await list(f.app, adult(viewer))).json()) as {
        items: Array<Record<string, unknown>>
      }
      expect(view.items).toHaveLength(1)
      expect(view.items[0]).toMatchObject({
        id,
        card: null,
        payerFirstName: null,
        isMine: false,
        canManageCard: false,
      })
      expect(JSON.stringify(view).includes('4242')).toBe(false)
      expect(JSON.stringify(view).includes('ex-adulto')).toBe(false)
    }
    expect((await pauseCall(f.app, id, adult(BRUNO))).status).toBe(200)
    expect(f.claimRows.get(id)).toMatchObject({ action: 'pause', actorAccountId: BRUNO })
  })
})

describe('cobrança da família: o aviso é durável', () => {
  test('a cada tentativa exclui quem mudou de família e omite o nome de quem saiu', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    f.messagingState.down = true
    expect((await cancelCall(f.app, id, adult(BRUNO))).status).toBe(200)
    expect(await f.deliver()).toEqual(['retry', 'retry'])
    f.scopes.set(BRUNO, scopeOf(OTHER_FAMILY, [BRUNO], BRUNO))
    f.scopes.set(ANA, scopeOf(FAMILY, [ANA], ANA))
    f.messagingState.down = false
    f.setNow(new Date(NOW.getTime() + 61_000))
    expect((await f.deliver()).sort()).toEqual(['sent', 'skipped'])
    expect(f.sent.map((request) => request.recipient.email)).toEqual([EMAILS[ANA]])
    expect(f.sent[0]?.variables.quem).toBe('Um adulto da família')
    expect(f.noticeRows.get(`${id}:${BRUNO}`)?.state).toBe('SKIPPED')
  })

  test('Auth indisponível na entrega mantém o aviso pendente até conferir a família', async () => {
    const options = { authorityDown: false }
    const f = setup(options)
    const id = await f.seed(familySubscription())
    expect((await pauseCall(f.app, id, adult(ANA))).status).toBe(200)
    options.authorityDown = true
    expect(await f.deliver()).toEqual(['retry', 'retry'])
    expect(f.sent).toHaveLength(0)
    options.authorityDown = false
    f.scopes.set(BRUNO, null)
    f.setNow(new Date(NOW.getTime() + 61_000))
    expect((await f.deliver()).sort()).toEqual(['sent', 'skipped'])
    expect(f.sent.map((request) => request.recipient.email)).toEqual([EMAILS[ANA]])
  })

  test('Messaging fora: volta à fila com espera e a mesma chave; depois entrega uma vez', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    f.messagingState.down = true
    expect((await cancelCall(f.app, id, adult(BRUNO))).status).toBe(200)
    expect(await f.deliver()).toEqual(['retry', 'retry'])
    for (const row of f.noticeRows.values()) {
      expect(row).toMatchObject({ state: 'PENDING', attempts: 1 })
      expect(row.nextAttemptAt.getTime()).toBe(NOW.getTime() + 60_000)
    }
    // Antes da hora, nada sai.
    f.messagingState.down = false
    expect(await f.deliver()).toEqual([])
    f.setNow(new Date(NOW.getTime() + 61_000))
    expect(await f.deliver()).toEqual(['sent', 'sent'])
    expect([...f.delivered.keys()].sort()).toEqual(
      [
        `${FAMILY_SUBSCRIPTION_CANCELED_TEMPLATE_KEY}:${id}:${ANA}`,
        `${FAMILY_SUBSCRIPTION_CANCELED_TEMPLATE_KEY}:${id}:${BRUNO}`,
      ].sort(),
    )
    expect(await f.deliver()).toEqual([])
    expect(f.sent).toHaveLength(2)
  })

  test('depois da última tentativa, FAILED com log de erro (sem dado pessoal)', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    f.messagingState.down = true
    expect((await pauseCall(f.app, id, adult(ANA))).status).toBe(200)
    let at = NOW.getTime()
    const outcomes: string[] = []
    for (let attempt = 0; attempt < FAMILY_NOTICE_MAX_ATTEMPTS; attempt += 1) {
      outcomes.push(...(await f.deliver()))
      at += 25 * 60 * 60_000
      f.setNow(new Date(at))
    }
    expect(outcomes.filter((outcome) => outcome === 'failed')).toHaveLength(2)
    for (const row of f.noticeRows.values())
      expect(row).toMatchObject({ state: 'FAILED', attempts: FAMILY_NOTICE_MAX_ATTEMPTS })
    expect(f.logs.filter((log) => log.event === 'family_subscription.notice_failed')).toHaveLength(
      2,
    )
    expect(await f.deliver()).toEqual([])
    expect(f.sent).toHaveLength(0)
  })

  test('adulto sem e-mail no Auth: o aviso dele é SKIPPED, o do outro sai', async () => {
    const f = setup()
    const id = await f.seed(familySubscription())
    const saved = EMAILS[ANA]
    EMAILS[ANA] = ''
    try {
      expect((await pauseCall(f.app, id, adult(BRUNO))).status).toBe(200)
      expect((await f.deliver()).sort()).toEqual(['sent', 'skipped'])
    } finally {
      EMAILS[ANA] = saved ?? ''
    }
    expect(f.noticeRows.get(`${id}:${ANA}`)?.state).toBe('SKIPPED')
    expect(f.sent.map((request) => request.recipient.email)).toEqual(['bruno@example.com'])
  })

  test('gravação do aviso falhou no pedido: a varredura grava depois da folga e entrega', async () => {
    const f = setup({ enqueueFails: true })
    const id = await f.seed(familySubscription())
    expect((await pauseCall(f.app, id, adult(BRUNO), 60)).status).toBe(200)
    expect(f.noticeRows.size).toBe(0)
    // Dentro da folga, o pedido ainda pode gravar sozinho: a varredura espera.
    expect(await f.sweeper.sweep(10)).toBe(0)
    f.setNow(new Date(NOW.getTime() + 3 * 60_000))
    expect(await f.sweeper.sweep(10)).toBe(2)
    expect(await f.sweeper.sweep(10)).toBe(0)
    expect(await f.deliver()).toEqual(['sent', 'sent'])
    for (const request of f.sent)
      expect(request.variables).toMatchObject({ quem: expect.any(String), dias: '60' })
  })

  test('a varredura não avisa outra família: quem pediu saiu, a ação fica sem aviso', async () => {
    const f = setup({ enqueueFails: true })
    const id = await f.seed(familySubscription())
    expect((await cancelCall(f.app, id, adult(BRUNO))).status).toBe(200)
    f.setNow(new Date(NOW.getTime() + 3 * 60_000))
    // O Bruno foi para outra família depois do pedido.
    const original = f.claimRows.get(id)
    expect(original).toBeDefined()
    const sweeper = new FamilySubscriptionNoticeSweeper({
      authority: {
        async readScope() {
          return scopeOf(OTHER_FAMILY, [BRUNO, CARLA], CARLA)
        },
      },
      notices: {
        listUnnotified: async () =>
          original ? [{ ...original, reminderDays: original.reminderDays ?? null }] : [],
        enqueue: async ({ recipients }) => {
          expect(recipients).toEqual([])
          return 0
        },
      },
      logger: silentLogger,
      clock: () => new Date(NOW.getTime() + 3 * 60_000),
    })
    expect(await sweeper.sweep(10)).toBe(0)
    expect(f.noticeRows.size).toBe(0)
  })
})

describe('histórico da família (family-payments)', () => {
  const history = (app: App, headers: Extra, query = '') =>
    app.handle(new Request(`http://payments.test/payments/my/family-payments${query}`, { headers }))
  type Item = Record<string, unknown> & { id: string; isMine: boolean }

  async function seedHistory(f: ReturnType<typeof setup>) {
    const offer = '43000000-0000-4000-8000-000000000009'
    const sub = await f.seed(familySubscription())
    const familyOrderId = (await f.subscriptions.findById(sub))?.metadata.familyOrderId
    const ids = {
      // Da Ana, pessoais (fora da família): o Bruno nunca vê.
      anaPersonal: await f.seedPayment('ana@example.com', {
        offerId: offer,
        leadId: 'lead-privado',
      }),
      anaOtherFamily: await f.seedPayment('ana@example.com', { familyId: OTHER_FAMILY }),
      // Da Ana, da família: o Bruno vê na visão mínima.
      anaFamilyById: await f.seedPayment('Ana@Example.com', {
        familyId: FAMILY,
        offerId: offer,
        leadId: 'lead-da-familia',
      }),
      anaFamilyOrder: await f.seedPayment('ana@example.com', { familyOrderId }),
      anaFamilyCycle: await f.seedPayment('ana@example.com', {}, sub),
      // Do Bruno, pessoal: ele vê completa.
      brunoPersonal: await f.seedPayment('bruno@example.com', { offerId: offer }),
      // De fora da família, mesmo marcado com a família: ninguém vê.
      stranger: await f.seedPayment('estranho@example.com', { familyId: FAMILY }),
    }
    return { ...ids, offer }
  }

  test('as compras do outro adulto só quando são da família, e na visão mínima', async () => {
    const f = setup()
    const ids = await seedHistory(f)
    const response = await history(f.app, adult(BRUNO), '?limit=50')
    expect(response.status).toBe(200)
    const page = (await response.json()) as { items: Item[]; total: number }
    const seen = new Set(page.items.map((item) => item.id))
    expect([...seen].sort()).toEqual(
      [ids.anaFamilyById, ids.anaFamilyOrder, ids.anaFamilyCycle, ids.brunoPersonal].sort(),
    )
    expect(page.total).toBe(4)
    for (const absent of [ids.anaPersonal, ids.anaOtherFamily, ids.stranger])
      expect(seen.has(absent)).toBe(false)

    const minimal = page.items.filter((item) => !item.isMine)
    expect(minimal).toHaveLength(3)
    for (const item of minimal) {
      expect(Object.keys(item).sort()).toEqual(
        [
          'amountInCents',
          'createdAt',
          'id',
          'isMine',
          'kind',
          'method',
          'offerId',
          'paidAt',
          'payerFirstName',
          'status',
        ].sort(),
      )
      expect(item.payerFirstName).toBe('Ana')
    }
    expect(page.items.find((item) => item.id === ids.anaFamilyById)).toMatchObject({
      offerId: ids.offer,
      method: 'PIX',
      amountInCents: '9700',
    })
    const own = page.items.find((item) => item.id === ids.brunoPersonal)
    expect(own).toMatchObject({ isMine: true, payerFirstName: 'Bruno', kind: 'course' })
    expect((own?.pix as { copiaECola?: string } | undefined)?.copiaECola).toBe(
      `pix-copia-e-cola-${ids.brunoPersonal}`,
    )

    const text = JSON.stringify(page)
    for (const secret of [
      'lead-privado',
      'lead-da-familia',
      `pix-copia-e-cola-${ids.anaFamilyById}`,
      `txid${ids.anaFamilyById.replaceAll('-', '')}`,
      'boleto',
      'card',
      'familyOrderId',
      FAMILY_CASH_ALLOCATION_KEY,
      'estranho',
      'Nome Completo',
      '52998224725',
      'ana@example.com',
    ])
      expect(text.toLowerCase().includes(secret.toLowerCase())).toBe(false)
  })

  test('quem paga vê as próprias completas, inclusive as pessoais', async () => {
    const f = setup()
    const ids = await seedHistory(f)
    const page = (await (await history(f.app, adult(ANA), '?limit=50')).json()) as {
      items: Item[]
    }
    const seen = new Set(page.items.map((item) => item.id))
    for (const own of [
      ids.anaPersonal,
      ids.anaOtherFamily,
      ids.anaFamilyById,
      ids.anaFamilyOrder,
      ids.anaFamilyCycle,
    ])
      expect(seen.has(own)).toBe(true)
    // A compra pessoal do Bruno não é da família: a Ana não vê.
    expect(seen.has(ids.brunoPersonal)).toBe(false)
    expect(page.items.every((item) => item.isMine)).toBe(true)
  })

  test('o filtro por tipo e a paginação seguem a mesma régua', async () => {
    const f = setup()
    const ids = await seedHistory(f)
    const courses = (await (await history(f.app, adult(BRUNO), '?kind=course')).json()) as {
      items: Item[]
      total: number
    }
    expect(courses.items.map((item) => item.id).sort()).toEqual(
      [ids.anaFamilyById, ids.brunoPersonal].sort(),
    )
    const firstPage = (await (await history(f.app, adult(BRUNO), '?limit=1&offset=0')).json()) as {
      items: Item[]
      total: number
    }
    expect(firstPage.items).toHaveLength(1)
    expect(firstPage.total).toBe(4)
  })

  test('alocação do pedido familiar não vaza pela visão de quem pagou', async () => {
    const f = setup()
    const order = {
      familyId: FAMILY,
      familyOrderId: '42000000-0000-4000-8000-000000000099',
      chargeId: '42000000-0000-4000-8000-000000000098',
    }
    const paid = await f.seedPayment('ana@example.com', {
      ...order,
      [FAMILY_CASH_ALLOCATION_KEY]: familyCashAllocationCanonical({
        version: 1,
        familyId: order.familyId,
        orderId: order.familyOrderId,
        chargeId: order.chargeId,
        chargeKind: 'one_time',
        components: [
          {
            componentId: '42000000-0000-4000-8000-000000000097',
            offerId: '43000000-0000-4000-8000-000000000009',
            role: 'other',
            cashCents: 9_700,
          },
        ],
      }),
    })
    const page = (await (await history(f.app, adult(BRUNO))).json()) as { items: Item[] }
    expect(page.items.map((item) => item.id)).toEqual([paid])
    expect(page.items[0]).toMatchObject({ kind: 'library', offerId: null, isMine: false })
    const text = JSON.stringify(page)
    for (const secret of ['familyOrderId', FAMILY_CASH_ALLOCATION_KEY, order.chargeId])
      expect(text.includes(secret)).toBe(false)
  })

  test('recusa ex-membro, suporte, perfil, Kids e tipo desconhecido; sem família, nada', async () => {
    const f = setup()
    const ids = await seedHistory(f)
    const exMember = await history(f.app, adult(DIEGO))
    expect(exMember.status).toBe(403)
    expect(await codeOf(exMember)).toBe('FAMILY_BILLING_SCOPE_REQUIRED')
    for (const extra of [
      { 'x-auth-impersonator-id': ANA },
      { 'x-auth-account-id': '46000000-0000-4000-8000-000000000002' },
      { 'x-auth-kids-context': 'student' },
      { 'x-auth-desktop-device-id': 'desktop-qa' },
    ] as Extra[])
      expect((await history(f.app, adult(ANA, NOW_SECONDS - 60, extra))).status).toBe(403)
    expect((await history(f.app, { ...adult(ANA), 'x-internal-token': 'errado' })).status).toBe(401)
    expect((await history(f.app, adult(ANA), '?kind=gift')).status).toBe(400)
    // A Carla (outra família) não vê nada desta família.
    const carla = (await (await history(f.app, adult(CARLA))).json()) as { total: number }
    expect(carla.total).toBe(0)
    // A rota antiga de "minhas compras" ignora o escopo: só as do próprio e-mail.
    const old = (await (
      await f.app.handle(
        new Request('http://payments.test/payments/my?scope=family', { headers: adult(BRUNO) }),
      )
    ).json()) as { items: Array<{ id: string }>; total: number }
    expect(old.total).toBe(1)
    expect(old.items.map((item) => item.id)).toEqual([ids.brunoPersonal])
  })
})
