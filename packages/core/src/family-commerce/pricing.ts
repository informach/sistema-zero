import { z } from 'zod'
import { CentsSchema, InstantSchema, PolicyVersionSchema, VersionSchema } from '../contracts'
import { DomainError } from '../errors'
import { IdentityUuidSchema } from '../identity'

const quantity = z.number().int().nonnegative().max(2_147_483_647)
const positiveQuantity = quantity.min(1)
const bandSchema = z.strictObject({
  from: positiveQuantity,
  through: positiveQuantity.nullable(),
  unitPriceCents: CentsSchema,
})

/** Unidade cobrada: o mesmo enum vale para tabela, cotação e consumidores. */
export const PriceUnitSchema = z.enum([
  'family_contract',
  'additional_profile',
  'educational_seat',
  'operational_unit',
  'workshop_participation',
  'game_profile',
  'library_family_license',
  'library_profile',
  'free_tool_profile',
])
export type PriceUnit = z.infer<typeof PriceUnitSchema>

export const PriceScheduleSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    version: VersionSchema,
    currency: z.literal('BRL'),
    buyer: z.enum(['family', 'institution']),
    unit: PriceUnitSchema,
    calculation: z.enum(['fixed', 'volume', 'graduated']),
    minimumQuantity: positiveQuantity,
    bands: z.array(bandSchema.readonly()).min(1).max(100).readonly(),
    quantityAuthority: z.enum([
      'purchased_quantity',
      'contracted_reserve',
      'paid_family_program_snapshot',
    ]),
    validFrom: InstantSchema,
    validThrough: InstantSchema.nullable(),
    zeroQuantityPolicy: z.enum(['reject', 'first_band_for_new_program']),
    policyVersion: PolicyVersionSchema,
  })
  .superRefine((schedule, ctx) => {
    if (
      schedule.validThrough !== null &&
      Date.parse(schedule.validThrough) <= Date.parse(schedule.validFrom)
    )
      ctx.addIssue({ code: 'custom', path: ['validThrough'], message: 'Vigência inválida.' })
    let nextFrom: number | null = 1
    for (const [index, band] of schedule.bands.entries()) {
      if (band.from !== nextFrom)
        ctx.addIssue({
          code: 'custom',
          path: ['bands', index, 'from'],
          message: 'Faixas devem ser consecutivas, começando em um.',
        })
      if (band.through !== null && band.through < band.from)
        ctx.addIssue({ code: 'custom', path: ['bands', index], message: 'Faixa invertida.' })
      nextFrom = band.through === null ? null : band.through + 1
    }
    if (schedule.calculation === 'fixed' && schedule.bands.length !== 1)
      ctx.addIssue({ code: 'custom', path: ['bands'], message: 'Preço fixo exige uma faixa.' })
    if (
      schedule.zeroQuantityPolicy === 'first_band_for_new_program' &&
      (schedule.calculation !== 'volume' ||
        schedule.quantityAuthority !== 'paid_family_program_snapshot')
    )
      ctx.addIssue({
        code: 'custom',
        path: ['zeroQuantityPolicy'],
        message: 'Quantidade zero só representa programa novo com faixa de entrada.',
      })
    if (
      schedule.quantityAuthority === 'paid_family_program_snapshot' &&
      (schedule.buyer !== 'family' ||
        schedule.unit !== 'family_contract' ||
        schedule.calculation !== 'volume')
    )
      ctx.addIssue({
        code: 'custom',
        path: ['quantityAuthority'],
        message: 'Programa familiar inválido.',
      })
  })
export type PriceSchedule = Readonly<z.infer<typeof PriceScheduleSchema>>

export const PriceBlockSchema = z
  .strictObject({
    from: positiveQuantity,
    through: positiveQuantity,
    quantity: positiveQuantity,
    unitPriceCents: CentsSchema,
    subtotalCents: CentsSchema,
  })
  .superRefine((block, ctx) => {
    if (block.through < block.from || block.quantity !== block.through - block.from + 1)
      ctx.addIssue({
        code: 'custom',
        path: ['quantity'],
        message: 'Quantidade diferente da faixa.',
      })
    if (BigInt(block.subtotalCents) !== BigInt(block.unitPriceCents) * BigInt(block.quantity))
      ctx.addIssue({ code: 'custom', path: ['subtotalCents'], message: 'Subtotal divergente.' })
  })
  .readonly()
