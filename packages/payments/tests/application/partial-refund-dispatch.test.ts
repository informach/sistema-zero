import { expect, test } from 'bun:test'
import { PARTIAL_REFUND_UPDATED_EVENT } from '@sistemazero/core/commerce/family-refund-attribution'
import { registerPaymentEventHandlers } from '../../src/application/event-handlers/payment-event-handlers'
import type { OutboxMessage } from '../../src/domain/ports/outbox.port'
import { InProcessEventPublisher } from '../../src/infrastructure/events/in-process-event-publisher'
import {
  InMemoryConsumerRepository,
  InMemoryWebhookDeliveryRepository,
  silentLogger,
} from '../fakes/in-memory'

test('FAM38: duas parciais e suas transições chegam; mesmo outbox é idempotente', async () => {
  const consumers = new InMemoryConsumerRepository().add({
    id: 'referrals',
    name: 'Referrals',
    hmacSecret: 'test-only-referral-secret',
    allowedCidrs: [],
    isActive: true,
    webhookUrl: 'https://referrals.invalid',
    subscribedEvents: [PARTIAL_REFUND_UPDATED_EVENT],
  })
  const deliveries = new InMemoryWebhookDeliveryRepository(),
    publisher = new InProcessEventPublisher(silentLogger)
  registerPaymentEventHandlers(publisher, deliveries, consumers, silentLogger)
  const messages: OutboxMessage[] = [
    'a-executing',
    'a-succeeded',
    'b-executing',
    'b-succeeded',
  ].map((id) => ({
    id,
    aggregateId: 'same-payment',
    eventName: PARTIAL_REFUND_UPDATED_EVENT,
    payload: { consumerId: 'actual-owner', paymentId: 'same-payment', partialRefundId: id[0] },
    attemptCount: 0,
    createdAt: new Date(),
  }))
  for (const message of [...messages, ...messages]) await publisher.publish(message)
  expect(deliveries.enqueued.filter((item) => item.consumerId === 'referrals')).toHaveLength(4)
  expect(deliveries.enqueued.filter((item) => item.consumerId === 'actual-owner')).toHaveLength(4)
  expect(new Set(deliveries.enqueued.map((item) => item.eventName))).toEqual(
    new Set([PARTIAL_REFUND_UPDATED_EVENT]),
  )
})

test('FAM38: indisponibilidade dos inscritos não confirma publicação nem vira lista vazia', async () => {
  const publisher = new InProcessEventPublisher(silentLogger),
    deliveries = new InMemoryWebhookDeliveryRepository()
  registerPaymentEventHandlers(
    publisher,
    deliveries,
    {
      async findSubscribers() {
        throw new Error('Subscriber lookup unavailable')
      },
      async findById() {
        return null
      },
    },
    silentLogger,
  )
  const outcome = await publisher
    .publish({
      id: 'partial-event',
      aggregateId: 'payment',
      eventName: PARTIAL_REFUND_UPDATED_EVENT,
      payload: { consumerId: 'actual-owner' },
      attemptCount: 0,
      createdAt: new Date(),
    })
    .then(
      () => null,
      (error: unknown) => error,
    )
  expect(outcome).toBeInstanceOf(Error)
  expect(deliveries.enqueued).toEqual([])
})
