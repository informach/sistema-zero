import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { PartialRefundCommand } from '@sistemazero/core/commerce/family-order'
import type { LiveGroupWithdrawalResult } from '@sistemazero/core/live'
import {
  FamilyOrderConflictError,
  FamilyOrderNotFoundError,
  OrderDependencyUnavailableError,
  PartialRefundRefusedError,
} from '../../src/server/family-order/ports'
import {
  createWorkshopWithdrawals,
  type WorkshopGroupPurchase,
  type WorkshopWithdrawalRecord,
  type WorkshopWithdrawalStore,
} from '../../src/server/family-order/workshop-withdrawal'
import { syntheticFamilyAccountAuthority } from '../fixtures/family-account-authority'

// A desistência da turma exclusiva em até 7 dias (CDC, art. 49): o Members libera, o Payments devolve.
const conta = randomUUID()
const turma = randomUUID()
const pagamento = randomUUID()

function memoria(
  purchase: WorkshopGroupPurchase | null,
  pagos = [{ paymentId: pagamento as string | null, amountCents: 79_800 }],
) {
  const rows = new Map<
    string,
    WorkshopWithdrawalRecord & { lease: number; retryAt: number | null }
  >()
  const store: WorkshopWithdrawalStore = {
    async groupPurchase(accountId, cohortId) {
      return accountId === conta && cohortId === turma ? purchase : null
    },
    async begin(input, now) {
      const existing = [...rows.values()].find(
        (row) => row.orderId === input.orderId && row.componentId === input.componentId,
      )
      if (existing) return structuredClone(existing)
      const record = {
        ...input,
        state: 'requested' as const,
        withdrawnAt: null,
        lines: [],
        note: null,
        attempts: 0,
        lease: 0,
        retryAt: now.getTime(),
      }
      rows.set(input.operationId, record)
      return structuredClone(record)
    },
    async claim(operationId, now, leaseMs) {
      const row = rows.get(operationId)
      if (!row || !['requested', 'refunding'].includes(row.state) || row.lease > now.getTime())
        return null
      row.lease = now.getTime() + leaseMs
      return structuredClone(row)
    },
    async save(record, _now, retryAt) {
      rows.set(record.operationId, {
        ...structuredClone(record),
        lease: 0,
        retryAt: retryAt?.getTime() ?? null,
      })
    },
    async discard(operationId) {
      rows.delete(operationId)
    },
    async payments() {
      return pagos
    },
    async due(now) {
      return [...rows.values()]
        .filter(
          (row) =>
            ['requested', 'refunding'].includes(row.state) &&
            row.retryAt !== null &&
            row.retryAt <= now.getTime(),
        )
        .map((row) => row.operationId)
    },
  }
  return { store, rows }
}

function montar(
  opcoes: {
    purchase?: WorkshopGroupPurchase | null
    members?: () => Promise<LiveGroupWithdrawalResult>
    refund?: (command: PartialRefundCommand) => Promise<'succeeded' | 'pending'>
    pagos?: { paymentId: string | null; amountCents: number }[]
  } = {},
) {
  const relogio = { now: new Date('2026-11-10T09:00:00.000Z') }
  const purchase =
    opcoes.purchase === undefined
      ? {
          orderId: randomUUID(),
          componentId: randomUUID(),
          familyId: randomUUID(),
          groupBookingId: randomUUID(),
          funded: true,
        }
      : opcoes.purchase
  const { store, rows } = memoria(purchase, opcoes.pagos)
  const pedidos: PartialRefundCommand[] = []
  const membros: unknown[] = []
  const service = createWorkshopWithdrawals({
    store,
    members: {
      async withdraw(cohortId, command) {
        membros.push({ cohortId, ...command })
        return opcoes.members
          ? opcoes.members()
          : {
              kind: 'withdrawn',
              groupBookingId: command.groupBookingId,
              withdrawnAt: relogio.now.toISOString(),
            }
      },
    },
    refunds: {
      async request(command) {
        pedidos.push(command)
        const state = opcoes.refund ? await opcoes.refund(command) : 'succeeded'
        return {
          refund: {
            id: randomUUID(),
            paymentId: command.paymentId,
            key: command.key,
            amountCents: command.amountCents,
            state,
            providerStatus: null,
            requestedAt: relogio.now.toISOString(),
            completedAt: state === 'succeeded' ? relogio.now.toISOString() : null,
          },
          refundedCents: state === 'succeeded' ? command.amountCents : 0,
        }
      },
    },
    clock: () => relogio.now,
    enabled: true,
  })
  const desistir = async (body: unknown = { cohortId: turma }) =>
    service.withdrawForAccount(
      conta,
      body,
      await syntheticFamilyAccountAuthority(
        'workshop-group-withdraw',
        conta,
        body,
        () => relogio.now,
      ),
    )
  return { service, rows, pedidos, membros, relogio, purchase, desistir }
}

