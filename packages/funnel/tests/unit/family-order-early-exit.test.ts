import { describe, expect, test } from 'bun:test'
import type {
  EarlyExitAcceptanceRecord,
  FamilyEarlyExitLine,
  FamilyEarlyExitView,
  LicenseEarlyEndCommand,
  LicenseEarlyEndReceipt,
  PartialRefundCommand,
  PartialRefundReceipt,
} from '@sistemazero/core/commerce/family-order'
import type { PurchasedOfferComponent } from '@sistemazero/core/family-commerce'
import {
  createEarlyExits,
  type EarlyExitCandidateFacts,
  type EarlyExitComponentFacts,
  type EarlyExitMoney,
  type EarlyExitStore,
  earlyExitRole,
  earlyExitState,
  planEarlyExitLines,
} from '../../src/server/family-order/early-exit'
import { handleEarlyExitAction } from '../../src/server/family-order/early-exit-http'
import {
  FamilyOrderConflictError,
  OrderDependencyUnavailableError,
  PartialRefundRefusedError,
} from '../../src/server/family-order/ports'
import { EARLY_EXIT_ADMIN, syntheticEarlyExitAuthority } from '../fixtures/early-exit-authority'

const FAMILY = '10000000-0000-4000-8000-000000000001'
const ORDER = '20000000-0000-4000-8000-000000000001'
const BASE = '30000000-0000-4000-8000-000000000001'
const EXTRA = '30000000-0000-4000-8000-000000000002'
const BASE_SOURCE = '40000000-0000-4000-8000-000000000001'
const EXTRA_SOURCE = '40000000-0000-4000-8000-000000000002'
const PAYMENT = '50000000-0000-4000-8000-000000000001'
const OPERATION = '60000000-0000-4000-8000-000000000001'

const baseDelivery = {
  kind: 'resource_access',
  resources: [{ kind: 'journey', audience: 'kids' }],
  actions: [],
  profileCapacity: 4,
}
function component(over: Record<string, unknown>): PurchasedOfferComponent {
  return {
    id: BASE,
    description: 'Plano Família por 12 meses',
    delivery: baseDelivery,
    duration: { kind: 'calendar_months', months: 12 },
    ...over,
  } as unknown as PurchasedOfferComponent
}
const annualBase = component({})
const annualExtra = component({
  id: EXTRA,
  description: 'Criança extra',
  delivery: { kind: 'family_profile_extension' },
  duration: {
    kind: 'co_termed',
    parentComponentId: BASE,
    parentContractVersion: 1,
    endsAt: '2027-06-01T03:00:00.000Z',
  },
})

