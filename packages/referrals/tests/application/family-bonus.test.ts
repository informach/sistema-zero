import { describe, expect, test } from 'bun:test'
import { familyBonusBasisMetadata } from '@sistemazero/core/referrals'
import { AcquisitionMaintenanceService } from '../../src/application/acquisitions/acquisition-maintenance.service'
import { RecordConversionService } from '../../src/application/conversions/record-conversion.service'
import { familyBaseBonusCents } from '../../src/domain/family-bonus'
import type { OfferSnapshot, PaymentSnapshot } from '../../src/domain/ports/clients.port'
import { InMemoryAcquisitionRepository } from '../fakes/acquisitions'
import { InMemoryCampaignRepository } from '../fakes/campaigns'
import { InMemoryReferralRepository, silentLogger } from '../fakes/in-memory'

const DAY = 86_400_000
const PAID_AT = new Date('2026-12-10T12:00:00.000Z')
const DEFAULTS = { amounts: { monthly: 3000, annual: 8000 }, legacyCents: 3000, windowDays: 45 }
const COMMUNITY: OfferSnapshot = {
  id: '0ffe0000-0000-4000-8000-0000000000c0',
  slug: 'comunidade-dos-criadores-mensal',
  name: 'Comunidade',
  billingIntervalMonths: 1,
  audience: 'kids',
}
const FAMILY: OfferSnapshot = {
  id: '0ffe0000-0000-4000-8000-0000000000f1',
  slug: 'pacote-familia-mensal',
  name: 'Pacote da família',
  billingIntervalMonths: 1,
  audience: 'kids',
}

function setup() {
  const repo = new InMemoryReferralRepository()
  const acquisitions = new InMemoryAcquisitionRepository(repo)
  const payments = new Map<string, PaymentSnapshot>()
  const offers = new Map<string, OfferSnapshot>([
    [COMMUNITY.id, COMMUNITY],
    [FAMILY.id, FAMILY],
  ])
  const catalog = { getOfferById: async (id: string) => offers.get(id) ?? null }
  const maintenance = new AcquisitionMaintenanceService(
    acquisitions,
    catalog,
    {
      defaults: DEFAULTS,
      repairWindowDays: 3650,
      batchSize: 2,
      conversionOfferSlugs: [COMMUNITY.slug],
    },
    silentLogger,
    () => PAID_AT,
  )
  const service = new RecordConversionService(
    repo,
    acquisitions,
    new InMemoryCampaignRepository(repo),
    {
      getPayment: async (id) => payments.get(id) ?? null,
      getSubscriptionCreatedAt: async () => new Date(PAID_AT.getTime() - 60_000),
      listPaidOfferIds: async () => [],
    },
    catalog,
    {
      conversionOfferSlugs: [COMMUNITY.slug],
      bonusAmountCents: 3000,
      bonusAmounts: DEFAULTS.amounts,
      bonusWindowDays: 45,
      matureHours: 180,
    },
    silentLogger,
    maintenance,
  )
  const payFamily = (
    id: string,
    basis: { listPriceCents: number; eligiblePaidCents: number; cycleMonths: 1 | 12 },
    email = 'paula@example.com',
  ) => {
    payments.set(id, {
      id,
      status: 'PAID',
      amountInCents: BigInt(basis.eligiblePaidCents),
      paidAt: PAID_AT,
      customer: { email },
      // O pedido familiar não grava `offerId` (o Fiscal emite por ele): a oferta vem da base.
      metadata: {
        familyOrderId: '0ffe0000-0000-4000-8000-00000000aaaa',
        chargeId: '0ffe0000-0000-4000-8000-00000000bbbb',
        ...familyBonusBasisMetadata({ offerId: FAMILY.id, ...basis }),
      },
      subscriptionId: `sub-${id}`,
    })
    return service.execute({
      deliveryId: `d-${id}`,
      eventName: 'payment.paid',
      payload: { paymentId: id },
    })
  }
  return { repo, acquisitions, payFamily }
}

