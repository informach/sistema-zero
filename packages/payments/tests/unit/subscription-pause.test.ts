import { describe, expect, test } from 'bun:test'
import { FAMILY_ORDER_BILLING_SOURCE } from '@sistemazero/core/commerce/family-order'
import { createLogger } from '@sistemazero/core/logging'
import { type AnyElysia, Elysia } from 'elysia'
import { SubscriptionCancellationPendingError } from '../../src/application/cancel-subscription/cancel-subscription.service'
import { toMySubscriptionView } from '../../src/application/mappers/subscription-view'
import { PauseSubscriptionService } from '../../src/application/subscription-pause/pause-subscription.service'
import {
  PAUSE_REMINDER_TEMPLATE_KEY,
  SendPauseReminderService,
} from '../../src/application/subscription-pause/send-pause-reminder.service'
import { ValidationError } from '../../src/domain/shared/errors'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { SubscriptionNotFoundError } from '../../src/domain/subscription/subscription.errors'
import {
  acceptsPauseReminder,
  canRequestPause,
  isPausableSubscription,
  nextPauseReminderAttempt,
  PAUSE_REMINDER_RETRY_MS,
  type PauseReminder,
  type PauseReminderLease,
  pauseReminderDecision,
  SubscriptionPauseUnavailableError,
} from '../../src/domain/subscription-pause/pause-reminder'
import type { PauseReminderRepository } from '../../src/domain/subscription-pause/pause-reminder.port'
import type { RecoveryMessageRequest } from '../../src/domain/subscription-recovery/recovery-messaging.port'
import { Customer } from '../../src/domain/value-objects/customer'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { myRoutes } from '../../src/interfaces/http/routes/my.routes'

// Proposta Família (03/12/2026), "Pausa mensal": cancelar a próxima renovação e oferecer lembrete
// em 30 ou 60 dias, sem reativação automática. Preservação do período pago e retorno consciente.

const logger = createLogger({ level: 'error' })
const familyMetadata = {
  billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE,
  familyOrderId: '30000000-0000-4000-8000-000000000001',
}
const EMAIL = 'ana@example.com'
const ACTOR = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-04T15:00:00.000Z')
const PAID_END = '2026-12-20T03:00:00.000Z'

let sequence = 0
function subscription(
  options: { family?: boolean; intervalMonths?: number; email?: string; consumerId?: string } = {},
) {
  sequence += 1
  const sub = SubscriptionAggregate.create({
    consumerId: options.consumerId ?? 'funnel',
    amount: Money.fromCents(29_700),
    card: { brand: 'visa', last4: '4242' },
    providerPlanId: 'plan-family',
    intervalMonths: options.intervalMonths ?? 1,
    idempotencyKey: IdempotencyKey.create(`idem-pause-${sequence}`),
    customer: Customer.create({
      name: 'Ana Souza',
      email: options.email ?? EMAIL,
      document: '52998224725',
    }),
    metadata: options.family === false ? {} : familyMetadata,
  })
  sub.registerProviderSubscription(`efi-${sequence}`)
  sub.activate()
  return sub
}

function reminder(sub: SubscriptionAggregate, overrides: Partial<PauseReminder> = {}) {
  return {
    subscriptionId: sub.id,
    consumerId: sub.consumerId,
    actorId: ACTOR,
    days: 30,
    pausedFrom: new Date(PAID_END),
    remindAt: new Date('2027-01-19T03:00:00.000Z'),
    state: 'PENDING',
    attempts: 0,
    nextAttemptAt: new Date('2027-01-19T03:00:00.000Z'),
    messageId: null,
    skipReason: null,
    createdAt: NOW,
    resolvedAt: null,
    ...overrides,
  } satisfies PauseReminder
}