describe('regras puras da saída antecipada', () => {
  test('só o plano de 12 meses e as extras dele têm saída antecipada', () => {
    expect(earlyExitRole(annualBase, 'one_time')).toBe('base')
    expect(earlyExitRole(annualExtra, 'one_time', true)).toBe('extra')
    // Coterminalidade também existe na base mensal: não comprova plano anual.
    expect(earlyExitRole(annualExtra, 'one_time', false)).toBeNull()
    expect(earlyExitRole(annualExtra, 'one_time')).toBeNull()
    expect(earlyExitRole(annualBase, 'recurring')).toBeNull()
    // Mês sem cobrança (crédito do curso) e extra do mesmo carrinho: mensal, sem devolução.
    expect(
      earlyExitRole(component({ duration: { kind: 'calendar_months', months: 1 } }), 'one_time'),
    ).toBeNull()
    expect(
      earlyExitRole(
        component({
          delivery: { kind: 'resource_access', resources: [{ kind: 'activity_library' }] },
        }),
        'one_time',
      ),
    ).toBeNull()
  })

  test('o exemplo da proposta: extra de R$ 265,81 por 180 dias, saída com 90 → R$ 132,91', () => {
    const money = new Map<string, EarlyExitMoney[]>([
      [
        EXTRA_SOURCE,
        [{ orderId: ORDER, componentId: EXTRA, paymentIds: [PAYMENT], paidCents: 26_581 }],
      ],
    ])
    const [line] = planEarlyExitLines({
      endsAt: '2027-03-03T15:00:00.000Z',
      sources: [
        {
          id: EXTRA_SOURCE,
          version: 2,
          role: 'extra',
          purchasedStart: '2026-12-03T15:00:00.000Z',
          purchasedEnd: '2027-06-01T15:00:00.000Z',
        },
      ],
      money,
      refundedBefore: new Map(),
    })
    expect(line?.memory?.purchasedDays).toBe(180)
    expect(line?.memory?.unusedDays).toBe(90)
    expect(line).toMatchObject({
      paymentId: PAYMENT,
      refundCents: 13_291,
      refundState: 'pending',
      note: null,
    })
  })

  test('sem um único pagamento conferível a linha vai para a equipe; crédito não vira dinheiro', () => {
    const source = (id: string) => ({
      id,
      version: 1,
      role: 'extra' as const,
      purchasedStart: '2026-12-03T15:00:00.000Z',
      purchasedEnd: '2027-12-03T15:00:00.000Z',
    })
    const lines = planEarlyExitLines({
      endsAt: '2027-01-03T15:00:00.000Z',
      sources: [source(BASE_SOURCE), source(EXTRA_SOURCE), source(OPERATION), source(ORDER)],
      money: new Map([
        [
          BASE_SOURCE,
          [{ orderId: ORDER, componentId: BASE, paymentIds: [PAYMENT, null], paidCents: 1 }],
        ],
        // Pago só com crédito: nada a devolver em dinheiro.
        [EXTRA_SOURCE, [{ orderId: ORDER, componentId: EXTRA, paymentIds: [], paidCents: 0 }]],
        [OPERATION, [{ orderId: ORDER, componentId: EXTRA, paymentIds: [null], paidCents: 900 }]],
      ]),
      refundedBefore: new Map(),
    })
    expect(lines.map((line) => line.refundState)).toEqual([
      'needs_review',
      'nothing_to_refund',
      'needs_review',
      'needs_review',
    ])
    expect(lines[0]?.note).toBe('Mais de um pagamento financia este componente.')
    expect(lines[2]?.note).toBe('Sem pagamento conferível.')
    expect(lines[3]?.note).toBe('Fonte encerrada sem um pedido da família que a pague.')
    expect(earlyExitState(lines)).toBe('needs_review')
    expect(earlyExitState([{ ...(lines[1] as FamilyEarlyExitLine) }])).toBe('completed')
  })

  test('o saldo já devolvido limita a nova devolução', () => {
    const [line] = planEarlyExitLines({
      endsAt: '2026-12-03T15:00:00.000Z',
      sources: [
        {
          id: BASE_SOURCE,
          version: 1,
          role: 'base',
          purchasedStart: '2026-12-03T15:00:00.000Z',
          purchasedEnd: '2027-12-03T15:00:00.000Z',
        },
      ],
      money: new Map([
        [
          BASE_SOURCE,
          [{ orderId: ORDER, componentId: BASE, paymentIds: [PAYMENT], paidCents: 319_000 }],
        ],
      ]),
      refundedBefore: new Map([[`${ORDER}:${BASE}`, 300_000]]),
    })
    expect(line?.refundCents).toBe(19_000)
  })
})