async function ambassadorGift(repo: InMemoryReferralRepository, email = 'paula@example.com') {
  const created = await repo.createAmbassadorWithCode({
    name: 'Vó Cida',
    email: 'cida@example.com',
    pageToken: 'c'.repeat(43),
    code: 'cida-x7k2',
  })
  if (created.kind !== 'created') throw new Error('seed')
  const { redemption } = await repo.insertRedemption({
    audience: 'kids',
    codeId: created.code.id,
    email,
    name: 'Paula',
    phone: null,
  })
  const at = new Date(PAID_AT.getTime() - 10 * DAY)
  await repo.markRedemptionGranted(redemption.id, at)
  const stored = repo.redemptions.find((r) => r.id === redemption.id)
  if (!stored) throw new Error('seed')
  stored.createdAt = at
  stored.completedAt = at
  stored.bonusAmounts = DEFAULTS.amounts
  return created
}

describe('proposta Família: bônus do embaixador proporcional ao dinheiro elegível da base', () => {
  test('base mensal paga inteira rende o bônus revisto da tabela familiar', async () => {
    const ctx = setup()
    const seller = await ambassadorGift(ctx.repo)
    expect(
      (
        await ctx.payFamily('pay-1', {
          listPriceCents: 29700,
          eligiblePaidCents: 29700,
          cycleMonths: 1,
        })
      ).kind,
    ).toBe('ok')
    expect(ctx.repo.conversions).toHaveLength(1)
    expect(ctx.repo.conversions[0]).toMatchObject({
      ambassadorId: seller.ambassador.id,
      offerSlug: FAMILY.slug,
      status: 'pending',
      bonusCents: 9000,
    })
    expect(ctx.acquisitions.items.find((a) => a.paymentId === 'pay-1')).toMatchObject({
      kind: 'subscription',
      offerId: FAMILY.id,
    })
  })

  test('crédito do avulso abate a base: o bônus acompanha só o dinheiro novo', async () => {
    const ctx = setup()
    await ambassadorGift(ctx.repo)
    await ctx.payFamily('pay-1', {
      listPriceCents: 29700,
      eligiblePaidCents: 10000,
      cycleMonths: 1,
    })
    expect(ctx.repo.conversions[0]?.bonusCents).toBe(3030)
  })

  test('anual usa o bônus anual da tabela familiar', async () => {
    const ctx = setup()
    await ambassadorGift(ctx.repo)
    await ctx.payFamily('pay-1', {
      listPriceCents: 319000,
      eligiblePaidCents: 319000,
      cycleMonths: 12,
    })
    expect(ctx.repo.conversions[0]?.bonusCents).toBe(26000)
  })

  test('autoindicação não rende bônus, e a renovação não converte de novo', async () => {
    const self = setup()
    await ambassadorGift(self.repo, 'cida@example.com')
    await self.payFamily(
      'pay-1',
      { listPriceCents: 29700, eligiblePaidCents: 29700, cycleMonths: 1 },
      'cida@example.com',
    )
    expect(self.repo.conversions[0]).toMatchObject({ status: 'self_blocked', bonusCents: 0 })

    const renew = setup()
    await ambassadorGift(renew.repo)
    await renew.payFamily('pay-1', {
      listPriceCents: 29700,
      eligiblePaidCents: 29700,
      cycleMonths: 1,
    })
    await renew.payFamily('pay-2', {
      listPriceCents: 29700,
      eligiblePaidCents: 29700,
      cycleMonths: 1,
    })
    expect(renew.repo.conversions).toHaveLength(1)
  })

  test('campanha e acordo fixo antigo também escalam pelo dinheiro elegível', () => {
    const basis = {
      offerId: FAMILY.id,
      listPriceCents: 29700,
      eligiblePaidCents: 14850,
      cycleMonths: 1 as const,
    }
    expect(
      familyBaseBonusCents(
        { monthlyCents: 5000, annualCents: 12000, fixedCents: null },
        true,
        basis,
      ),
    ).toBe(2500)
    expect(
      familyBaseBonusCents(
        { monthlyCents: 3000, annualCents: 8000, fixedCents: null },
        false,
        basis,
      ),
    ).toBe(4500)
    expect(
      familyBaseBonusCents(
        { monthlyCents: null, annualCents: null, fixedCents: 3000 },
        false,
        basis,
      ),
    ).toBe(1500)
  })
})