export type PriceBlock = Readonly<z.infer<typeof PriceBlockSchema>>

export const QuantityBasisSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('purchase_selection'), operationId: IdentityUuidSchema }),
    z.strictObject({
      kind: z.literal('contracted_reserve'),
      contractId: IdentityUuidSchema,
      contractVersion: VersionSchema,
    }),
    z.strictObject({
      kind: z.literal('paid_family_program_snapshot'),
      pricingProgramId: IdentityUuidSchema,
      competence: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
      quantitySnapshotId: IdentityUuidSchema,
    }),
  ])
  .readonly()

const quoteLineSchema = z
  .strictObject({
    componentId: IdentityUuidSchema,
    priceScheduleId: IdentityUuidSchema,
    priceScheduleVersion: VersionSchema,
    qualifyingQuantity: quantity,
    billableQuantity: positiveQuantity,
    quantityBasis: QuantityBasisSchema,
    blocks: z.array(PriceBlockSchema).min(1).max(100).readonly(),
    grossCents: CentsSchema,
    discountCents: CentsSchema,
    netCents: CentsSchema,
    creditAppliedCents: CentsSchema,
    newMoneyCents: CentsSchema,
  })
  .superRefine((line, ctx) => {
    if (
      line.quantityBasis.kind !== 'paid_family_program_snapshot' &&
      line.qualifyingQuantity !== line.billableQuantity
    )
      ctx.addIssue({
        code: 'custom',
        path: ['qualifyingQuantity'],
        message: 'Quantidade sem prova compatível.',
      })
    if (
      line.blocks.reduce((sum, block) => sum + BigInt(block.subtotalCents), 0n) !==
      BigInt(line.grossCents)
    )
      ctx.addIssue({ code: 'custom', path: ['grossCents'], message: 'Soma dos blocos divergente.' })
    if (
      line.blocks.reduce((sum, block) => sum + BigInt(block.quantity), 0n) !==
      BigInt(line.billableQuantity)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['billableQuantity'],
        message: 'Quantidade divergente.',
      })
    let nextFrom = 1
    for (const [index, block] of line.blocks.entries()) {
      if (block.from !== nextFrom)
        ctx.addIssue({
          code: 'custom',
          path: ['blocks', index, 'from'],
          message: 'Blocos descontínuos.',
        })
      nextFrom = block.through + 1
    }
    if (BigInt(line.grossCents) - BigInt(line.discountCents) !== BigInt(line.netCents))
      ctx.addIssue({ code: 'custom', path: ['netCents'], message: 'Desconto divergente.' })
    if (BigInt(line.netCents) - BigInt(line.creditAppliedCents) !== BigInt(line.newMoneyCents))
      ctx.addIssue({
        code: 'custom',
        path: ['newMoneyCents'],
        message: 'Financiamento divergente.',
      })
  })
  .readonly()

export const PricingQuoteSnapshotSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    quotedAt: InstantSchema,
    expiresAt: InstantSchema,
    currency: z.literal('BRL'),
    lines: z.array(quoteLineSchema).min(1).max(100).readonly(),
    saleTotalCents: CentsSchema,
    appliedCreditCents: CentsSchema,
    newMoneyChargedCents: CentsSchema,
    acceptedTermsVersion: PolicyVersionSchema,
  })
  .superRefine((quote, ctx) => {
    if (Date.parse(quote.expiresAt) <= Date.parse(quote.quotedAt))
      ctx.addIssue({ code: 'custom', path: ['expiresAt'], message: 'Cotação sem validade.' })
    if (new Set(quote.lines.map((line) => line.componentId)).size !== quote.lines.length)
      ctx.addIssue({ code: 'custom', path: ['lines'], message: 'Componente repetido.' })
    for (const [totalField, lineField] of [
      ['saleTotalCents', 'netCents'],
      ['appliedCreditCents', 'creditAppliedCents'],
      ['newMoneyChargedCents', 'newMoneyCents'],
    ] as const) {
      if (
        quote.lines.reduce((sum, line) => sum + BigInt(line[lineField]), 0n) !==
        BigInt(quote[totalField])
      )
        ctx.addIssue({
          code: 'custom',
          path: [totalField],
          message: 'Soma dos componentes divergente.',
        })
    }
  })
  .readonly()