/** Store em memória com a mesma régua do Postgres: Members gravado uma vez, linha terminal fixa. */
function memoryStore(facts: Partial<EarlyExitComponentFacts> = {}) {
  const rows = new Map<string, FamilyEarlyExitView>()
  const approvals = new Map<string, EarlyExitAcceptanceRecord>()
  const attempts = new Map<string, number>()
  const money = new Map<string, EarlyExitMoney[]>([
    [
      BASE_SOURCE,
      [{ orderId: ORDER, componentId: BASE, paymentIds: [PAYMENT], paidCents: 319_000 }],
    ],
    [
      EXTRA_SOURCE,
      [{ orderId: ORDER, componentId: EXTRA, paymentIds: [PAYMENT], paidCents: 53_900 }],
    ],
  ])
  const candidates: EarlyExitCandidateFacts[] = []
  const store: EarlyExitStore = {
    async componentFacts() {
      return {
        familyId: FAMILY,
        expectedState: 'a'.repeat(64),
        basis: {
          sourceId: BASE_SOURCE,
          sourceVersion: 1,
          fulfillmentOperationId: PAYMENT,
          componentHash: 'b'.repeat(64),
          period: { startsAt: '2026-12-01T15:00:00.000Z', endsAt: '2027-12-01T15:00:00.000Z' },
        },
        component: annualBase,
        annualParent: false,
        fundingKind: 'one_time',
        funded: true,
        reviewReason: null,
        period: { startsAt: '2026-12-01T15:00:00.000Z', endsAt: '2027-12-01T15:00:00.000Z' },
        renewalPaid: false,
        ...facts,
      }
    },
    async begin(input, authority) {
      approvals.set(
        input.operationId,
        authority.acceptance({
          command: {
            operationId: input.operationId,
            orderId: input.orderId,
            componentId: input.componentId,
            reason: input.reason,
          },
          familyId: input.familyId,
          endsAt: input.endsAt.toISOString(),
          basis: input.basis,
        }),
      )
      const known = rows.get(input.operationId)
      if (known) return known
      const row: FamilyEarlyExitView = {
        operationId: input.operationId,
        familyId: input.familyId,
        orderId: input.orderId,
        componentId: input.componentId,
        actorId: input.actorId,
        reason: input.reason,
        endsAt: input.endsAt.toISOString(),
        state: 'requested',
        note: null,
        lines: [],
        createdAt: input.now.toISOString(),
        updatedAt: input.now.toISOString(),
      }
      rows.set(row.operationId, row)
      return row
    },
    async get(id) {
      return rows.get(id) ?? null
    },
    async acceptance(id) {
      return approvals.get(id) ?? null
    },
    async rearm(id) {
      attempts.delete(id)
      const row = rows.get(id)
      if (!row) throw new Error('sem saída')
      return row
    },
    async sourceMoney(ids) {
      return new Map(ids.flatMap((id) => (money.has(id) ? [[id, money.get(id) ?? []]] : [])))
    },
    async refundedBefore() {
      return new Map()
    },
    async settle(id, input, now) {
      const row = rows.get(id)
      if (!row) throw new Error('sem saída')
      if (row.state !== 'requested') return row
      const next = { ...row, ...input, updatedAt: now.toISOString() }
      rows.set(id, next)
      return next
    },
    async updateLine(id, sourceId, patch, now) {
      const row = rows.get(id)
      if (!row) throw new Error('sem saída')
      const lines = row.lines.map((line) =>
        line.sourceId === sourceId && line.refundState === 'pending' ? { ...line, ...patch } : line,
      )
      const next = { ...row, lines, state: earlyExitState(lines), updatedAt: now.toISOString() }
      rows.set(id, next)
      return next
    },
    async candidates() {
      // Contrato do store: histórico integral filtrado antes do limite público.
      return candidates.filter(
        (fact) =>
          ![...rows.values()].some(
            (exit) =>
              exit.state !== 'not_active' &&
              ((exit.orderId === fact.orderId && exit.componentId === fact.componentId) ||
                exit.lines.some(
                  (line) => line.orderId === fact.orderId && line.componentId === fact.componentId,
                )),
          ),
      )
    },
    async list() {
      return [...rows.values()]
    },
    async due(cutoff, limit, attemptedAt) {
      const selected = [...rows.values()]
        .filter(
          (row) =>
            ['requested', 'refunding'].includes(row.state) &&
            (!attempts.has(row.operationId) || (attempts.get(row.operationId) ?? 0) < +cutoff),
        )
        .sort(
          (a, b) =>
            Date.parse(a.updatedAt) - Date.parse(b.updatedAt) ||
            a.operationId.localeCompare(b.operationId),
        )
        .slice(0, limit)
      for (const row of selected) {
        attempts.set(row.operationId, +attemptedAt)
        rows.set(row.operationId, { ...row, updatedAt: attemptedAt.toISOString() })
      }
      return selected.map((row) => row.operationId)
    },
  }
  return { store, rows, candidates }
}

