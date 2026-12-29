import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessGrant } from '@sistemazero/core/access-rights'
import type { ComponentFulfillmentCommand } from '@sistemazero/core/commerce/family-order'
import {
  familyGraceAccessEnd,
  PurchasedOfferComponentSchema,
} from '@sistemazero/core/family-commerce'
import {
  type ExistingFamilyBase,
  paidEndRevisionGrants,
  purchaseDeliveryPlan,
  purchaseSourceId,
  purchaseSourceTerm,
  type RenewedFamilyBase,
  renewalReview,
} from '../../src/domain/commerce/purchase-delivery'

/**
 * Proposta Família: a criança extra comprada depois "entra no contrato da sua base e termina na
 * mesma data". A entrega copia os recursos da base vigente, sem acordo próprio.
 */
const familyId = randomUUID()
const baseId = randomUUID()
const start = '2026-12-15T12:00:00.000Z'
const end = '2027-01-01T12:05:00.000Z'

function extra(additionalProfiles = 1) {
  return PurchasedOfferComponentSchema.parse({
    id: randomUUID(),
    description: 'Criança extra mensal',
    grossCents: 4990,
    discountCents: 2738,
    netCents: 2252,
    sourceOffer: {
      productId: randomUUID(),
      offerId: randomUUID(),
      offerRevision: 1,
      termsVersion: 'termos-familia-v2',
      termsSha256: 'c'.repeat(64),
      acceptanceRecordRef: randomUUID(),
      acceptedAt: start,
    },
    delivery: {
      kind: 'family_profile_extension',
      parent: { kind: 'existing_family_license', licenseId: baseId, expectedLicenseVersion: 2 },
      additionalProfiles,
      allocation: { kind: 'pending_selection' },
    },
    acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
    duration: {
      kind: 'co_termed',
      parentComponentId: baseId,
      parentContractVersion: 2,
      endsAt: end,
    },
    occurrencePriceAllocations: [],
    billingAgreementRef: null,
    autoRenew: false,
    guaranteeDays: 7,
    refundPolicyVersion: 'refund-v1',
    profileAllocationPolicyVersion: 'allocation-v1',
    fulfillmentPolicyVersion: 'fulfillment-v1',
  })
}

function command(item = extra()): ComponentFulfillmentCommand {
  return {
    operationId: randomUUID(),
    orderId: randomUUID(),
    componentId: item.id,
    generation: 1,
    snapshotSha256: 'd'.repeat(64),
    component: item,
    parentComponent: null,
    beneficiary: { kind: 'family', familyId },
    fundedAt: start,
    period: { startsAt: start, endsAt: end },
  }
}

const base: ExistingFamilyBase = {
  source: { version: 2, state: 'confirmed', beneficiaryKind: 'family', beneficiaryId: familyId },
  period: { startsAt: '2026-12-01T12:05:00.000Z', endsAt: end },
  grants: [
    {
      resource: { kind: 'digital_catalog', audience: 'family' },
      actions: ['start', 'read'],
      startsAt: '2026-12-01T12:05:00.000Z',
      endsAt: end,
    },
    {
      resource: { kind: 'digital_catalog', audience: 'family' },
      actions: ['read', 'start'],
      startsAt: '2026-11-01T12:05:00.000Z',
      endsAt: end,
    },
    // Já encerrada antes do início da extra: não passa adiante.
    {
      resource: { kind: 'journey', audience: 'kids' },
      actions: ['start'],
      startsAt: '2026-11-01T12:05:00.000Z',
      endsAt: '2026-12-10T12:00:00.000Z',
    },
  ],
  extraProfiles: 0,
}

describe('proposta Família: criança extra numa base vigente', () => {
  test('copia os recursos da base até o fim pago dela e liga o período à base', () => {
    const delivered = command()
    const plan = purchaseDeliveryPlan(delivered, base)
    if (plan.status !== 'ready') throw new Error(`Plano não pronto: ${JSON.stringify(plan)}`)
    expect(plan.capacity).toBe(1)
    expect(plan.source.id).toBe(purchaseSourceId(delivered.orderId, delivered.componentId))
    expect(
      plan.grants.map((grant) => [grant.resource, grant.actions, grant.startsAt, grant.endsAt]),
    ).toEqual([[{ kind: 'digital_catalog', audience: 'family' }, ['read', 'start'], start, end]])
    expect(purchaseSourceTerm(delivered, plan.source.id)).toEqual({
      sourceId: plan.source.id,
      periodStartsAt: start,
      periodEndsAt: end,
      pricingMode: 'one_time',
      baseSourceId: baseId,
      additionalProfiles: 1,
    })
  })

  test.each([
    ['sem a base', undefined, 'A base desta criança extra não foi encontrada.'],
    [
      'base revogada',
      {
        ...base,
        source: { ...(base.source as NonNullable<ExistingFamilyBase['source']>), state: 'revoked' },
      },
      'O plano da família mudou desde a cotação; a entrega precisa de revisão.',
    ],
    [
      'base renovada depois da cotação',
      {
        ...base,
        source: { ...(base.source as NonNullable<ExistingFamilyBase['source']>), version: 3 },
      },
      'O plano da família mudou desde a cotação; a entrega precisa de revisão.',
    ],
    [
      'base de outra família',
      {
        ...base,
        source: {
          ...(base.source as NonNullable<ExistingFamilyBase['source']>),
          beneficiaryId: randomUUID(),
        },
      },
      'A base desta criança extra é de outra família.',
    ],
    [
      'período sem linha',
      { ...base, period: null },
      'A criança extra não termina junto com o período atual da base.',
    ],
    [
      'outro término',
      {
        ...base,
        period: { startsAt: '2026-12-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' },
      },
      'A criança extra não termina junto com o período atual da base.',
    ],
    [
      'teto de extras',
      { ...base, extraProfiles: 3 },
      'A família já tem o máximo de crianças extras neste período.',
    ],
    [
      'base sem recursos',
      { ...base, grants: [] },
      'O plano principal do perfil extra não concede recursos.',
    ],
  ] as const)('%s vai para revisão', (_, existing, reason) => {
    expect(
      purchaseDeliveryPlan(command(), existing as ExistingFamilyBase | undefined),
    ).toMatchObject({
      status: 'needs_review',
      reason,
    })
  })
})

