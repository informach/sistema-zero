import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  calculateSchedulePrice,
  type PreparedPriceTable,
  PriceCalculationError,
} from '@sistemazero/core/family-commerce'
import {
  buildFamilyQuote,
  FamilyPriceRevisionSchema,
} from '../src/domain/pricing/family-price-revision'
import { buildPreparedPricing } from '../src/domain/pricing/prepared-schedules'
import {
  buildFamilyPriceDrafts,
  type FamilyPricingSource,
  familyPricingSource,
  simulateFamilyPriceDrafts,
} from '../src/domain/pricing/pricing-table'

const asOf = '2026-12-01T12:00:00.000Z'
const options = { scheduleIdForCode: () => randomUUID(), version: 1, validFrom: asOf }
function prepared(source: FamilyPricingSource = familyPricingSource()) {
  return buildPreparedPricing(source, options)
}
function table(code: string, source?: FamilyPricingSource): PreparedPriceTable {
  const found = prepared(source).tables.find((item) => item.code === code)
  if (!found) throw new Error(`Tabela ${code} ausente.`)
  return found
}
function total(
  code: string,
  quantity: number,
  qualifying = quantity,
  source?: FamilyPricingSource,
) {
  return calculateSchedulePrice(table(code, source).schedule, {
    qualifyingQuantity: qualifying,
    billableQuantity: quantity,
    asOf,
  }).grossCents
}
function errorCode(action: () => unknown) {
  try {
    action()
  } catch (error) {
    if (error instanceof PriceCalculationError) return error.code
    throw error
  }
  return null
}

describe('uma configuração: tabelas preparadas sem publicação (R74, R75, R92)', () => {
  test('todas vêm da fonte com hash, ficam sem publicar e sem lacuna de preço', () => {
    const view = prepared()
    expect(view.sourceSha256).toBe(familyPricingSource().sourceSha256)
    expect(view.approvalState).toBe('hypothesis')
    for (const item of view.tables) {
      expect(item.publication).toBe('prepared_unpublished')
      expect(item.schedule.policyVersion).toBe(familyPricingSource().prices.version)
      expect(item.schedule.bands[0]?.from).toBe(1)
      expect(item.schedule.bands.at(-1)?.through).toBeNull()
    }
    // A fase 1 não publica B2B: nenhuma tabela institucional vira rascunho de oferta familiar.
    const familyCodes = new Set(
      buildFamilyPriceDrafts(options).map((draft) => draft.code as string),
    )
    expect(view.tables.some((item) => familyCodes.has(item.code))).toBe(false)
    expect(
      view.tables
        .filter((item) => item.schedule.buyer === 'institution')
        .every((item) => item.releasedBy !== 'P1-16'),
    ).toBe(true)
  })

  test('T26 parceria: limites 1/9/10/29/30/99/100 famílias e programa novo na faixa inicial', () => {
    for (const [families, cents] of [
      [0, 8990],
      [1, 8990],
      [9, 8990],
      [10, 7990],
      [29, 7990],
      [30, 6990],
      [99, 6990],
      [100, 5990],
      [1_000, 5990],
    ] as const)
      expect(total('parceria-familiar-mensal', 1, families)).toBe(cents)
    expect(total('parceria-familiar-6-meses', 1, 10)).toBe(44900)
    expect(total('parceria-familiar-6-meses', 1, 100)).toBe(34900)
  })

  test('T26 Flex: mínimo de dez vagas, preço por vaga', () => {
    expect(errorCode(() => total('flex-escola-vaga', 9))).toBe('MINIMUM_QUANTITY')
    expect(total('flex-escola-vaga', 10)).toBe(49900)
    expect(errorCode(() => total('flex-parceira-vaga', 9))).toBe('MINIMUM_QUANTITY')
    expect(total('flex-parceira-vaga', 11)).toBe(11 * 4990)
  })

  test('T26 Reserva: mínimo cinquenta e blocos marginais 50/51/100/101/250', () => {
    expect(errorCode(() => total('reserva-anual-vaga', 49))).toBe('MINIMUM_QUANTITY')
    const first = 50 * 3990
    const second = first + 50 * 3490
    expect(total('reserva-anual-vaga', 50)).toBe(first)
    expect(total('reserva-anual-vaga', 51)).toBe(first + 3490)
    expect(total('reserva-anual-vaga', 100)).toBe(second)
    expect(total('reserva-anual-vaga', 101)).toBe(second + 2990)
    expect(total('reserva-anual-vaga', 250)).toBe(second + 150 * 2990)
  })

  test('T26 total progressivo nunca decresce nas tabelas escalonadas', () => {
    for (const item of prepared().tables.filter(
      (entry) => entry.schedule.calculation === 'graduated',
    )) {
      let previous = 0
      for (let quantity = item.schedule.minimumQuantity; quantity <= 300; quantity++) {
        const value = total(item.code, quantity)
        expect(value).toBeGreaterThanOrEqual(previous)
        previous = value
      }
    }
  })

  test('adicionais institucionais: blocos por perfil e anual = mensal × dez, sem renovar', () => {
    expect(total('biblioteca-instituicao-mensal', 9)).toBe(9 * 990)
    expect(total('biblioteca-instituicao-mensal', 10)).toBe(9 * 990 + 890)
    expect(total('biblioteca-instituicao-mensal', 50)).toBe(9 * 990 + 40 * 890 + 790)
    for (const key of ['biblioteca', 'criacao-livre', 'arquipelago'])
      for (const quantity of [1, 9, 10, 49, 50, 120])
        expect(total(`${key}-instituicao-12-meses`, quantity)).toBe(
          10 * total(`${key}-instituicao-mensal`, quantity),
        )
    expect(table('arquipelago-instituicao-12-meses')).toMatchObject({
      termMonths: 12,
      autoRenew: false,
    })
    // Pacote de oficinas: tiers 1/5/10 viram faixas consecutivas.
    expect(total('oficinas-presencial-unidade', 4)).toBe(4 * 14900)
    expect(total('oficinas-presencial-unidade', 5)).toBe(4 * 14900 + 12900)
    expect(total('oficinas-online-turma-unidade', 10)).toBe(4 * 104900 + 5 * 99900 + 96900)
  })

  test('regras preparadas vêm da mesma fonte (oficinas, faturamento e programa)', () => {
    const { rules } = prepared()
    expect(rules.officialWorkshops).toMatchObject({
      onlineCapacity: 8,
      onsiteCapacity: 20,
      privateGroupCents: 69900,
      continuationDays: 30,
      consultExportDays: 90,
    })
    expect(rules.institutionWorkshops).toMatchObject({
      educatorsPerUnit: 4,
      onsiteParticipants: 40,
      guidedGroupParticipants: 8,
      classroomParticipants: 40,
      includedOccurrencesPerMonth: 8,
      maxMinutesPerOccurrence: 60,
    })
    expect(rules.institutionBilling).toMatchObject({ cutoffDay: 1, statementDay: 3, dueDay: 10 })
    expect(total('oficina-oficial-online-ingresso', 1)).toBe(8990)
  })
})