function harness(facts: Partial<EarlyExitComponentFacts> = {}) {
  const { store, rows, candidates } = memoryStore(facts)
  const ends: LicenseEarlyEndCommand[] = []
  const refunds: PartialRefundCommand[] = []
  const settled = new Map<string, PartialRefundReceipt>()
  let now = new Date('2027-06-01T15:00:00.000Z')
  const control = {
    membersDown: false,
    refund: 'ok' as 'ok' | 'pending' | 'down' | 'refused',
    receipt: null as LicenseEarlyEndReceipt | null,
  }
  const exits = createEarlyExits({
    store,
    members: {
      async endLicenseEarly(command) {
        if (control.membersDown)
          throw new OrderDependencyUnavailableError('members', 'Members indisponível.')
        ends.push(command)
        return (
          control.receipt ?? {
            status: 'completed',
            operationId: command.operationId,
            endsAt: command.endsAt,
            sources: [
              {
                id: BASE_SOURCE,
                version: 2,
                role: 'base',
                purchasedStart: '2026-12-01T15:00:00.000Z',
                purchasedEnd: '2027-12-01T15:00:00.000Z',
              },
              {
                id: EXTRA_SOURCE,
                version: 2,
                role: 'extra',
                purchasedStart: '2026-12-01T15:00:00.000Z',
                purchasedEnd: '2027-12-01T15:00:00.000Z',
              },
            ],
          }
        )
      },
    },
    refunds: {
      async request(command) {
        if (control.refund === 'down')
          throw new OrderDependencyUnavailableError('payments', 'Sem resposta.')
        if (control.refund === 'refused')
          throw new PartialRefundRefusedError('A devolução parcial no cartão ainda não tem prova.')
        refunds.push(command)
        const known = settled.get(command.key)
        if (known) return known
        const receipt: PartialRefundReceipt = {
          refund: {
            id: crypto.randomUUID(),
            paymentId: command.paymentId,
            key: command.key,
            amountCents: command.amountCents,
            state: control.refund === 'pending' ? 'pending' : 'succeeded',
            providerStatus: control.refund === 'pending' ? 'EM_PROCESSAMENTO' : 'DEVOLVIDO',
            requestedAt: now.toISOString(),
            completedAt: control.refund === 'pending' ? null : now.toISOString(),
          },
          refundedCents: command.amountCents,
        }
        if (control.refund === 'ok') settled.set(command.key, receipt)
        return receipt
      },
    },
    clock: () => now,
    log: () => {},
  })
  return {
    exits,
    async requestAndCycle(body: unknown, actorId: string) {
      const authority = await syntheticEarlyExitAuthority('early-exit', body, () => now, actorId)
      const accepted = await exits.request(body, actorId, authority)
      await exits.cycle()
      return rows.get(accepted.operationId) ?? accepted
    },
    async overview(body: unknown) {
      return exits.overview(body, await syntheticEarlyExitAuthority('early-exits', body, () => now))
    },
    rows,
    candidates,
    ends,
    refunds,
    control,
    advance(ms: number) {
      now = new Date(now.getTime() + ms)
    },
  }
}

const request = {
  operationId: OPERATION,
  orderId: ORDER,
  componentId: BASE,
  reason: 'A família pediu para sair do plano.',
}

