import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  FamilyRecurringRiderView,
  RecurringAmountReceipt,
} from '@sistemazero/core/commerce/family-order'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { gatewayRecurringAmounts } from '../../src/server/family-order/gateway-adapters'
import {
  FamilyOrderConflictError,
  FamilyOrderNotFoundError,
  OrderDependencyUnavailableError,
  type RecurringAmountResult,
} from '../../src/server/family-order/ports'
import {
  createRecurringRiders,
  FAMILY_PLAN_ITEM_NAME,
  type PendingRiderChange,
  type PreparedRiderChange,
  type RecurringRiderStore,
  type RiderOutcome,
  recurringItemName,
  recurringRiderKey,
  riderOutcome,
  riderRetryDelay,
} from '../../src/server/family-order/recurring-riders'
import { syntheticFamilyAccountAuthority } from '../fixtures/family-account-authority'
import { handleRiderReviewAction } from '../../src/server/family-order/rider-review-http'

const subscriptionId = randomUUID()
const change: PendingRiderChange = {
  key: recurringRiderKey(randomUUID(), randomUUID(), 'join', 0),
  direction: 'join',
  amountCents: 34690,
  previousCents: 29700,
  itemName: recurringItemName(1),
}
function receipt(overrides: Partial<RecurringAmountReceipt> = {}): RecurringAmountReceipt {
  return {
    subscriptionId,
    key: change.key,
    previousCents: change.previousCents,
    amountCents: change.amountCents,
    state: 'confirmed',
    requestedAt: '2026-12-04T12:00:00.000Z',
    resolvedAt: '2026-12-04T12:01:00.000Z',
    currentCents: change.amountCents,
    ...overrides,
  }
}
const ok = (overrides: Partial<RecurringAmountReceipt> = {}): RecurringAmountResult => ({
  kind: 'receipt',
  receipt: receipt(overrides),
})

describe('criança extra na mensalidade: regras puras', () => {
  test('o nome na fatura conta as extras que vão junto', () => {
    expect(recurringItemName(0)).toBe(FAMILY_PLAN_ITEM_NAME)
    expect(recurringItemName(1)).toBe(`${FAMILY_PLAN_ITEM_NAME} + 1 criança extra`)
    expect(recurringItemName(3)).toBe(`${FAMILY_PLAN_ITEM_NAME} + 3 crianças extras`)
  })

  test('a chave nomeia pedido, componente, sentido e sequência', () => {
    expect(recurringRiderKey('o', 'c', 'leave', 2)).toBe('rider:o:c:leave:2')
  })

  test('a espera dobra a partir de 1 min e para em 30 min', () => {
    expect([0, 1, 2, 3, 6, 20].map(riderRetryDelay)).toEqual([
      60_000,
      60_000,
      120_000,
      240_000,
      30 * 60_000,
      30 * 60_000,
    ])
  })

  test('o recibo só confirma quando bate com o que foi pedido', () => {
    expect(riderOutcome(change, subscriptionId, ok())).toEqual({
      kind: 'confirmed',
      resolvedAt: new Date('2026-12-04T12:01:00.000Z'),
    })
    expect(
      riderOutcome(change, subscriptionId, ok({ state: 'requested', resolvedAt: null })),
    ).toEqual({ kind: 'retry', error: expect.any(String) })
    expect(riderOutcome(change, subscriptionId, ok({ state: 'abandoned' }))).toEqual({
      kind: 'abandoned',
    })
    const review = (result: RecurringAmountResult) =>
      riderOutcome(change, subscriptionId, result).kind
    expect(review(ok({ state: 'review' }))).toBe('review')
    expect(review(ok({ key: 'outra' }))).toBe('review')
    expect(review(ok({ subscriptionId: randomUUID() }))).toBe('review')
    expect(review(ok({ amountCents: 1 }))).toBe('review')
    // A mensalidade de antes não é a esperada: alguém mexeu na assinatura no meio.
    expect(review(ok({ previousCents: 31000 }))).toBe('review')
    expect(review(ok({ resolvedAt: null }))).toBe('review')
    expect(review({ kind: 'conflict', message: 'outra mudança' })).toBe('review')
    expect(review({ kind: 'not_found' })).toBe('review')
    expect(review({ kind: 'unavailable', message: 'perto da cobrança' })).toBe('unavailable')
  })
})