describe('regra da pausa', () => {
  test('só a mensal da família pausa, ativa e sem cancelamento pedido', () => {
    const family = subscription()
    expect(isPausableSubscription(family)).toBe(true)
    expect(canRequestPause(family)).toBe(true)
    expect(isPausableSubscription(subscription({ intervalMonths: 12 }))).toBe(false)
    expect(isPausableSubscription(subscription({ family: false }))).toBe(false)
    family.requestCancellation({ origin: 'CUSTOMER', actorId: ACTOR }, NOW)
    expect(canRequestPause(family)).toBe(false)
    // A repetição do pedido da própria família ainda grava o lembrete.
    expect(acceptsPauseReminder(family)).toBe(true)
    const byAdmin = subscription()
    byAdmin.requestCancellation({ origin: 'ADMIN', actorId: 'admin' }, NOW)
    expect(acceptsPauseReminder(byAdmin)).toBe(false)
  })

  test('a view diz se o botão Pausar aparece', () => {
    expect(toMySubscriptionView(subscription()).pause).toEqual({ available: true, reminder: null })
    expect(toMySubscriptionView(subscription({ family: false })).pause.available).toBe(false)
  })

  test('no dia: avisa só se terminou e a família não voltou', () => {
    const paused = subscription()
    paused.requestCancellation({ origin: 'CUSTOMER', actorId: ACTOR }, NOW)
    const base = { reminder: reminder(paused), subscription: paused, sameFamilySubscriptions: [] }
    expect(pauseReminderDecision(base)).toEqual({ kind: 'wait' })
    paused.cancel(NOW)
    expect(pauseReminderDecision(base)).toEqual({ kind: 'send' })
    const back = subscription()
    expect(pauseReminderDecision({ ...base, sameFamilySubscriptions: [paused, back] })).toEqual({
      kind: 'skip',
      reason: 'RETURNED',
    })
    // Outra assinatura que não é da família não conta como volta.
    expect(
      pauseReminderDecision({
        ...base,
        sameFamilySubscriptions: [subscription({ family: false })],
      }),
    ).toEqual({ kind: 'send' })
    expect(pauseReminderDecision({ ...base, subscription: null })).toEqual({
      kind: 'skip',
      reason: 'NOT_FOUND',
    })
    expect(
      pauseReminderDecision({ ...base, reminder: { ...base.reminder, consumerId: 'outro' } }),
    ).toEqual({ kind: 'skip', reason: 'NOT_FOUND' })
    const active = subscription()
    expect(
      pauseReminderDecision({
        reminder: reminder(active),
        subscription: active,
        sameFamilySubscriptions: [],
      }),
    ).toEqual({ kind: 'skip', reason: 'NOT_ENDED' })
  })

  test('tentativas com espera crescente e desistência depois da última', () => {
    expect(nextPauseReminderAttempt(1, NOW)?.getTime()).toBe(
      NOW.getTime() + (PAUSE_REMINDER_RETRY_MS[0] ?? 0),
    )
    expect(nextPauseReminderAttempt(PAUSE_REMINDER_RETRY_MS.length, NOW)).not.toBeNull()
    expect(nextPauseReminderAttempt(PAUSE_REMINDER_RETRY_MS.length + 1, NOW)).toBeNull()
  })
})

function fakeReminders() {
  const rows = new Map<string, PauseReminder>()
  const calls: string[] = []
  const repository: PauseReminderRepository = {
    async request(input) {
      const current = rows.get(input.subscriptionId)
      if (current) return current
      const created = reminder(
        { id: input.subscriptionId, consumerId: input.consumerId } as never,
        {
          actorId: input.actorId,
          days: input.days,
          pausedFrom: input.pausedFrom,
          remindAt: input.remindAt,
          nextAttemptAt: input.remindAt,
          createdAt: input.now,
        },
      )
      rows.set(input.subscriptionId, created)
      return created
    },
    async findBySubscription(id) {
      return rows.get(id) ?? null
    },
    async listForSubscriptions(ids) {
      return ids.flatMap((id) => (rows.get(id) ? [rows.get(id) as PauseReminder] : []))
    },
    async claimDue() {
      return []
    },
    async markSent(lease, messageId) {
      calls.push(`sent:${messageId}`)
      rows.set(lease.reminder.subscriptionId, { ...lease.reminder, state: 'SENT', messageId })
    },
    async markSkipped(_lease, reason) {
      calls.push(`skipped:${reason}`)
    },
    async postpone(_lease, next, counts) {
      calls.push(`postpone:${next.toISOString()}:${counts}`)
    },
    async markFailed() {
      calls.push('failed')
    },
  }
  return { rows, calls, repository }
}