describe('saída antecipada: Members encerra, Payments devolve por componente', () => {
  test('base com extra: uma devolução por componente, liquidada, e repetir não devolve de novo', async () => {
    const h = harness()
    const exit = await h.requestAndCycle(request, EARLY_EXIT_ADMIN)
    expect(h.ends).toEqual([
      {
        operationId: OPERATION,
        orderId: ORDER,
        componentId: BASE,
        endsAt: '2027-06-01T15:00:00.000Z',
      },
    ])
    expect(exit.state).toBe('completed')
    expect(exit.actorId).toBe(EARLY_EXIT_ADMIN)
    // 183 de 365 dias não usados em cada componente, sobre o que cada um pagou.
    expect(exit.lines.map((line) => [line.role, line.refundCents, line.refundState])).toEqual([
      ['base', 159_937, 'succeeded'],
      ['extra', 27_024, 'succeeded'],
    ])
    expect(h.refunds.map((item) => item.key)).toEqual([
      `early-exit:${OPERATION}:${BASE_SOURCE}`,
      `early-exit:${OPERATION}:${EXTRA_SOURCE}`,
    ])
    expect(h.refunds[1]?.reason).toBe(
      'Criança extra anual: saída antecipada, 183 de 365 dias não usados sobre R$ 539,00 pagos.',
    )
    expect(await h.requestAndCycle(request, '70000000-0000-4000-8000-000000000003')).toEqual(exit)
    expect(h.refunds).toHaveLength(2)
    expect(h.ends).toHaveLength(1)
    // Mesma operação com outro componente é outra coisa: recusa.
    const changed = await h
      .requestAndCycle({ ...request, componentId: EXTRA }, EARLY_EXIT_ADMIN)
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(changed).toBeInstanceOf(FamilyOrderConflictError)
  })

  test('Members fora do ar segura a saída; o ciclo retoma depois, sem devolução antes', async () => {
    const h = harness()
    h.control.membersDown = true
    const failed = await h.requestAndCycle(request, EARLY_EXIT_ADMIN)
    expect(failed).toMatchObject({ state: 'requested' })
    expect(h.rows.get(OPERATION)?.state).toBe('requested')
    expect(h.refunds).toHaveLength(0)
    h.control.membersDown = false
    h.advance(3 * 60_000)
    expect(await h.exits.cycle()).toBe(1)
    expect(h.rows.get(OPERATION)?.state).toBe('completed')
  })

  test('devolução sem liquidação fica pendente até a consulta confirmar; recusa vai para a equipe', async () => {
    const h = harness()
    h.control.refund = 'pending'
    const exit = await h.requestAndCycle(request, EARLY_EXIT_ADMIN)
    expect(exit.state).toBe('refunding')
    h.control.refund = 'ok'
    // Antes de 2 minutos parados, o ciclo não toca a saída.
    expect(await h.exits.cycle()).toBe(0)
    h.advance(3 * 60_000)
    await h.exits.cycle()
    expect(h.rows.get(OPERATION)?.state).toBe('completed')

    const card = harness()
    card.control.refund = 'refused'
    const reviewed = await card.requestAndCycle(request, EARLY_EXIT_ADMIN)
    expect(reviewed.state).toBe('needs_review')
    expect(reviewed.lines[0]?.note).toBe('A devolução parcial no cartão ainda não tem prova.')
  })

  test('nada vigente: registrado sem devolução', async () => {
    const h = harness()
    h.control.receipt = {
      status: 'not_active',
      operationId: OPERATION,
      reason: 'Nada vigente deste componente na data da saída.',
    }
    const exit = await h.requestAndCycle(request, EARLY_EXIT_ADMIN)
    expect(exit).toMatchObject({ state: 'not_active', lines: [] })
    expect(h.refunds).toHaveLength(0)
  })

  test('recusas antes de encerrar: mensal, não entregue, já vencido, renovação paga', async () => {
    const refused = async (facts: Partial<EarlyExitComponentFacts>) => {
      const h = harness(facts)
      const error = await h.requestAndCycle(request, EARLY_EXIT_ADMIN).then(
        () => null,
        (e: unknown) => e,
      )
      expect(h.ends).toHaveLength(0)
      return error instanceof Error ? error.message : null
    }
    expect(await refused({ fundingKind: 'recurring' })).toBe(
      'Só o plano de 12 meses e as crianças extras dele têm saída antecipada com devolução.',
    )
    expect(await refused({ period: null })).toBe('Este componente ainda não foi pago e entregue.')
    expect(
      await refused({
        period: { startsAt: '2025-06-01T15:00:00.000Z', endsAt: '2026-06-01T15:00:00.000Z' },
      }),
    ).toBe('O período deste componente já terminou.')
    expect(await refused({ renewalPaid: true })).toBe(
      'A família já pagou a renovação deste plano; trate a renovação antes da saída.',
    )
  })

  test('a visão da família traz a prévia de hoje e some com o componente já encerrado', async () => {
    const h = harness()
    h.candidates.push(
      {
        orderId: ORDER,
        componentId: BASE,
        component: annualBase,
        annualParent: false,
        fundingKind: 'one_time',
        period: { startsAt: '2026-12-01T15:00:00.000Z', endsAt: '2027-12-01T15:00:00.000Z' },
        paymentIds: [PAYMENT],
        paidCents: 319_000,
      },
      {
        orderId: ORDER,
        componentId: EXTRA,
        component: annualExtra,
        annualParent: true,
        fundingKind: 'one_time',
        period: { startsAt: '2026-12-01T15:00:00.000Z', endsAt: '2027-12-01T15:00:00.000Z' },
        paymentIds: [PAYMENT],
        paidCents: 53_900,
      },
    )
    const before = await h.overview({ familyId: FAMILY })
    expect(before.candidates.map((item) => [item.role, item.preview?.refundCents])).toEqual([
      ['base', 159_937],
      ['extra', 27_024],
    ])
    await h.requestAndCycle(request, EARLY_EXIT_ADMIN)
    const after = await h.overview({ familyId: FAMILY })
    expect(after.candidates).toEqual([])
    expect(after.exits).toHaveLength(1)
  })
})