type Resolved = { orderId: string; componentId: string; key: string; outcome: RiderOutcome }

function fakeStore(
  prepared: Record<string, PreparedRiderChange | null | Error>,
  extra: Partial<RecurringRiderStore> = {},
) {
  const resolved: Resolved[] = []
  const store: RecurringRiderStore = {
    async claim() {
      return Object.keys(prepared).map((orderId) => ({ orderId, componentId: `${orderId}-c` }))
    },
    async prepare(orderId) {
      const value = prepared[orderId]
      if (value instanceof Error) throw value
      return value ?? null
    },
    async resolve(orderId, componentId, key, outcome) {
      resolved.push({ orderId, componentId, key, outcome })
    },
    async list() {
      return []
    },
    async requestLeave() {
      return null
    },
    async reviews() {
      return []
    },
    async reopenReview() {
      return null
    },
    async endReview() {
      return null
    },
    async outcome() {
      return null
    },
    ...extra,
  }
  return { store, resolved }
}

function service(
  store: RecurringRiderStore,
  payments: (id: string) => Promise<RecurringAmountResult>,
  family: { familyId: string; current?: boolean; none?: boolean } = { familyId: randomUUID() },
) {
  const asked: (string | undefined)[] = []
  const logs: { message: string; meta?: Record<string, unknown> }[] = []
  const sent: { subscriptionId: string; key: string }[] = []
  const riders = createRecurringRiders({
    store,
    payments: {
      async change(id, command) {
        sent.push({ subscriptionId: id, key: command.key })
        return payments(id)
      },
    },
    family: {
      async buyerFamily(_accountId, familyId) {
        asked.push(familyId)
        if (family.none)
          throw new FamilyOrderConflictError(
            'A conta não administra a cobrança de uma família ativa.',
          )
        return {
          familyId: family.familyId,
          remainingMs: () => 2_000,
          assertCurrent() {
            if (family.current === false) throw new OrderDependencyUnavailableError('P1-02', 'x')
          },
        }
      },
    },
    clock: () => new Date('2026-12-04T12:00:00.000Z'),
    log: (message, meta) => logs.push({ message, meta }),
  })
  return { riders, logs, sent, asked }
}

const prepared = (orderId: string): PreparedRiderChange => ({
  orderId,
  componentId: `${orderId}-c`,
  subscriptionId,
  change,
})

describe('criança extra na mensalidade: a fila', () => {
  test('pede ao Payments a mudança gravada e guarda o desfecho conferido', async () => {
    const { store, resolved } = fakeStore({ a: prepared('a'), b: null })
    const { riders, logs, sent } = service(store, async () => ok())
    expect(await riders.cycle()).toBe(2)
    expect(sent).toEqual([{ subscriptionId, key: change.key }])
    expect(resolved).toEqual([
      {
        orderId: 'a',
        componentId: 'a-c',
        key: change.key,
        outcome: expect.objectContaining({ kind: 'confirmed' }),
      },
    ])
    expect(logs.map((item) => item.message)).toEqual(['family_order.recurring_rider_changed'])
  })

  test('sem resposta do Payments a mesma chave é consultada depois', async () => {
    const { store, resolved } = fakeStore({ a: prepared('a') })
    const { riders } = service(store, async () => {
      throw new OrderDependencyUnavailableError('payments', 'fora do ar')
    })
    await riders.cycle()
    expect(resolved[0]?.outcome).toEqual({ kind: 'retry', error: 'fora do ar' })
  })

  test('uma extra com problema não segura as outras', async () => {
    const { store, resolved } = fakeStore({
      a: new OrderDependencyUnavailableError('payments', 'x'),
      b: prepared('b'),
    })
    const { riders, logs } = service(store, async () => ok({ state: 'review' }))
    expect(await riders.cycle()).toBe(2)
    expect(resolved.map((item) => [item.orderId, item.outcome.kind])).toEqual([['b', 'review']])
    expect(logs.map((item) => item.message)).toEqual([
      'family_order.recurring_rider_cycle_failed',
      'family_order.recurring_rider_review_failed',
    ])
    expect(logs[0]?.meta).toMatchObject({ orderId: 'a', dependency: 'payments' })
  })
})