function pauseService(input: {
  scoped: SubscriptionAggregate | null
  cancel?: () => Promise<unknown>
  reminders: PauseReminderRepository
  paidEndsAt?: string | null
}) {
  const cancels: string[] = []
  const service = new PauseSubscriptionService(
    {
      findByEmailAndId: async (email, id) =>
        email === EMAIL && input.scoped?.id === id ? input.scoped : null,
      listByEmail: async () => [],
    },
    {
      executeForEmail: async (email, id, actorId) => {
        cancels.push(`${email}:${id}:${actorId}`)
        if (input.cancel) await input.cancel()
        return {
          ...toMySubscriptionView(input.scoped as SubscriptionAggregate),
          status: 'CANCELED',
        }
      },
    },
    input.reminders,
    {
      readForSubscriptions: async (ids) =>
        new Map(
          ids.map((id) => [
            id,
            {
              nextExecution: null,
              scheduleObservedAt: null,
              paidCycle: null,
              paidPeriod:
                input.paidEndsAt === null
                  ? null
                  : { startsAt: '2026-11-20T03:00:00.000Z', endsAt: input.paidEndsAt ?? PAID_END },
            },
          ]),
        ),
    },
    logger,
    () => NOW,
  )
  return { service, cancels }
}

describe('PauseSubscriptionService', () => {
  test('cancela pela conta e agenda o lembrete contado do fim pago', async () => {
    const sub = subscription()
    const { repository, rows } = fakeReminders()
    const { service, cancels } = pauseService({ scoped: sub, reminders: repository })
    const result = await service.executeForEmail(EMAIL, sub.id, ACTOR, 30)
    expect(cancels).toEqual([`${EMAIL}:${sub.id}:${ACTOR}`])
    expect(result.reminder).toEqual({ days: 30, remindAt: '2027-01-19T03:00:00.000Z' })
    expect(result.subscription.pause).toEqual({ available: false, reminder: result.reminder })
    expect(rows.get(sub.id)?.pausedFrom.toISOString()).toBe(PAID_END)
  })

  test('esperando a operadora: o lembrete fica gravado e a resposta é o aviso do cancelamento', async () => {
    const sub = subscription()
    const { repository, rows } = fakeReminders()
    const { service } = pauseService({
      scoped: sub,
      reminders: repository,
      cancel: async () => {
        throw new SubscriptionCancellationPendingError()
      },
    })
    await expect(service.executeForEmail(EMAIL, sub.id, ACTOR, 60)).rejects.toBeInstanceOf(
      SubscriptionCancellationPendingError,
    )
    expect(rows.get(sub.id)?.days).toBe(60)
  })

  test('cancelamento recusado por outro motivo: nenhum lembrete', async () => {
    const sub = subscription()
    const { repository, rows } = fakeReminders()
    const { service } = pauseService({
      scoped: sub,
      reminders: repository,
      cancel: async () => {
        throw new Error('rede')
      },
    })
    await expect(service.executeForEmail(EMAIL, sub.id, ACTOR, 30)).rejects.toThrow('rede')
    expect(rows.size).toBe(0)
  })

  test('recusa dias fora da tabela, assinatura de outro e plano que não pausa', async () => {
    const { repository, rows } = fakeReminders()
    const family = subscription()
    const { service } = pauseService({ scoped: family, reminders: repository })
    await expect(service.executeForEmail(EMAIL, family.id, ACTOR, 45)).rejects.toBeInstanceOf(
      ValidationError,
    )
    await expect(
      service.executeForEmail('outra@example.com', family.id, ACTOR, 30),
    ).rejects.toBeInstanceOf(SubscriptionNotFoundError)
    const annual = subscription({ intervalMonths: 12 })
    await expect(
      pauseService({ scoped: annual, reminders: repository }).service.executeForEmail(
        EMAIL,
        annual.id,
        ACTOR,
        30,
      ),
    ).rejects.toBeInstanceOf(SubscriptionPauseUnavailableError)
    expect(rows.size).toBe(0)
  })

  test('sem fim pago conhecido conta a partir do pedido', async () => {
    const sub = subscription()
    const { repository } = fakeReminders()
    const { service } = pauseService({ scoped: sub, reminders: repository, paidEndsAt: null })
    const result = await service.executeForEmail(EMAIL, sub.id, ACTOR, 30)
    expect(result.reminder.remindAt).toBe('2027-01-03T15:00:00.000Z')
  })
})

