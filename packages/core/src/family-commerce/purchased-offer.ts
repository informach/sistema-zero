import { z } from 'zod'
import { ACCESS_ACTIONS, AccessActionSchema, ResourceRefSchema } from '../access-rights'
import {
  CentsSchema,
  InstantSchema,
  PolicyVersionSchema,
  Sha256Schema,
  VersionSchema,
} from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { PricingQuoteSnapshotSchema } from './pricing'

const id = IdentityUuidSchema
const positive = z.number().int().positive().max(2_147_483_647)
const commercialResource = ResourceRefSchema.refine(
  (resource) => resource.kind !== 'profile_native' && resource.kind !== 'created_work',
  'Avatar, quarto e trabalho próprio não são componentes vendidos.',
)
const acquisition = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('new_license'), startsOn: z.literal('financing_confirmed') }),
    z.strictObject({
      kind: z.literal('scheduled_license'),
      startsAt: InstantSchema,
      endsAt: InstantSchema,
    }),
    z.strictObject({
      kind: z.literal('renew_license'),
      targetLicenseId: id,
      expectedLicenseVersion: VersionSchema,
      acquiredStartsAt: InstantSchema,
      acquiredEndsAt: InstantSchema,
    }),
  ])
  .superRefine((value, ctx) => {
    const period: readonly [string, string] | null =
      value.kind === 'scheduled_license'
        ? [value.startsAt, value.endsAt]
        : value.kind === 'renew_license'
          ? [value.acquiredStartsAt, value.acquiredEndsAt]
          : null
    if (period && Date.parse(period[1]) <= Date.parse(period[0]))
      ctx.addIssue({ code: 'custom', message: 'Período adquirido inválido.' })
  })
  .readonly()
const duration = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('calendar_months'), months: positive }),
    z.strictObject({ kind: z.literal('billing_cycle'), intervalMonths: positive }),
    z.strictObject({
      kind: z.literal('co_termed'),
      parentComponentId: id,
      parentContractVersion: VersionSchema,
      endsAt: InstantSchema,
    }),
    z
      .strictObject({
        kind: z.literal('workshop_occurrences'),
        offeringId: id,
        occurrenceIds: z.array(id).min(1).max(1_000).readonly(),
        preparationStartsAt: InstantSchema,
        continuationEndsAt: InstantSchema,
        exportEndsAt: InstantSchema,
      })
      .superRefine((value, ctx) => {
        if (new Set(value.occurrenceIds).size !== value.occurrenceIds.length)
          ctx.addIssue({ code: 'custom', path: ['occurrenceIds'], message: 'Ocorrência repetida.' })
        if (
          Date.parse(value.continuationEndsAt) <= Date.parse(value.preparationStartsAt) ||
          Date.parse(value.exportEndsAt) < Date.parse(value.continuationEndsAt)
        )
          ctx.addIssue({ code: 'custom', message: 'Janelas da oficina inválidas.' })
      }),
  ])
  .readonly()