const falha = (operation: Promise<unknown>) =>
  operation.then(
    () => null,
    (error: unknown) => error,
  )

describe('desistência da turma exclusiva no funil', () => {
  test('o Members libera e o Payments devolve o valor inteiro, uma chave por pagamento', async () => {
    const f = montar()
    const view = await f.desistir()
    expect(view).toEqual({
      cohortId: turma,
      state: 'refunded',
      withdrawnAt: '2026-11-10T09:00:00.000Z',
      totalCents: 79_800,
      refundedCents: 79_800,
      note: null,
    })
    expect(f.membros).toEqual([
      {
        cohortId: turma,
        groupBookingId: f.purchase?.groupBookingId,
        orderId: f.purchase?.orderId,
        componentId: f.purchase?.componentId,
      },
    ])
    expect(f.pedidos).toHaveLength(1)
    expect(f.pedidos[0]).toMatchObject({ paymentId: pagamento, amountCents: 79_800 })
    expect(f.pedidos[0]?.key).toStartWith('workshop-withdrawal:')
    // Repetir não devolve de novo.
    expect((await f.desistir()).state).toBe('refunded')
    expect(f.pedidos).toHaveLength(1)
  })

  test('a recusa do Members (prazo, turma começada) não deixa operação nem dinheiro', async () => {
    const f = montar({
      members: async () => ({
        kind: 'refused',
        reason: 'O prazo de 7 dias para desistir já passou: fale com o atendimento.',
      }),
    })
    const error = await falha(f.desistir())
    expect(error).toBeInstanceOf(FamilyOrderConflictError)
    expect((error as Error).message).toBe(
      'O prazo de 7 dias para desistir já passou: fale com o atendimento.',
    )
    expect(f.rows.size).toBe(0)
    expect(f.pedidos).toHaveLength(0)
  })

  test('sem compra, sem pagamento confirmado ou com o corpo trocado, nada acontece', async () => {
    expect(await falha(montar({ purchase: null }).desistir())).toBeInstanceOf(
      FamilyOrderNotFoundError,
    )
    const naoPago = montar({
      purchase: {
        orderId: randomUUID(),
        componentId: randomUUID(),
        familyId: randomUUID(),
        groupBookingId: randomUUID(),
        funded: false,
      },
    })
    expect(await falha(naoPago.desistir())).toBeInstanceOf(FamilyOrderConflictError)
    expect(naoPago.membros).toHaveLength(0)
  })

  test('Payments pendente ou fora: a fila retoma com a MESMA chave até o provedor confirmar', async () => {
    let estado: 'pending' | 'succeeded' | 'fora' = 'fora'
    const f = montar({
      refund: async () => {
        if (estado === 'fora')
          throw new OrderDependencyUnavailableError('payments', 'Devolução ainda sem resposta.')
        return estado
      },
    })
    expect((await f.desistir()).state).toBe('refunding')
    estado = 'pending'
    f.relogio.now = new Date(f.relogio.now.getTime() + 6 * 60_000)
    expect(await f.service.cycle()).toBe(1)
    expect([...f.rows.values()][0]?.state).toBe('refunding')
    estado = 'succeeded'
    f.relogio.now = new Date(f.relogio.now.getTime() + 6 * 60_000)
    await f.service.cycle()
    expect([...f.rows.values()][0]?.state).toBe('refunded')
    expect(new Set(f.pedidos.map((pedido) => pedido.key)).size).toBe(1)
    // O Members liberou uma vez só.
    expect(f.membros).toHaveLength(1)
  })

  test('devolução recusada ou pagamento sem id vão para a equipe', async () => {
    const recusada = montar({
      refund: async () => {
        throw new PartialRefundRefusedError('Cartão sem estorno disponível.')
      },
    })
    expect(await recusada.desistir()).toMatchObject({
      state: 'review',
      note: 'Cartão sem estorno disponível.',
    })
    const semId = montar({ pagos: [{ paymentId: null, amountCents: 79_800 }] })
    expect((await semId.desistir()).state).toBe('review')
    expect(semId.pedidos).toHaveLength(0)
  })
})
