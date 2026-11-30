import { describe, expect, test } from 'bun:test'
import {
  calculateSchedulePrice,
  PriceCalculationError,
  PriceScheduleSchema,
  PricingQuoteSnapshotSchema,
} from '../src/family-commerce'

const id = '11111111-1111-4111-8111-111111111111'
const start = '2026-11-29T12:00:00.000Z'
const end = '2027-01-01T00:00:00.000Z'
const fixed = {
  id,
  version: 1,
  currency: 'BRL',
  buyer: 'family',
  unit: 'family_contract',
  calculation: 'fixed',
  minimumQuantity: 1,
  bands: [{ from: 1, through: null, unitPriceCents: 9700 }],
  quantityAuthority: 'purchased_quantity',
  validFrom: start,
  validThrough: end,
  zeroQuantityPolicy: 'reject',
  policyVersion: 'pricing-v1',
}
const reserved = {
  ...fixed,
  buyer: 'institution',
  unit: 'educational_seat',
  calculation: 'graduated',
  minimumQuantity: 50,
  bands: [
    { from: 1, through: 50, unitPriceCents: 3990 },
    { from: 51, through: 100, unitPriceCents: 3490 },
    { from: 101, through: null, unitPriceCents: 2990 },
  ],
  quantityAuthority: 'contracted_reserve',
}
const partner = {
  ...fixed,
  calculation: 'volume',
  bands: [
    { from: 1, through: 9, unitPriceCents: 8990 },
    { from: 10, through: 29, unitPriceCents: 7990 },
    { from: 30, through: 99, unitPriceCents: 6990 },
    { from: 100, through: null, unitPriceCents: 5990 },
  ],
  quantityAuthority: 'paid_family_program_snapshot',
  zeroQuantityPolicy: 'first_band_for_new_program',
}

function price(input: unknown, qualifyingQuantity: number, billableQuantity = qualifyingQuantity) {
  return calculateSchedulePrice(PriceScheduleSchema.parse(input), {
    qualifyingQuantity,
    billableQuantity,
    asOf: start,
  })
}

