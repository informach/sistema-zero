/** Prova de orquestração; fontes/repositório simulados explicitamente, sem SQL/Auth. */
import { expect, test } from 'bun:test'
import { HubModerationDeliveryReceiptSchema } from '@sistemazero/core/hub-moderation-delivery'
import { ApplyHubModerationDeliveryService } from '../../src/application/learning/apply-hub-moderation-delivery.service'
import { HubModerationDeliveryUnavailableError } from '../../src/domain/learning/hub-moderation-delivery'
import type { InternalDeliveryReadWindow } from '../../src/domain/ports/learning-event-delivery-lifecycle.port'
import { hubModerationDeliveryFixture } from '../fakes/hub-moderation-delivery-fixture'

test('relógio observado durante a fonte não pode recuar entre as duas RPCs', async () => {
  const base = Date.parse('2027-01-01T12:00:00.000Z')
  let time = base,
    applied = 0
  const clock = () => new Date(time),
    f = hubModerationDeliveryFixture(false, false, clock),
    service = new ApplyHubModerationDeliveryService({
      clock,
      source: {
        read: async () => {
          time = base + 100
          return f.source
        },
      },
      lifecycle: {
        read: async () => {
          time = base + 50
          return f.lifecycle
        },
      },
      repository: {
        accepted: async () => null,
        apply: async (scope) => {
          scope.assertCurrent()
          applied++
          return HubModerationDeliveryReceiptSchema.parse({
            purpose: 'hub_moderation_delivery_receipt_v1',
            request: f.request,
            sourceHash: f.source.sourceHash,
            decisionId: f.source.decisionId,
            subject: f.source.effect.subject,
            state: 'applied',
            completedAt: clock().toISOString(),
          })
        },
      },
    }),
    error = await service.execute(f.request).then(
      () => null,
      (error: unknown) => error,
    )
  expect(error).toBeInstanceOf(HubModerationDeliveryUnavailableError)
  expect(applied).toBe(0)
})
test('observação no lookup do recibo também pertence à janela original compartilhada', async () => {
  const base = Date.parse('2027-01-01T12:00:00.000Z')
  let time = base,
    applied = 0
  const clock = () => new Date(time),
    f = hubModerationDeliveryFixture(false, false, clock),
    service = new ApplyHubModerationDeliveryService({
      clock,
      source: { read: async () => f.source },
      lifecycle: { read: async () => f.lifecycle },
      repository: {
        accepted: async (_request, window?: InternalDeliveryReadWindow) => {
          time = base + 100
          window?.clock?.()
          queueMicrotask(() => {
            time = base + 50
          })
          return null
        },
        apply: async (scope) => {
          scope.assertCurrent()
          applied++
          return HubModerationDeliveryReceiptSchema.parse({
            purpose: 'hub_moderation_delivery_receipt_v1',
            request: f.request,
            sourceHash: f.source.sourceHash,
            decisionId: f.source.decisionId,
            subject: f.source.effect.subject,
            state: 'applied',
            completedAt: clock().toISOString(),
          })
        },
      },
    }),
    error = await service.execute(f.request).then(
      () => null,
      (error: unknown) => error,
    )
  expect(error).toBeInstanceOf(HubModerationDeliveryUnavailableError)
  expect(applied).toBe(0)
})
