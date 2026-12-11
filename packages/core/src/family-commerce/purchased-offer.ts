import { z } from 'zod'
import {
  ACCESS_ACTIONS,
  AccessActionSchema,
  type ResourceRef,
  ResourceRefSchema,
} from '../access-rights'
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

/** A capacidade extra referencia uma licença familiar; nunca inventa recursos para concedê-la. */
export const PurchasedComponentDeliverySchema = z.discriminatedUnion('kind', [
  z
    .strictObject({
      kind: z.literal('resource_access'),
      resources: z.array(commercialResource.readonly()).min(1).max(1_000).readonly(),
      actions: z.array(AccessActionSchema).min(1).max(ACCESS_ACTIONS.length).readonly(),
      profileCapacity: positive.nullable(),
    })
    .superRefine((delivery, ctx) => {
      if (new Set(delivery.actions).size !== delivery.actions.length)
        ctx.addIssue({ code: 'custom', path: ['actions'], message: 'Ação repetida.' })
      if (
        new Set(delivery.resources.map((resource) => JSON.stringify(resource))).size !==
        delivery.resources.length
      )
        ctx.addIssue({ code: 'custom', path: ['resources'], message: 'Recurso repetido.' })
    })
    .readonly(),
  z
    .strictObject({
      kind: z.literal('family_profile_extension'),
      parent: z
        .discriminatedUnion('kind', [
          z.strictObject({ kind: z.literal('purchase_component'), componentId: id }),
          z.strictObject({
            kind: z.literal('existing_family_license'),
            licenseId: id,
            expectedLicenseVersion: VersionSchema,
          }),
        ])
        .readonly(),
      additionalProfiles: positive,
      allocation: z
        .discriminatedUnion('kind', [
          z.strictObject({ kind: z.literal('pending_selection') }),
          z.strictObject({
            kind: z.literal('selected_profiles'),
            profileIds: z.array(id).min(1).max(1_000).readonly(),
          }),
        ])
        .readonly(),
    })
    .superRefine((delivery, ctx) => {
      if (
        delivery.allocation.kind === 'selected_profiles' &&
        (delivery.allocation.profileIds.length !== delivery.additionalProfiles ||
          new Set(delivery.allocation.profileIds).size !== delivery.allocation.profileIds.length)
      )
        ctx.addIssue({
          code: 'custom',
          path: ['allocation'],
          message: 'Alocação deve selecionar uma vez cada perfil adicional adquirido.',
        })
    })
    .readonly(),
])
export type PurchasedComponentDelivery = z.infer<typeof PurchasedComponentDeliverySchema>

/**
 * Plano base: capacidade familiar e catálogo integral. Compras históricas preservam a régua
 * de Jornada Kids sem biblioteca avulsa; o recurso antigo não é requisito das novas ofertas.
 * É a mesma regra no Members (período da base) e no funil (uma base por família).
 */
export function isFamilyBaseDelivery(delivery: PurchasedComponentDelivery): boolean {
  return (
    delivery.kind === 'resource_access' &&
    delivery.profileCapacity !== null &&
    isFamilyBaseResources(delivery.resources)
  )
}

/** Mesma classificação do conteúdo na entrega e na leitura das concessões vigentes. */
export function isFamilyBaseResources(resources: readonly ResourceRef[]): boolean {
  return (
    resources.some(
      (resource) => resource.kind === 'digital_catalog' && resource.audience === 'family',
    ) ||
    (resources.some((resource) => resource.kind === 'journey' && resource.audience === 'kids') &&
      !resources.some((resource) => resource.kind === 'activity_library'))
  )
}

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
    delivery: PurchasedComponentDeliverySchema,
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
    const extensionParent =
      component.delivery.kind === 'family_profile_extension' ? component.delivery.parent : null
    // Extra numa base vigente termina com ela: duração coterminal amarrada à mesma licença.
    if (
      extensionParent?.kind === 'existing_family_license' &&
      (component.duration.kind !== 'co_termed' ||
        component.duration.parentComponentId !== extensionParent.licenseId ||
        component.duration.parentContractVersion !== extensionParent.expectedLicenseVersion)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['duration'],
        message: 'Perfil extra na base vigente termina junto com ela.',
      })
    if (
      component.delivery.kind === 'family_profile_extension' &&
      component.duration.kind === 'workshop_occurrences'
    )
      ctx.addIssue({
        code: 'custom',
        path: ['delivery'],
        message: 'Perfil extra não é ingresso de oficina.',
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
    const byComponent = new Map(snapshot.components.map((component) => [component.id, component]))
    const extraProfiles = new Set<string>()
    for (const [index, component] of snapshot.components.entries()) {
      const delivery = component.delivery
      if (delivery.kind !== 'family_profile_extension') continue
      const line = quoteLines.get(component.id)
      if (line?.billableQuantity !== delivery.additionalProfiles)
        ctx.addIssue({
          code: 'custom',
          path: ['components', index, 'delivery'],
          message: 'Quantidade cobrada difere dos perfis adicionais.',
        })
      const selected =
        delivery.allocation.kind === 'selected_profiles' ? delivery.allocation.profileIds : []
      for (const profileId of selected) {
        if (extraProfiles.has(profileId))
          ctx.addIssue({
            code: 'custom',
            path: ['components', index, 'delivery'],
            message: 'Mesmo perfil adicional cobrado duas vezes.',
          })
        extraProfiles.add(profileId)
      }
      if (delivery.parent.kind !== 'purchase_component') continue
      const parent = byComponent.get(delivery.parent.componentId)
      if (
        !parent ||
        parent.id === component.id ||
        parent.delivery.kind !== 'resource_access' ||
        parent.delivery.profileCapacity === null ||
        !parent.delivery.resources.some(
          (resource) => resource.kind === 'journey' && resource.audience === 'kids',
        ) ||
        parent.delivery.resources.some((resource) => resource.kind === 'activity_library')
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['components', index, 'delivery'],
          message: 'Perfil extra exige plano familiar principal na contratação.',
        })
        continue
      }
      if (
        JSON.stringify(component.duration) !== JSON.stringify(parent.duration) ||
        component.billingAgreementRef !== parent.billingAgreementRef ||
        component.autoRenew !== parent.autoRenew ||
        !sameAcquisitionPeriod(component.acquisition, parent.acquisition)
      )
        ctx.addIssue({
          code: 'custom',
          path: ['components', index, 'duration'],
          message: 'Perfil extra acompanha o calendário e o acordo do plano principal.',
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

function sameAcquisitionPeriod(
  left: PurchasedOfferComponent['acquisition'],
  right: PurchasedOfferComponent['acquisition'],
): boolean {
  if (left.kind === 'new_license' || right.kind === 'new_license') return left.kind === right.kind
  const period = (
    value: Exclude<PurchasedOfferComponent['acquisition'], { kind: 'new_license' }>,
  ) =>
    value.kind === 'scheduled_license'
      ? [Date.parse(value.startsAt), Date.parse(value.endsAt)]
      : [Date.parse(value.acquiredStartsAt), Date.parse(value.acquiredEndsAt)]
  const [leftStart, leftEnd] = period(left),
    [rightStart, rightEnd] = period(right)
  return leftStart === rightStart && leftEnd === rightEnd
}