describe('criança extra na mensalidade: listar e retirar', () => {
  const familyId = randomUUID()
  const accountId = randomUUID()
  const view: FamilyRecurringRiderView = {
    orderId: randomUUID(),
    componentId: randomUUID(),
    state: 'leaving',
    monthlyCents: 4990,
    coveredUntil: '2026-12-11T15:00:00.000Z',
    joinedAt: '2026-12-02T10:00:00.000Z',
    leftAt: null,
    leaveRequestedAt: '2026-12-04T12:00:00.000Z',
  }

  test('só quem cuida da cobrança da família vê e retira', async () => {
    const requests: unknown[] = []
    const { store } = fakeStore(
      {},
      {
        async list(id) {
          return id === familyId ? [view] : []
        },
        async requestLeave(input) {
          requests.push(input)
          return view
        },
      },
    )
    const { riders, logs } = service(store, async () => ok(), { familyId })
    expect(await riders.list({ accountId, familyId })).toEqual({ riders: [view] })
    const left = await riders.leave({
      accountId,
      familyId,
      orderId: view.orderId,
      componentId: view.componentId,
    })
    expect(left).toEqual(view)
    expect(requests).toEqual([
      {
        familyId,
        orderId: view.orderId,
        componentId: view.componentId,
        now: new Date('2026-12-04T12:00:00.000Z'),
      },
    ])
    expect(logs.at(-1)).toEqual({
      message: 'family_order.recurring_rider_leave_requested',
      meta: { orderId: view.orderId, componentId: view.componentId, state: 'leaving' },
    })

    // Outra família responde como inexistente; autoridade vencida não decide.
    const other = service(store, async () => ok(), { familyId: randomUUID() }).riders
    expect(
      await other.list({ accountId, familyId }).then(
        () => null,
        (e) => e,
      ),
    ).toBeInstanceOf(FamilyOrderNotFoundError)
    const stale = service(store, async () => ok(), { familyId, current: false }).riders
    expect(
      await stale.list({ accountId, familyId }).then(
        () => null,
        (e) => e,
      ),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
  })

  test('FAM43: leitura fecha se a autorização vencer durante o store, inclusive na porta da conta', async () => {
    for (const accountDoor of [false, true]) {
      let current = true
      const { store } = fakeStore(
        {},
        {
          async list() {
            current = false
            return [view]
          },
        },
      )
      const riders = createRecurringRiders({
        store,
        payments: { change: async () => ok() },
        family: {
          buyerFamily: async () => ({
            familyId,
            remainingMs: () => 2_000,
            assertCurrent() {
              if (!current)
                throw new OrderDependencyUnavailableError('P1-02', 'Conferência vencida.')
            },
          }),
        },
        clock: () => new Date('2026-12-04T12:00:00.000Z'),
        log() {},
      })
      const result = await (accountDoor
        ? riders.listForAccount(
            accountId,
            await syntheticFamilyAccountAuthority('recurring-riders', accountId),
          )
        : riders.list({ accountId, familyId })
      ).then(
        () => null,
        (error: unknown) => error,
      )
      expect(result).toBeInstanceOf(OrderDependencyUnavailableError)
    }
  })

  test('FAM43: tempo do RPC não é renovado quando a autoridade chega', async () => {
    let time = new Date('2026-12-04T12:00:00.000Z')
    let reads = 0
    const { store } = fakeStore(
      {},
      {
        async list() {
          reads++
          return [view]
        },
      },
    )
    const riders = createRecurringRiders({
      store,
      payments: { change: async () => ok() },
      family: {
        buyerFamily: async () => {
          time = new Date(time.getTime() + 2_001)
          return { familyId, assertCurrent() {}, remainingMs: () => 2_000 }
        },
      },
      clock: () => time,
      log() {},
    })
    const result = await riders
      .listForAccount(
        accountId,
        await syntheticFamilyAccountAuthority('recurring-riders', accountId),
      )
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(result).toBeInstanceOf(OrderDependencyUnavailableError)
    expect(reads).toBe(0)
  })

  test('extra que não é da família, ou pedido malformado, não muda nada', async () => {
    const { store } = fakeStore({})
    const { riders } = service(store, async () => ok(), { familyId })
    const input = { accountId, familyId, orderId: randomUUID(), componentId: randomUUID() }
    expect(
      await riders.leave(input).then(
        () => null,
        (e) => e,
      ),
    ).toBeInstanceOf(FamilyOrderNotFoundError)
    expect(
      await riders.leave({ ...input, extra: true }).then(
        () => null,
        (e) => e,
      ),
    ).toBeInstanceOf(Error)
  })
})

describe('criança extra na mensalidade: o adaptador do Payments', () => {
  type Call = { url: string; body: unknown }
  function adapter(status: number, body: unknown, calls: Call[] = []) {
    const fetchImpl: typeof fetch = Object.assign(
      async (target: string | URL | Request, init?: RequestInit) => {
        calls.push({ url: String(target), body: init?.body ? JSON.parse(String(init.body)) : null })
        return Response.json(body, { status })
      },
      { preconnect() {} },
    )
    return gatewayRecurringAmounts(
      createGatewayClient({
        baseUrl: 'http://payments.test',
        consumerId: 'funnel',
        hmacSecret: 'segredo-de-teste',
        fetchImpl,
      }),
    )
  }
  const command = { key: change.key, amountCents: change.amountCents, itemName: change.itemName }
  const errorOf = (work: Promise<unknown>) =>
    work.then(
      () => null,
      (error: unknown) => error,
    )

  test('recibo da mesma chave e assinatura volta como recibo', async () => {
    const calls: Call[] = []
    expect(await adapter(200, receipt(), calls).change(subscriptionId, command)).toEqual({
      kind: 'receipt',
      receipt: receipt(),
    })
    expect(calls).toEqual([
      {
        url: `http://payments.test/payments/subscriptions/${subscriptionId}/recurring-amount`,
        body: command,
      },
    ])
  })

  test('recusas só por código canônico', async () => {
    const refusal = (status: number, code: string) =>
      adapter(status, { error: { code, message: 'recado' } }).change(subscriptionId, command)
    expect(await refusal(409, 'RECURRING_AMOUNT_CONFLICT')).toEqual({
      kind: 'conflict',
      message: 'recado',
    })
    expect(await refusal(409, 'RECURRING_AMOUNT_UNAVAILABLE')).toEqual({
      kind: 'unavailable',
      message: 'recado',
    })
    expect(await refusal(404, 'SUBSCRIPTION_NOT_FOUND')).toEqual({ kind: 'not_found' })
    for (const [status, code] of [
      [404, 'NOT_FOUND'],
      [409, 'OUTRO'],
      [422, 'RECURRING_AMOUNT_CONFLICT'],
      [500, 'UNEXPECTED_ERROR'],
      [503, 'RECURRING_AMOUNT_UNAVAILABLE'],
    ] as const)
      expect(await errorOf(refusal(status, code))).toBeInstanceOf(OrderDependencyUnavailableError)
  })

  test('recibo de outra chave, outra assinatura ou fora do contrato é indisponibilidade', async () => {
    for (const body of [
      receipt({ key: 'outra' }),
      receipt({ subscriptionId: randomUUID() }),
      { ...receipt(), extra: 1 },
      { ok: true },
    ])
      expect(await errorOf(adapter(200, body).change(subscriptionId, command))).toBeInstanceOf(
        OrderDependencyUnavailableError,
      )
  })
})

describe('criança extra na mensalidade: a porta da conta (Família)', () => {
  const familyId = randomUUID()
  const accountId = randomUUID()
  const view: FamilyRecurringRiderView = {
    orderId: randomUUID(),
    componentId: randomUUID(),
    state: 'active',
    monthlyCents: 4990,
    coveredUntil: '2026-12-31T15:00:00.000Z',
    joinedAt: '2026-12-02T10:00:00.000Z',
    leftAt: null,
    leaveRequestedAt: null,
  }

  test('a família vem do Auth pela conta, nunca do corpo', async () => {
    const requests: { familyId: string }[] = []
    const { store } = fakeStore(
      {},
      {
        async list(id) {
          return id === familyId ? [view] : []
        },
        async requestLeave(input) {
          requests.push(input)
          return { ...view, state: 'leaving', leaveRequestedAt: input.now.toISOString() }
        },
      },
    )
    const { riders, asked } = service(store, async () => ok(), { familyId })
    expect(
      await riders.listForAccount(
        accountId,
        await syntheticFamilyAccountAuthority('recurring-riders', accountId),
      ),
    ).toEqual({ managesBilling: true, riders: [view] })
    const left = await riders.leaveForAccount(
      accountId,
      {
        orderId: view.orderId,
        componentId: view.componentId,
      },
      await syntheticFamilyAccountAuthority('recurring-rider-leave', accountId, {
        orderId: view.orderId,
        componentId: view.componentId,
      }),
    )
    expect(left.state).toBe('leaving')
    expect(requests.map((item) => item.familyId)).toEqual([familyId])
    expect(asked).toEqual([undefined, undefined])
    // Corpo com família, conta ou campo a mais é recusado antes de qualquer leitura.
    for (const body of [
      { orderId: view.orderId, componentId: view.componentId, familyId: randomUUID() },
      { orderId: view.orderId, componentId: view.componentId, accountId },
      { orderId: 'x', componentId: view.componentId },
    ])
      expect(
        await syntheticFamilyAccountAuthority('recurring-rider-leave', accountId, body)
          .then((current) => riders.leaveForAccount(accountId, body, current))
          .then(
            () => null,
            (e) => e,
          ),
      ).toBeInstanceOf(Error)
    expect(requests).toHaveLength(1)
    expect(asked).toHaveLength(2)
  })

  test('quem não cuida da cobrança vê a lista vazia e não retira nada', async () => {
    const { store } = fakeStore(
      {},
      {
        async list() {
          throw new Error('não deveria ler')
        },
      },
    )
    const { riders } = service(store, async () => ok(), { familyId, none: true })
    expect(
      await riders.listForAccount(
        accountId,
        await syntheticFamilyAccountAuthority('recurring-riders', accountId),
      ),
    ).toEqual({ managesBilling: false, riders: [] })
    expect(
      await riders
        .leaveForAccount(
          accountId,
          { orderId: view.orderId, componentId: view.componentId },
          await syntheticFamilyAccountAuthority('recurring-rider-leave', accountId, {
            orderId: view.orderId,
            componentId: view.componentId,
          }),
        )
        .then(
          () => null,
          (e) => e,
        ),
    ).toBeInstanceOf(FamilyOrderConflictError)
    // Autoridade vencida não vira "não cuida": a falha passa.
    const stale = service(store, async () => ok(), { familyId, current: false }).riders
    expect(
      await stale
        .listForAccount(
          accountId,
          await syntheticFamilyAccountAuthority('recurring-riders', accountId),
        )
        .then(
          () => null,
          (e) => e,
        ),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
  })
})

describe('criança extra em conferência: a equipe', () => {
  const ACTOR = randomUUID()
  const ref = { orderId: randomUUID(), componentId: randomUUID() }
  const reviewKey = recurringRiderKey(ref.orderId, ref.componentId, 'join', 0)

  test('conferir de novo pede a mesma mudança ao Payments e responde como a extra ficou', async () => {
    const reopened: string[] = []
    const { store, resolved } = fakeStore(
      {},
      {
        async reopenReview(target, key) {
          reopened.push(key)
          return { ...target, subscriptionId, change: { ...change, key } }
        },
        async prepare(orderId, componentId) {
          return { orderId, componentId, subscriptionId, change: { ...change, key: reviewKey } }
        },
        async outcome(target) {
          return { ...target, state: 'active', note: null }
        },
      },
    )
    const { riders, sent, logs } = service(store, async () => ok({ key: reviewKey }))
    expect(await riders.retryReview({ ...ref, key: reviewKey }, ACTOR)).toEqual({
      ...ref,
      state: 'active',
      note: null,
    })
    expect(reopened).toEqual([reviewKey])
    expect(sent).toEqual([{ subscriptionId, key: reviewKey }])
    expect(resolved[0]?.outcome.kind).toBe('confirmed')
    expect(logs[0]).toEqual({
      message: 'family_order.recurring_rider_review_reopened',
      meta: { ...ref, key: reviewKey, actorId: ACTOR },
    })
  })

  test('extra inexistente é 404; corpo fora do contrato é recusado antes do store', async () => {
    let touched = false
    const { store } = fakeStore(
      {},
      {
        async reopenReview() {
          touched = true
          return null
        },
      },
    )
    const { riders } = service(store, async () => ok())
    expect(
      await riders.retryReview({ ...ref, key: reviewKey }, ACTOR).then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBeInstanceOf(FamilyOrderNotFoundError)
    touched = false
    const invalid = await riders.retryReview({ ...ref, key: reviewKey, extra: 1 }, ACTOR).then(
      () => null,
      (error: unknown) => error,
    )
    expect(invalid).toBeInstanceOf(Error)
    expect(touched).toBe(false)
    expect(
      await riders.endReview({ ...ref, key: reviewKey, note: 'curta' }, ACTOR).then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBeInstanceOf(Error)
  })

  test('encerrar grava a nota e registra quem encerrou', async () => {
    const ended: { key: string; note: string }[] = []
    const { store } = fakeStore(
      {},
      {
        async endReview(target, input) {
          ended.push(input)
          return { ...target, state: 'ended', note: `Encerrada pela equipe: ${input.note}` }
        },
      },
    )
    const { riders, logs, sent } = service(store, async () => ok())
    const note = '  Conferido com a família: não quer a extra.  '
    expect(await riders.endReview({ ...ref, key: reviewKey, note }, ACTOR)).toMatchObject({
      state: 'ended',
    })
    expect(ended).toEqual([{ key: reviewKey, note: note.trim() }])
    expect(sent).toEqual([])
    expect(logs.map((item) => item.meta?.actorId)).toEqual([ACTOR])
  })

  describe('a porta HTTP', () => {
    const TOKEN = 'token-do-funil'
    const team = (role: string, extra: Record<string, string> = {}) => ({
      'x-internal-token': TOKEN,
      'x-auth-user-id': ACTOR,
      'x-auth-user-role': role,
      'x-auth-user-status': 'active',
      ...extra,
    })
    const calls: string[] = []
    const riders = {
      async reviews() {
        calls.push('reviews')
        return { items: [] }
      },
      async retryReview(_body: unknown, actorId: string) {
        calls.push(`retry:${actorId}`)
        return { ...ref, state: 'active' as const, note: null }
      },
      async endReview(body: unknown) {
        if ((body as { note?: string }).note === 'conflito')
          throw new FamilyOrderConflictError('Esta criança extra não está mais em conferência.')
        calls.push('end')
        return { ...ref, state: 'ended' as const, note: 'x' }
      },
    }
    const call = (action: string, headers: Record<string, string>, body = '{}') =>
      handleRiderReviewAction(
        new Request(`http://funil/api/internal/family-rider-reviews/${action}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body,
        }),
        action,
        { internalToken: TOKEN, riders },
      )

    test('a equipe lê; só a administração confere de novo ou encerra', async () => {
      const read = await call('rider-reviews', team('staff'))
      expect(read.status).toBe(200)
      expect(read.headers.get('cache-control')).toBe('private, no-store')
      expect((await call('rider-review-retry', team('staff'))).status).toBe(403)
      expect((await call('rider-review-end', team('staff'))).status).toBe(403)
      expect((await call('rider-review-retry', team('admin'))).status).toBe(200)
      expect(calls).toEqual(['reviews', `retry:${ACTOR}`])
    })

    test('token, sessão assistida, conta inativa, ação, tamanho e JSON', async () => {
      expect(
        (await call('rider-reviews', { ...team('admin'), 'x-internal-token': 'x' })).status,
      ).toBe(401)
      expect((await call('rider-reviews', { 'x-internal-token': TOKEN })).status).toBe(401)
      expect(
        (await call('rider-review-end', team('admin', { 'x-auth-impersonator-id': randomUUID() })))
          .status,
      ).toBe(403)
      expect(
        (await call('rider-review-end', team('admin', { 'x-auth-account-id': randomUUID() })))
          .status,
      ).toBe(403)
      expect(
        (await call('rider-reviews', { ...team('admin'), 'x-auth-user-status': 'blocked' })).status,
      ).toBe(403)
      expect((await call('outra', team('admin'))).status).toBe(404)
      expect((await call('rider-review-end', team('admin'), 'x'.repeat(3000))).status).toBe(413)
      expect((await call('rider-review-end', team('admin'), '{')).status).toBe(400)
      const conflict = await call('rider-review-end', team('admin'), '{"note":"conflito"}')
      expect(conflict.status).toBe(409)
      expect(((await conflict.json()) as { error: { code: string } }).error.code).toBe(
        'FAMILY_ORDER_CONFLICT',
      )
    })
  })
})