describe('MP-13 (Passo 2): a extra da base encerrada a pedido', () => {
  const ended = { baseSubscriptionEnded: true }
  const versioned = (version: number): ExistingFamilyBase => ({
    ...base,
    source: { ...(base.source as NonNullable<ExistingFamilyBase['source']>), version },
  })
  test('a versão de agora pode ser posterior à cotada (o encerramento subiu a versão)', () => {
    expect(purchaseDeliveryPlan(command(), versioned(3), ended).status).toBe('ready')
    expect(purchaseDeliveryPlan(command(), versioned(2), ended).status).toBe('ready')
  })
  test('nunca anterior à cotada, nem base revogada ou de outra família', () => {
    expect(purchaseDeliveryPlan(command(), versioned(1), ended)).toMatchObject({
      status: 'needs_review',
    })
    expect(
      purchaseDeliveryPlan(
        command(),
        {
          ...base,
          source: {
            ...(base.source as NonNullable<ExistingFamilyBase['source']>),
            version: 3,
            state: 'revoked',
          },
        },
        ended,
      ),
    ).toMatchObject({ status: 'needs_review' })
    expect(
      purchaseDeliveryPlan(
        command(),
        {
          ...base,
          source: {
            ...(base.source as NonNullable<ExistingFamilyBase['source']>),
            version: 3,
            beneficiaryId: randomUUID(),
          },
        },
        ended,
      ),
    ).toMatchObject({ status: 'needs_review' })
  })
  test('sem a marca, a versão posterior continua indo para revisão', () => {
    expect(purchaseDeliveryPlan(command(), versioned(3))).toMatchObject({
      status: 'needs_review',
    })
  })
})

describe('proposta Família: carência de 7 dias após o fim pago', () => {
  const grace = '2027-01-08T12:05:00.000Z'

  test('a criança extra acompanha a carência da base cobrada por ciclo, nunca além dela', () => {
    const inGrace = {
      ...base,
      grants: [{ ...base.grants[0], endsAt: '2027-03-01T12:05:00.000Z' }],
    } as ExistingFamilyBase
    const plan = purchaseDeliveryPlan(command(), inGrace)
    if (plan.status !== 'ready') throw new Error(`Plano não pronto: ${JSON.stringify(plan)}`)
    expect(plan.grants.map((grant) => grant.endsAt)).toEqual([grace])
  })

  test('a base cobrada por ciclo dá acesso até o fim pago mais 7 dias; o período pago não muda', () => {
    const item = PurchasedOfferComponentSchema.parse({
      ...extra(),
      description: 'Assinatura familiar mensal',
      grossCents: 29700,
      discountCents: 0,
      netCents: 29700,
      delivery: {
        kind: 'resource_access',
        resources: [
          { kind: 'digital_catalog', audience: 'family' },
          { kind: 'journey', audience: 'kids' },
        ],
        actions: ['read', 'start'],
        profileCapacity: 2,
      },
      duration: { kind: 'billing_cycle', intervalMonths: 1 },
      billingAgreementRef: randomUUID(),
      autoRenew: true,
    })
    const delivered = { ...command(item), period: { startsAt: start, endsAt: end } }
    const plan = purchaseDeliveryPlan(delivered)
    if (plan.status !== 'ready') throw new Error(`Plano não pronto: ${JSON.stringify(plan)}`)
    expect(plan.grants.map((grant) => grant.endsAt)).toEqual([grace, grace])
    expect(purchaseSourceTerm(delivered, plan.source.id)).toMatchObject({
      periodEndsAt: end,
      pricingMode: 'subscription',
    })
  })
})

