/**
 * Decisão 5: o estorno que muda o acesso avisa pelo caminho de sempre da revogação (o mesmo da
 * matrícula revogada): o cache das criações esquece as contas e o Multiplayer reconfere as salas
 * delas na hora (`onToolOwnershipInvalidated` → aviso `access_ended` no composition-root).
 */
import { afterEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  PurchaseRefundCommand,
  PurchaseRefundReceipt,
} from '@sistemazero/core/commerce/family-order'
import { FulfillPurchasedComponentsService } from '../../src/application/commerce/fulfill-purchased-components.service'
import {
  onToolOwnershipInvalidated,
  resetToolOwnershipCacheForTests,
} from '../../src/application/creations/tool-ownership-cache'
import type { PurchaseFulfillment } from '../../src/domain/ports/purchase-fulfillment.port'

const unexpected = async () => {
  throw new Error('Efeito inesperado')
}

function service(receipt: (command: PurchaseRefundCommand) => PurchaseRefundReceipt) {
  const calls: PurchaseRefundCommand[] = []
  const purchases: PurchaseFulfillment = {
    fulfill: unexpected,
    selectProfiles: unexpected,
    endSubscription: unexpected,
    endLicenseEarly: unexpected,
    refundPurchase: async (command) => {
      calls.push(command)
      return receipt(command)
    },
  }
  return {
    calls,
    service: new FulfillPurchasedComponentsService({ purchases, clock: () => new Date() }),
  }
}

const command = (): PurchaseRefundCommand => ({
  operationId: randomUUID(),
  orderId: randomUUID(),
  componentId: randomUUID(),
  fulfillmentOperationId: randomUUID(),
  period: { startsAt: '2027-01-01T00:00:00.000Z', endsAt: '2027-02-01T00:00:00.000Z' },
  notifyAccountIds: [randomUUID()],
})

afterEach(() => resetToolOwnershipCacheForTests())

describe('estorno: aviso da revogação', () => {
  test('comando fora do contrato não chega ao repositório', async () => {
    const { calls, service: target } = service((cmd) => ({
      status: 'not_delivered',
      operationId: cmd.operationId,
    }))
    const bad = { ...command(), notifyAccountIds: ['nao-e-uuid'] }
    await expect(target.refundPurchase(bad)).rejects.toThrow()
    expect(calls).toHaveLength(0)
  })

  for (const receipt of [
    (cmd: PurchaseRefundCommand): PurchaseRefundReceipt => ({
      status: 'not_delivered',
      operationId: cmd.operationId,
    }),
    (cmd: PurchaseRefundCommand): PurchaseRefundReceipt => ({
      status: 'needs_review',
      operationId: cmd.operationId,
      reason: 'Ciclo pago depois.',
    }),
    (cmd: PurchaseRefundCommand): PurchaseRefundReceipt => ({
      status: 'completed',
      operationId: cmd.operationId,
      effect: 'unchanged',
      source: { kind: 'purchase', id: randomUUID(), version: 2 },
    }),
  ])
    test(`nada mudou (${receipt(command()).status}): ninguém é avisado`, async () => {
      const heard: string[][] = []
      onToolOwnershipInvalidated((ids) => heard.push([...ids]))
      const { service: target } = service(receipt)
      await target.refundPurchase(command())
      expect(heard).toEqual([])
    })

  for (const effect of ['revoked', 'cut'] as const)
    test(`acesso ${effect === 'revoked' ? 'revogado' : 'cortado'}: as contas do pedido são avisadas`, async () => {
      const heard: string[][] = []
      onToolOwnershipInvalidated((ids) => heard.push([...ids]))
      const { service: target } = service((cmd) => ({
        status: 'completed',
        operationId: cmd.operationId,
        effect,
        source: { kind: 'purchase', id: randomUUID(), version: 2 },
      }))
      const sent = command()
      await target.refundPurchase(sent)
      expect(heard).toEqual([sent.notifyAccountIds])
    })
})