describe('SendPauseReminderService', () => {
  function sender(input: {
    subscription: SubscriptionAggregate | null
    others?: SubscriptionAggregate[]
    send?: (request: RecoveryMessageRequest) => Promise<{ id: string }>
  }) {
    const reminders = fakeReminders()
    const sent: RecoveryMessageRequest[] = []
    const service = new SendPauseReminderService(
      reminders.repository,
      { findById: async (id) => (input.subscription?.id === id ? input.subscription : null) },
      { listByEmail: async () => input.others ?? [] },
      {
        send: async (request) => {
          sent.push(request)
          const receipt = input.send ? await input.send(request) : { id: 'msg-1' }
          return { ...receipt, status: 'QUEUED', acceptedAt: NOW, deliveredAt: null }
        },
      },
      'https://familia.example.com/conta/compras',
      logger,
      () => NOW,
    )
    return { service, sent, calls: reminders.calls }
  }
  const lease = (sub: SubscriptionAggregate, attempts = 0): PauseReminderLease => ({
    reminder: reminder(sub, { attempts }),
    token: crypto.randomUUID(),
    leaseUntil: new Date(NOW.getTime() + 60_000),
  })

  test('assinatura encerrada e família fora: envia com chave fixa por assinatura', async () => {
    const sub = subscription()
    sub.requestCancellation({ origin: 'CUSTOMER', actorId: ACTOR }, NOW)
    sub.cancel(NOW)
    const { service, sent, calls } = sender({ subscription: sub })
    expect(await service.process(lease(sub))).toBe('SENT')
    expect(sent).toEqual([
      {
        idempotencyKey: `pause-reminder:${sub.id}`,
        channel: 'email',
        templateKey: PAUSE_REMINDER_TEMPLATE_KEY,
        recipient: { name: 'Ana Souza', email: EMAIL },
        variables: {
          nome: 'Ana Souza',
          dias: '30',
          link: 'https://familia.example.com/conta/compras',
        },
      },
    ])
    expect(calls).toEqual(['sent:msg-1'])
  })

  test('a família voltou: não avisa; encerramento ainda na operadora: espera sem contar falha', async () => {
    const sub = subscription()
    sub.requestCancellation({ origin: 'CUSTOMER', actorId: ACTOR }, NOW)
    const waiting = sender({ subscription: sub })
    expect(await waiting.service.process(lease(sub))).toBe('WAITING')
    expect(waiting.calls).toEqual([
      `postpone:${new Date(NOW.getTime() + 3_600_000).toISOString()}:false`,
    ])
    sub.cancel(NOW)
    const back = sender({ subscription: sub, others: [subscription()] })
    expect(await back.service.process(lease(sub))).toBe('SKIPPED')
    expect(back.sent).toEqual([])
    expect(back.calls).toEqual(['skipped:RETURNED'])
  })

  test('falha no Messaging tenta de novo e desiste depois da última espera', async () => {
    const sub = subscription()
    sub.requestCancellation({ origin: 'CUSTOMER', actorId: ACTOR }, NOW)
    sub.cancel(NOW)
    const failing = () => Promise.reject(new Error('fora do ar'))
    const first = sender({ subscription: sub, send: failing })
    expect(await first.service.process(lease(sub))).toBe('RETRY')
    expect(first.calls).toEqual([
      `postpone:${new Date(NOW.getTime() + (PAUSE_REMINDER_RETRY_MS[0] ?? 0)).toISOString()}:true`,
    ])
    const last = sender({ subscription: sub, send: failing })
    expect(await last.service.process(lease(sub, PAUSE_REMINDER_RETRY_MS.length))).toBe('FAILED')
    expect(last.calls).toEqual(['failed'])
  })

  test('endereço da conta inválido é recusado ao montar o serviço', () => {
    for (const url of ['http://familia.example.com/conta', 'https://user:pass@familia.example.com'])
      expect(
        () =>
          new SendPauseReminderService(
            fakeReminders().repository,
            { findById: async () => null },
            { listByEmail: async () => [] },
            {
              send: async () => ({ id: 'x', status: 'QUEUED', acceptedAt: NOW, deliveredAt: null }),
            },
            url,
            logger,
          ),
      ).toThrow()
  })
})