export type PricingQuoteSnapshot = Readonly<z.infer<typeof PricingQuoteSnapshotSchema>>

export class PriceCalculationError extends DomainError {
  constructor(
    readonly code:
      | 'PRICE_NOT_IN_FORCE'
      | 'MINIMUM_QUANTITY'
      | 'QUANTITY_OUT_OF_RANGE'
      | 'QUANTITY_AUTHORITY_MISMATCH'
      | 'MONEY_OVERFLOW',
    message: string,
  ) {
    super(message)
  }
}

function safeCents(value: bigint): number {
  if (value > BigInt(Number.MAX_SAFE_INTEGER))
    throw new PriceCalculationError('MONEY_OVERFLOW', 'Valor acima do limite monetário.')
  return Number(value)
}

/** O serviço fornece quantidade comprovada e relógio; nenhuma autoridade vem da página pública. */
export function calculateSchedulePrice(
  input: PriceSchedule,
  quantities: Readonly<{ qualifyingQuantity: number; billableQuantity: number; asOf: string }>,
): Readonly<{ grossCents: number; blocks: readonly PriceBlock[] }> {
  const schedule = PriceScheduleSchema.parse(input)
  const qualifying = quantity.parse(quantities.qualifyingQuantity)
  const billable = positiveQuantity.parse(quantities.billableQuantity)
  const now = Date.parse(InstantSchema.parse(quantities.asOf))
  if (
    now < Date.parse(schedule.validFrom) ||
    (schedule.validThrough !== null && now >= Date.parse(schedule.validThrough))
  )
    throw new PriceCalculationError('PRICE_NOT_IN_FORCE', 'Tabela fora da vigência.')
  if (billable < schedule.minimumQuantity)
    throw new PriceCalculationError('MINIMUM_QUANTITY', 'Quantidade abaixo do mínimo contratado.')
  if (schedule.quantityAuthority !== 'paid_family_program_snapshot' && qualifying !== billable)
    throw new PriceCalculationError(
      'QUANTITY_AUTHORITY_MISMATCH',
      'Quantidade sem prova compatível.',
    )
  if (qualifying === 0 && schedule.zeroQuantityPolicy !== 'first_band_for_new_program')
    throw new PriceCalculationError('MINIMUM_QUANTITY', 'A tabela não aceita quantidade zero.')
  const qualifyingForBand = qualifying === 0 ? 1 : qualifying
  const last = schedule.bands.at(-1)
  if (!last || (last.through !== null && qualifyingForBand > last.through))
    throw new PriceCalculationError(
      'QUANTITY_OUT_OF_RANGE',
      'Quantidade fora das faixas publicadas.',
    )
  const blocks: PriceBlock[] = []
  for (const band of schedule.bands) {
    if (schedule.calculation !== 'graduated') {
      if (
        qualifyingForBand < band.from ||
        (band.through !== null && qualifyingForBand > band.through)
      )
        continue
      blocks.push({
        from: 1,
        through: billable,
        quantity: billable,
        unitPriceCents: band.unitPriceCents,
        subtotalCents: safeCents(BigInt(band.unitPriceCents) * BigInt(billable)),
      })
      break
    }
    if (band.from > billable) break
    const through = Math.min(band.through ?? billable, billable)
    const blockQuantity = through - band.from + 1
    blocks.push({
      from: band.from,
      through,
      quantity: blockQuantity,
      unitPriceCents: band.unitPriceCents,
      subtotalCents: safeCents(BigInt(band.unitPriceCents) * BigInt(blockQuantity)),
    })
  }
  const grossCents = safeCents(blocks.reduce((sum, block) => sum + BigInt(block.subtotalCents), 0n))
  return { grossCents, blocks }
}