describe('proposta Família: cancelar o mensal a pedido, acesso até o fim pago', () => {
  const sourceId = randomUUID()
  const familyId = randomUUID()
  const paidEnd = '2027-01-01T12:05:00.000Z'
  const grant = (patch: Partial<AccessGrant>): AccessGrant => ({
    id: randomUUID(),
    beneficiary: { kind: 'family', familyId },
    source: { kind: 'purchase', id: sourceId, version: 3 },
    resource: { kind: 'journey', audience: 'kids' },
    actions: ['read', 'start'],
    startsAt: '2026-11-01T12:05:00.000Z',
    endsAt: familyGraceAccessEnd(paidEnd),
    policyVersion: 'family-purchase-fulfillment-v1',
    status: 'active',
    ...patch,
  })

  test('a carência sai: cada concessão termina no fim pago, na versão seguinte e com id novo', () => {
    const before = [grant({}), grant({ endsAt: '2026-12-20T12:00:00.000Z' })]
    const revised = paidEndRevisionGrants({ id: sourceId, version: 3 }, before, paidEnd)
    expect(revised?.map((item) => item.endsAt)).toEqual([paidEnd, '2026-12-20T12:00:00.000Z'])
    expect(revised?.every((item) => item.source.version === 4)).toBe(true)
    expect(revised?.some((item) => before.some((old) => old.id === item.id))).toBe(false)
  })

  test('nada muda quando já terminava no fim pago; concessão que começaria depois sai', () => {
    expect(
      paidEndRevisionGrants({ id: sourceId, version: 3 }, [grant({ endsAt: paidEnd })], paidEnd),
    ).toBeNull()
    const revised = paidEndRevisionGrants(
      { id: sourceId, version: 3 },
      [grant({}), grant({ startsAt: '2027-01-02T12:00:00.000Z' })],
      paidEnd,
    )
    expect(revised).toHaveLength(1)
    expect(
      paidEndRevisionGrants(
        { id: sourceId, version: 3 },
        [grant({ startsAt: '2027-01-02T12:00:00.000Z' })],
        paidEnd,
      ),
    ).toBeNull()
  })
})

// Proposta Família, "Plano de 12 meses": novo aceite para renovar; o período novo começa no fim do
// atual. A entrega confere a base renovada sob a trava dela.
describe('proposta Família: renovação do plano de 12 meses', () => {
  const renewStart = '2027-01-15T15:00:00.000Z'
  const renewEnd = '2028-01-15T15:00:00.000Z'
  function renewal() {
    const item = PurchasedOfferComponentSchema.parse({
      ...extra(),
      description: 'Assinatura familiar por 12 meses',
      grossCents: 319000,
      discountCents: 0,
      netCents: 319000,
      delivery: {
        kind: 'resource_access',
        resources: [
          { kind: 'digital_catalog', audience: 'family' },
          { kind: 'journey', audience: 'kids' },
        ],
        actions: ['read', 'start'],
        profileCapacity: 2,
      },
      acquisition: {
        kind: 'renew_license',
        targetLicenseId: baseId,
        expectedLicenseVersion: 2,
        acquiredStartsAt: renewStart,
        acquiredEndsAt: renewEnd,
      },
      duration: { kind: 'calendar_months', months: 12 },
    })
    return { ...command(item), fundedAt: start, period: { startsAt: renewStart, endsAt: renewEnd } }
  }
  const source = {
    version: 2,
    state: 'confirmed',
    beneficiaryKind: 'family',
    beneficiaryId: familyId,
  }
  const renewed: RenewedFamilyBase = {
    source,
    endsWhereRenewalStarts: true,
    otherSuccessors: 0,
  }

  test('continua a base cotada e grava o período novo, do fim dela por mais 12 meses', () => {
    const delivered = renewal()
    expect(renewalReview(delivered, renewed)).toBeNull()
    const plan = purchaseDeliveryPlan(delivered)
    if (plan.status !== 'ready') throw new Error(`Plano não pronto: ${JSON.stringify(plan)}`)
    expect(plan.grants.map((grant) => [grant.startsAt, grant.endsAt])).toEqual([
      [renewStart, renewEnd],
      [renewStart, renewEnd],
    ])
    expect(purchaseSourceTerm(delivered, plan.source.id)).toMatchObject({
      periodStartsAt: renewStart,
      periodEndsAt: renewEnd,
      pricingMode: 'one_time',
      baseSourceId: null,
    })
  })

  test('base mudada, de outra família, fora do fim do período ou já renovada vai para revisão', () => {
    const reason = (value: RenewedFamilyBase | undefined) => {
      const review = renewalReview(renewal(), value)
      return review?.status === 'needs_review' ? review.reason : null
    }
    expect(reason(undefined)).toContain('não foi encontrado')
    expect(reason({ ...renewed, source: null })).toContain('não foi encontrado')
    expect(reason({ ...renewed, source: { ...source, version: 3 } })).toContain('mudou')
    expect(reason({ ...renewed, source: { ...source, state: 'revoked' } })).toContain('mudou')
    expect(reason({ ...renewed, source: { ...source, beneficiaryId: randomUUID() } })).toContain(
      'outra família',
    )
    expect(reason({ ...renewed, endsWhereRenewalStarts: false })).toContain('não começa no fim')
    expect(reason({ ...renewed, otherSuccessors: 1 })).toContain('já foi contratado')
  })

  test('compra que não renova não passa pela conferência', () => {
    expect(renewalReview(command(), undefined)).toBeNull()
  })
})