describe('rota POST /payments/my/subscriptions/:id/pause', () => {
  const TOKEN = 'token-interno'
  const SUB = '33333333-3333-4333-8333-333333333333'
  function server(pause?: (days: number) => Promise<unknown>) {
    return new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(
        myRoutes({
          listMyPayments: {} as never,
          getMyPayment: {} as never,
          listMySubscriptions: {} as never,
          cancelSubscription: {} as never,
          ...(pause
            ? {
                pauseSubscription: {
                  executeForEmail: (_e: string, _i: string, _a: string, days: number) =>
                    pause(days),
                } as never,
              }
            : {}),
          updateSubscriptionCard: {} as never,
          retrySubscriptionCharge: {} as never,
          cardConfig: { environment: 'sandbox' },
          internalToken: TOKEN,
        }) as AnyElysia,
      )
  }
  const call = (app: AnyElysia, body: unknown, extra: Record<string, string> = {}) =>
    app.handle(
      new Request(`http://payments.test/payments/my/subscriptions/${SUB}/pause`, {
        method: 'POST',
        headers: {
          'x-internal-token': TOKEN,
          'x-auth-user-email': EMAIL,
          'x-auth-user-id': ACTOR,
          'content-type': 'application/json',
          ...extra,
        },
        body: JSON.stringify(body),
      }),
    )

  test('aceita só 30 ou 60 dias, com a própria sessão do titular', async () => {
    const days: number[] = []
    const app = server(async (value) => {
      days.push(value)
      return { reminder: { days: value } }
    })
    expect((await call(app, { reminderDays: 30 })).status).toBe(200)
    expect((await call(app, { reminderDays: 45 })).status).toBe(400)
    expect((await call(app, { reminderDays: 60, extra: true })).status).toBe(400)
    expect((await call(app, {})).status).toBe(400)
    expect(
      (await call(app, { reminderDays: 60 }, { 'x-auth-impersonator-id': ACTOR })).status,
    ).toBe(403)
    expect(days).toEqual([30])
  })

  test('esperando a operadora responde 409; plano que não pausa, 409; sem o serviço, 404', async () => {
    const pending = server(async () => {
      throw new SubscriptionCancellationPendingError()
    })
    expect((await call(pending, { reminderDays: 30 })).status).toBe(409)
    const unavailable = server(async () => {
      throw new SubscriptionPauseUnavailableError()
    })
    const refused = await call(unavailable, { reminderDays: 30 })
    expect(refused.status).toBe(409)
    expect(((await refused.json()) as { error: { code: string } }).error.code).toBe(
      'SUBSCRIPTION_PAUSE_UNAVAILABLE',
    )
    expect((await call(server(), { reminderDays: 30 })).status).toBe(404)
  })
})