describe('preços canônicos por quantidade e conservação da cotação', () => {
  test('fixo conserva centavos e não adota desconto de faixa', () => {
    expect(price(fixed, 1)).toEqual({
      grossCents: 9700,
      blocks: [{ from: 1, through: 1, quantity: 1, unitPriceCents: 9700, subtotalCents: 9700 }],
    })
    expect(price(fixed, 2).grossCents).toBe(19400)
  })

  test('reserva aplica blocos marginais: 50, 100 e 250 vagas', () => {
    expect(price(reserved, 50).grossCents).toBe(199500)
    expect(price(reserved, 100).grossCents).toBe(374000)
    expect(price(reserved, 250).grossCents).toBe(822500)
    expect(price(reserved, 51).grossCents - price(reserved, 50).grossCents).toBe(3490)
    expect(price(reserved, 101).grossCents - price(reserved, 100).grossCents).toBe(2990)
    expect(() => price(reserved, 49)).toThrow(PriceCalculationError)
  })

  test('adicional não herda o mínimo de vagas e respeita as bordas próprias', () => {
    const addon = {
      ...reserved,
      minimumQuantity: 1,
      unit: 'library_profile',
      quantityAuthority: 'purchased_quantity',
      bands: [
        { from: 1, through: 9, unitPriceCents: 990 },
        { from: 10, through: 49, unitPriceCents: 890 },
        { from: 50, through: null, unitPriceCents: 790 },
      ],
    }
    expect(price(addon, 1).grossCents).toBe(990)
    expect(price(addon, 40).grossCents).toBe(36500)
    expect(price(addon, 50).grossCents - price(addon, 49).grossCents).toBe(790)
  })

  test('faixa de parceria é global ao preço da família, com quantidade comprovada separada', () => {
    for (const [families, expected] of [
      [0, 8990],
      [1, 8990],
      [9, 8990],
      [10, 7990],
      [29, 7990],
      [30, 6990],
      [99, 6990],
      [100, 5990],
      [250, 5990],
    ] as const) {
      const result = price(partner, families, 1)
      expect(result.grossCents).toBe(expected)
      expect(result.blocks[0]?.quantity).toBe(1)
    }
    expect(() => price(fixed, 0, 1)).toThrow(PriceCalculationError)
    expect(() => price(reserved, 100, 50)).toThrow(PriceCalculationError)
    expect(
      PriceScheduleSchema.safeParse({
        ...reserved,
        zeroQuantityPolicy: 'first_band_for_new_program',
      }).success,
    ).toBe(false)
    expect(PriceScheduleSchema.safeParse({ ...partner, calculation: 'graduated' }).success).toBe(
      false,
    )
  })

  test('faixas sobrepostas, lacunas e último bloco infinito fora do fim são recusados', () => {
    for (const bands of [
      [{ from: 2, through: null, unitPriceCents: 100 }],
      [
        { from: 1, through: 10, unitPriceCents: 100 },
        { from: 10, through: null, unitPriceCents: 90 },
      ],
      [
        { from: 1, through: 9, unitPriceCents: 100 },
        { from: 11, through: null, unitPriceCents: 90 },
      ],
      [
        { from: 1, through: null, unitPriceCents: 100 },
        { from: 11, through: null, unitPriceCents: 90 },
      ],
      [
        { from: 1, through: 9, unitPriceCents: 100 },
        { from: 10, through: 8, unitPriceCents: 90 },
      ],
    ])
      expect(PriceScheduleSchema.safeParse({ ...reserved, bands }).success).toBe(false)
    expect(() =>
      price({ ...fixed, bands: [{ from: 1, through: 1, unitPriceCents: 100 }] }, 2),
    ).toThrow(PriceCalculationError)
  })

  test('vigência usa intervalo semiaberto e não relógio global', () => {
    const schedule = PriceScheduleSchema.parse(fixed)
    for (const asOf of ['2026-11-29T11:59:59.999Z', end])
      expect(() =>
        calculateSchedulePrice(schedule, { qualifyingQuantity: 1, billableQuantity: 1, asOf }),
      ).toThrow(PriceCalculationError)
    expect(
      calculateSchedulePrice(schedule, {
        qualifyingQuantity: 1,
        billableQuantity: 1,
        asOf: '2026-12-31T23:59:59.999Z',
      }).grossCents,
    ).toBe(9700)
  })

  test('multiplicação e soma detectam overflow sem arredondar ou cobrar parcialmente', () => {
    expect(() =>
      price(
        { ...fixed, bands: [{ from: 1, through: null, unitPriceCents: Number.MAX_SAFE_INTEGER }] },
        2,
      ),
    ).toThrow(PriceCalculationError)
    expect(() =>
      price(
        {
          ...reserved,
          minimumQuantity: 1,
          bands: [
            { from: 1, through: 1, unitPriceCents: Number.MAX_SAFE_INTEGER },
            { from: 2, through: null, unitPriceCents: 1 },
          ],
        },
        2,
      ),
    ).toThrow(PriceCalculationError)
    for (const invalid of [Number.NaN, Number.POSITIVE_INFINITY, -1, 0.5, 2 ** 53])
      expect(() => price(fixed, invalid)).toThrow()
  })

  test('snapshot conserva preço, desconto, crédito e dinheiro novo por componente', () => {
    const priced = price(fixed, 1)
    const line = {
      componentId: id,
      priceScheduleId: id,
      priceScheduleVersion: 1,
      qualifyingQuantity: 1,
      billableQuantity: 1,
      quantityBasis: { kind: 'purchase_selection', operationId: id },
      blocks: priced.blocks,
      grossCents: 9700,
      discountCents: 700,
      netCents: 9000,
      creditAppliedCents: 1000,
      newMoneyCents: 8000,
    }
    const quote = {
      id,
      quotedAt: start,
      expiresAt: end,
      currency: 'BRL',
      lines: [line],
      saleTotalCents: 9000,
      appliedCreditCents: 1000,
      newMoneyChargedCents: 8000,
      acceptedTermsVersion: 'terms-v1',
    }
    const snapshot = PricingQuoteSnapshotSchema.parse(JSON.parse(JSON.stringify(quote)))
    expect(snapshot.saleTotalCents).toBe(9000)
    const storedLine = snapshot.lines.at(0)
    if (!storedLine) throw new Error('Cotação deveria ter um componente.')
    const storedBlock = storedLine.blocks.at(0)
    if (!storedBlock) throw new Error('Componente deveria ter um bloco.')
    expect(Reflect.set(storedLine, 'newMoneyCents', 1)).toBe(false)
    expect(Reflect.set(storedBlock, 'subtotalCents', 1)).toBe(false)
    expect(Reflect.set(storedLine.quantityBasis, 'operationId', 'outra-origem')).toBe(false)
    expect(storedLine.newMoneyCents).toBe(8000)
    for (const patch of [
      { grossCents: 9701 },
      { discountCents: 701 },
      { netCents: 9001 },
      { creditAppliedCents: 1001 },
      { newMoneyCents: 8001 },
      { billableQuantity: 2 },
      { qualifyingQuantity: 0 },
      { qualifyingQuantity: 30 },
      { blocks: [{ ...priced.blocks[0], subtotalCents: 9699 }] },
    ])
      expect(
        PricingQuoteSnapshotSchema.safeParse({ ...quote, lines: [{ ...line, ...patch }] }).success,
      ).toBe(false)
    expect(
      PricingQuoteSnapshotSchema.safeParse({
        ...quote,
        lines: [
          {
            ...line,
            qualifyingQuantity: 0,
            quantityBasis: {
              kind: 'paid_family_program_snapshot',
              pricingProgramId: id,
              competence: '2026-11',
              quantitySnapshotId: id,
            },
          },
        ],
      }).success,
    ).toBe(true)
    expect(
      PricingQuoteSnapshotSchema.safeParse({ ...quote, appliedCreditCents: 1001 }).success,
    ).toBe(false)
    expect(PricingQuoteSnapshotSchema.safeParse({ ...quote, lines: [line, line] }).success).toBe(
      false,
    )
    expect(PricingQuoteSnapshotSchema.safeParse({ ...quote, expiresAt: start }).success).toBe(false)
  })
})