describe('endpoint da equipe', () => {
  const exits = {
    overview: async () => ({ candidates: [], exits: [] }),
    request: async (_body: unknown, actorId: string): Promise<FamilyEarlyExitView> => ({
      ...request,
      familyId: FAMILY,
      actorId,
      endsAt: '2027-06-01T15:00:00.000Z',
      state: 'requested',
      note: null,
      lines: [],
      createdAt: '2027-06-01T15:00:00.000Z',
      updatedAt: '2027-06-01T15:00:00.000Z',
    }),
    resume: async (): Promise<FamilyEarlyExitView> => {
      throw new Error('não usado')
    },
  }
  const call = (action: string, headers: Record<string, string>) =>
    handleEarlyExitAction(
      new Request(`http://funil/api/internal/family-early-exits/${action}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(action === 'early-exit' ? request : { familyId: FAMILY }),
      }),
      action,
      {
        internalToken: 'token-interno-de-teste',
        exits,
        authority: {
          capture: (actor, action, body) =>
            syntheticEarlyExitAuthority(
              action,
              body,
              () => new Date('2027-06-01T15:00:00.000Z'),
              actor.userId,
            ),
        },
      },
    )
  const admin = {
    'x-internal-token': 'token-interno-de-teste',
    'x-auth-user-id': EARLY_EXIT_ADMIN,
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
    'x-auth-regular-session-id': '70000000-0000-4000-8000-000000000002',
    'x-auth-session-expires-at': '2027-06-01T16:00:00.000Z',
  }

  test('só pela borda, só equipe ativa, sem suporte; devolver é da administração', async () => {
    expect((await call('early-exits', { ...admin, 'x-internal-token': 'outro' })).status).toBe(401)
    const { 'x-auth-user-id': _id, ...anonymous } = admin
    expect((await call('early-exits', anonymous)).status).toBe(401)
    expect((await call('early-exits', { ...admin, 'x-auth-user-status': 'blocked' })).status).toBe(
      403,
    )
    expect(
      (await call('early-exit', { ...admin, 'x-auth-impersonator-id': 'suporte' })).status,
    ).toBe(403)
    expect((await call('early-exit', { ...admin, 'x-auth-account-id': FAMILY })).status).toBe(403)
    expect((await call('early-exits', { ...admin, 'x-auth-user-role': 'staff' })).status).toBe(200)
    expect((await call('early-exit', { ...admin, 'x-auth-user-role': 'staff' })).status).toBe(403)
    expect((await call('early-exits', { ...admin, 'x-auth-user-role': 'customer' })).status).toBe(
      403,
    )
    const done = await call('early-exit', admin)
    expect(done.status).toBe(200)
    expect(await done.json()).toMatchObject({ actorId: EARLY_EXIT_ADMIN, state: 'requested' })
    expect(done.headers.get('cache-control')).toBe('private, no-store')
    expect((await call('outra', admin)).status).toBe(404)
  })
})