export const PurchasedOfferComponentSchema = z
  .strictObject({
    id,
    description: z.string().trim().min(1).max(500),
    grossCents: CentsSchema,
    discountCents: CentsSchema,
    netCents: CentsSchema,
    sourceOffer: z
      .strictObject({
        productId: id,
        offerId: id,
        offerRevision: VersionSchema,
        termsVersion: PolicyVersionSchema,
        termsSha256: Sha256Schema,
        acceptanceRecordRef: id,
        acceptedAt: InstantSchema,
      })
      .readonly(),
    resources: z.array(commercialResource.readonly()).min(1).max(1_000).readonly(),
    actions: z.array(AccessActionSchema).min(1).max(ACCESS_ACTIONS.length).readonly(),
    profileCapacity: positive.nullable(),
    acquisition,
    duration,
    occurrencePriceAllocations: z
      .array(z.strictObject({ occurrenceId: id, netCents: CentsSchema }).readonly())
      .max(1_000)
      .readonly(),
    billingAgreementRef: id.nullable(),
    autoRenew: z.boolean(),
    guaranteeDays: z.number().int().nonnegative().max(2_147_483_647),
    refundPolicyVersion: PolicyVersionSchema,
    profileAllocationPolicyVersion: PolicyVersionSchema,
    fulfillmentPolicyVersion: PolicyVersionSchema,
  })
  .superRefine((component, ctx) => {
    if (
      BigInt(component.grossCents) - BigInt(component.discountCents) !==
      BigInt(component.netCents)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['netCents'],
        message: 'Desconto do componente divergente.',
      })
    if (new Set(component.actions).size !== component.actions.length)
      ctx.addIssue({ code: 'custom', path: ['actions'], message: 'Ação repetida.' })
    if (
      new Set(component.resources.map((resource) => JSON.stringify(resource))).size !==
      component.resources.length
    )
      ctx.addIssue({ code: 'custom', path: ['resources'], message: 'Recurso repetido.' })
    if (
      component.autoRenew &&
      (component.duration.kind !== 'billing_cycle' || component.billingAgreementRef === null)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['autoRenew'],
        message: 'Renovação automática sem acordo recorrente.',
      })
    if (component.duration.kind !== 'billing_cycle' && component.billingAgreementRef !== null)
      ctx.addIssue({
        code: 'custom',
        path: ['billingAgreementRef'],
        message: 'Compra avulsa não cria acordo recorrente.',
      })
    if (component.duration.kind === 'billing_cycle' && component.billingAgreementRef === null)
      ctx.addIssue({
        code: 'custom',
        path: ['billingAgreementRef'],
        message: 'Ciclo recorrente exige acordo.',
      })
    if (
      component.duration.kind === 'co_termed' &&
      component.duration.parentComponentId === component.id
    )
      ctx.addIssue({
        code: 'custom',
        path: ['duration'],
        message: 'Componente não é seu próprio plano principal.',
      })
    const acquiredEnd =
      component.acquisition.kind === 'scheduled_license'
        ? component.acquisition.endsAt
        : component.acquisition.kind === 'renew_license'
          ? component.acquisition.acquiredEndsAt
          : null
    if (
      component.duration.kind === 'co_termed' &&
      acquiredEnd !== null &&
      Date.parse(acquiredEnd) > Date.parse(component.duration.endsAt)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['acquisition'],
        message: 'Período adquirido ultrapassa o término coterminal.',
      })
    if (component.duration.kind === 'workshop_occurrences') {
      const allocations = component.occurrencePriceAllocations
      const ids = new Set(allocations.map((allocation) => allocation.occurrenceId))
      if (
        ids.size !== allocations.length ||
        ids.size !== component.duration.occurrenceIds.length ||
        component.duration.occurrenceIds.some((occurrenceId) => !ids.has(occurrenceId))
      )
        ctx.addIssue({
          code: 'custom',
          path: ['occurrencePriceAllocations'],
          message: 'Rateio deve cobrir cada ocorrência uma vez.',
        })
      if (
        allocations.reduce((sum, allocation) => sum + BigInt(allocation.netCents), 0n) !==
        BigInt(component.netCents)
      )
        ctx.addIssue({
          code: 'custom',
          path: ['occurrencePriceAllocations'],
          message: 'Rateio da oficina divergente.',
        })
    } else if (component.occurrencePriceAllocations.length !== 0)
      ctx.addIssue({
        code: 'custom',
        path: ['occurrencePriceAllocations'],
        message: 'Rateio de ocorrências fora de oficina.',
      })
  })
  .readonly()
export type PurchasedOfferComponent = z.infer<typeof PurchasedOfferComponentSchema>

/**
 * Versão própria: não converte snapshots históricos nem consulta catálogo posterior ao aceite.
 * Schema valida o registro, não sua autoridade: Catalog/Funnel devem recuperar a cotação
 * persistida e o aceite real, em vez de aceitar componentes ou termos fabricados no navegador.
 */