describe('T34 e cenário 5: mudar um parâmetro muda tabela e cotação pelo mesmo valor', () => {
  function mutated(change: (prices: FamilyPricingSource['prices']) => void) {
    const source = structuredClone(familyPricingSource())
    change(source.prices)
    return source
  }

  test('anual direto: rascunho simulado e cotação acompanham o novo valor', () => {
    const changed = mutated((prices) => {
      prices.family_complete.annual_cents = 99900
    })
    const [draft] = simulateFamilyPriceDrafts(changed, options).filter(
      (item) => item.code === 'familia-completa-12-meses-v1',
    )
    if (!draft) throw new Error('Rascunho ausente.')
    expect(draft.schedule.bands[0]?.unitPriceCents).toBe(99900)
    // Simulação não é publicável; o cálculo da tabela é o mesmo usado pela cotação.
    expect(
      calculateSchedulePrice(draft.schedule, { qualifyingQuantity: 1, billableQuantity: 1, asOf })
        .grossCents,
    ).toBe(99900)
    const sourceDraft = buildFamilyPriceDrafts(options).find(
      (item) => item.code === 'familia-completa-12-meses-v1',
    )
    if (!sourceDraft) throw new Error('Rascunho da fonte ausente.')
    const revision = FamilyPriceRevisionSchema.parse({
      id: randomUUID(),
      offerId: randomUUID(),
      productId: randomUUID(),
      description: 'Anual',
      revision: 1,
      draft: sourceDraft,
      terms: {
        version: 'termos-v1',
        sha256: 'd'.repeat(64),
        documentUrl: 'https://termos.example.invalid/v1',
      },
      guaranteeDays: 7,
      createdAt: asOf,
      createdBy: randomUUID(),
    })
    const quoted = buildFamilyQuote(
      {
        quoteId: randomUUID(),
        checkoutContextId: randomUUID(),
        items: [{ offerId: revision.offerId, quantity: 1 }],
        coverage: {
          asOf,
          activeFamilyPlan: null,
          admittedProfiles: 0,
          gameCoveredProfiles: 0,
          freeToolsCoveredProfiles: 0,
          libraries: [],
        },
      },
      [revision],
      {
        now: new Date(asOf),
        ttlSeconds: 900,
        availabilityEndsAt: null,
        checkoutTermsVersion: 'checkout-v1',
        newId: () => randomUUID(),
      },
    )
    // Tabela da fonte e cotação coincidem; a diferença da simulação é exatamente o delta.
    expect(quoted.snapshot.saleTotalCents).toBe(sourceDraft.schedule.bands[0]?.unitPriceCents)
    expect(99900 - quoted.snapshot.saleTotalCents).toBe(99900 - 97000)
  })

  test('tabelas preparadas: bloco da Reserva e faixa da parceria mudam totais pelo delta', () => {
    const changed = mutated((prices) => {
      const block = prices.educational_reserved.marginal_blocks[1]
      const tier = prices.partner_family_tiers[1]
      if (!block || !tier) throw new Error('Fonte sem bloco/faixa.')
      block.monthly_cents_per_seat += 100
      tier.monthly_cents -= 500
    })
    expect(total('reserva-anual-vaga', 100, 100, changed) - total('reserva-anual-vaga', 100)).toBe(
      50 * 100,
    )
    expect(total('reserva-anual-vaga', 50, 50, changed)).toBe(total('reserva-anual-vaga', 50))
    expect(total('parceria-familiar-mensal', 1, 10, changed)).toBe(7990 - 500)
    expect(total('parceria-familiar-mensal', 1, 9, changed)).toBe(8990)
  })
})
