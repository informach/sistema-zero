import { expect, test } from 'bun:test'
import { RecordConversionService } from '../../src/application/conversions/record-conversion.service'
import { InMemoryAcquisitionRepository } from '../fakes/acquisitions'
import { InMemoryCampaignRepository } from '../fakes/campaigns'
import { InMemoryReferralRepository, silentLogger } from '../fakes/in-memory'

test('partial-refund event is never acknowledged as an unrelated event when financial source is missing', async () => {
  const repo = new InMemoryReferralRepository()
  const service = new RecordConversionService(
    repo,
    new InMemoryAcquisitionRepository(repo),
    new InMemoryCampaignRepository(repo),
    {
      async getPayment() {
        return null
      },
      async getSubscriptionCreatedAt() {
        return null
      },
      async readPaidHistory() {
        return { offerIds: [], hasFamilyBase: false }
      },
    },
    {
      async getOfferById() {
        return null
      },
    },
    { conversionOfferSlugs: [], bonusAmountCents: 3000, matureHours: 180 },
    silentLogger,
  )
  const result = await service.execute({
    eventName: 'payment.partial_refund_updated',
    deliveryId: crypto.randomUUID(),
    payload: { paymentId: crypto.randomUUID() },
  })
  expect(result.kind).toBe('retryable')
})