export const PurchasedOfferSnapshotV2Schema = z
  .strictObject({
    version: z.literal(2),
    pricingQuoteSnapshot: PricingQuoteSnapshotSchema,
    orderId: id,
    checkoutOfferRef: z
      .strictObject({ offerId: id, offerRevision: VersionSchema })
      .readonly()
      .nullable(),
    pricingMode: z.enum(['one_time', 'subscription', 'mixed']),
    currency: z.literal('BRL'),
    listPriceCents: CentsSchema,
    discountCents: CentsSchema,
    saleTotalCents: CentsSchema,
    appliedCreditCents: CentsSchema,
    newMoneyChargedCents: CentsSchema,
    components: z.array(PurchasedOfferComponentSchema).min(1).max(100).readonly(),
    termsVersion: PolicyVersionSchema,
    acceptedAt: InstantSchema,
    buyerRecordRef: id,
    fiscalRecipientRecordRef: id,
  })
  .superRefine((snapshot, ctx) => {
    if (
      new Set(snapshot.components.map((component) => component.id)).size !==
      snapshot.components.length
    )
      ctx.addIssue({ code: 'custom', path: ['components'], message: 'Componente repetido.' })
    for (const [rootField, componentField] of [
      ['listPriceCents', 'grossCents'],
      ['discountCents', 'discountCents'],
      ['saleTotalCents', 'netCents'],
    ] as const)
      if (
        snapshot.components.reduce(
          (sum, component) => sum + BigInt(component[componentField]),
          0n,
        ) !== BigInt(snapshot[rootField])
      )
        ctx.addIssue({
          code: 'custom',
          path: [rootField],
          message: 'Soma dos componentes divergente.',
        })
    const quote = snapshot.pricingQuoteSnapshot
    if (
      snapshot.saleTotalCents !== quote.saleTotalCents ||
      snapshot.appliedCreditCents !== quote.appliedCreditCents ||
      snapshot.newMoneyChargedCents !== quote.newMoneyChargedCents ||
      snapshot.termsVersion !== quote.acceptedTermsVersion
    )
      ctx.addIssue({
        code: 'custom',
        path: ['pricingQuoteSnapshot'],
        message: 'Aceite divergente da cotação.',
      })
    if (
      Date.parse(snapshot.acceptedAt) < Date.parse(quote.quotedAt) ||
      Date.parse(snapshot.acceptedAt) >= Date.parse(quote.expiresAt)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['acceptedAt'],
        message: 'Aceite fora da validade da cotação.',
      })
    const quoteLines = new Map(quote.lines.map((line) => [line.componentId, line]))
    if (quoteLines.size !== snapshot.components.length)
      ctx.addIssue({
        code: 'custom',
        path: ['components'],
        message: 'Componentes diferentes da cotação.',
      })
    for (const [index, component] of snapshot.components.entries()) {
      const line = quoteLines.get(component.id)
      if (
        !line ||
        line.grossCents !== component.grossCents ||
        line.discountCents !== component.discountCents ||
        line.netCents !== component.netCents
      )
        ctx.addIssue({
          code: 'custom',
          path: ['components', index],
          message: 'Preço diferente da cotação.',
        })
      if (
        Date.parse(component.sourceOffer.acceptedAt) < Date.parse(quote.quotedAt) ||
        Date.parse(component.sourceOffer.acceptedAt) > Date.parse(snapshot.acceptedAt)
      )
        ctx.addIssue({
          code: 'custom',
          path: ['components', index, 'sourceOffer'],
          message: 'Aceite de termos fora da contratação.',
        })
    }
    const agreementIntervals = new Map<string, number>()
    for (const [index, component] of snapshot.components.entries()) {
      if (component.duration.kind !== 'billing_cycle' || component.billingAgreementRef === null)
        continue
      const previous = agreementIntervals.get(component.billingAgreementRef)
      if (previous !== undefined && previous !== component.duration.intervalMonths)
        ctx.addIssue({
          code: 'custom',
          path: ['components', index, 'billingAgreementRef'],
          message: 'Um acordo não agrupa frequências de cobrança diferentes.',
        })
      agreementIntervals.set(component.billingAgreementRef, component.duration.intervalMonths)
    }
    const recurring = snapshot.components.filter(
      (component) => component.duration.kind === 'billing_cycle',
    ).length
    const expectedMode =
      recurring === 0
        ? 'one_time'
        : recurring === snapshot.components.length
          ? 'subscription'
          : 'mixed'
    if (snapshot.pricingMode !== expectedMode)
      ctx.addIssue({
        code: 'custom',
        path: ['pricingMode'],
        message: 'Modalidade incompatível com os componentes.',
      })
  })
  .readonly()
export type PurchasedOfferSnapshotV2 = z.infer<typeof PurchasedOfferSnapshotV2Schema>
