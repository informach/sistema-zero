import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { calculateSchedulePrice, type PreparedPriceTable } from '@sistemazero/core/family-commerce'
import {
  buildFamilyQuote,
  FamilyPriceRevisionSchema,
} from '../src/domain/pricing/family-price-revision'
import {
  buildPreparedPricing,
  calculatePreparedPrice,
  preparedScheduleId,
} from '../src/domain/pricing/prepared-schedules'
import {
  buildFamilyPriceDrafts,
  type FamilyDraftOffer,
  type FamilyPricingSource,
  familyPricingSource,
  simulateFamilyPriceDrafts,
} from '../src/domain/pricing/pricing-table'

const asOf = '2026-12-01T12:00:00.000Z'
const options = { version: 1, validFrom: asOf }
function prepared(source: FamilyPricingSource = familyPricingSource()) {
  return buildPreparedPricing(source, options)
}
function table(code: string, source?: FamilyPricingSource): PreparedPriceTable {
  const found = prepared(source).tables.find((item) => item.code === code)
  if (!found) throw new Error(`Tabela ${code} ausente.`)
  return found
}
function total(code: string, quantity: number, qualifying?: number, source?: FamilyPricingSource) {
  return calculatePreparedPrice(table(code, source), {
    quantity,
    qualifyingQuantity: qualifying,
    asOf,
  }).grossCents
}

describe('uma configuração: tabelas preparadas sem publicação (R74, R75, R92)', () => {
  test('todas vêm da fonte com hash, ficam sem publicar, sem lacuna de preço e com id estável', () => {
    const view = prepared()
    expect(view.sourceSha256).toBe(familyPricingSource().sourceSha256)
    expect(view.approvalState).toBe('hypothesis')
    for (const item of view.tables) {
      expect(item.publication).toBe('prepared_unpublished')
      expect(item.schedule.policyVersion).toBe(familyPricingSource().prices.version)
      expect(item.schedule.bands[0]?.from).toBe(1)
      expect(item.schedule.bands.at(-1)?.through).toBeNull()
      expect(item.schedule.id).toBe(preparedScheduleId(view.sourceSha256, item.code))
    }
    expect(prepared().tables.map((item) => item.schedule.id)).toEqual(
      view.tables.map((item) => item.schedule.id),
    )
    // A fase 1 não publica B2B: nenhuma tabela preparada vira rascunho de oferta familiar.
    const familyCodes = new Set(
      buildFamilyPriceDrafts({ ...options, scheduleIdForCode: () => randomUUID() }).map(
        (draft) => draft.code as string,
      ),
    )
    expect(view.tables.some((item) => familyCodes.has(item.code))).toBe(false)
  })

  test('cada tabela diz se o preço é mensal, total do prazo ou por compra', () => {
    const basis = Object.fromEntries(prepared().tables.map((item) => [item.code, item.priceBasis]))
    expect(basis).toMatchObject({
      'parceria-familiar-mensal': 'per_month',
      'parceria-familiar-6-meses': 'term_total',
      'flex-escola-vaga': 'per_month',
      'reserva-anual-vaga': 'per_month',
      'biblioteca-instituicao-mensal': 'per_month',
      'biblioteca-instituicao-12-meses': 'term_total',
      'oficinas-presencial-unidade': 'per_month',
      'oficina-oficial-online-ingresso': 'per_purchase',
    })
    expect(table('reserva-anual-vaga')).toMatchObject({ termMonths: 12, autoRenew: false })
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

  test('T26 Flex: piso de dez vagas (R$ 499) e preço por vaga acima dele', () => {
    for (const code of ['flex-escola-vaga', 'flex-parceira-vaga']) {
      expect(total(code, 1)).toBe(49900)
      expect(total(code, 8)).toBe(49900)
      expect(total(code, 10)).toBe(49900)
      expect(total(code, 11)).toBe(11 * 4990)
    }
  })

  test('T26 Reserva: piso de cinquenta e blocos marginais 50/51/100/101/250', () => {
    const first = 50 * 3990
    const second = first + 50 * 3490
    expect(total('reserva-anual-vaga', 49)).toBe(first)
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
      for (let quantity = 1; quantity <= 300; quantity++) {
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

  test('regras preparadas trazem tudo o que a fonte define (oficinas, faturamento, cancelamento)', () => {
    const { rules } = prepared()
    expect(rules.officialWorkshops).toMatchObject({
      onlineCapacity: 8,
      onsiteCapacity: 20,
      privateGroupCents: 69900,
      continuationDays: 30,
      consultExportDays: 90,
    })
    expect(rules.officialWorkshops.onsiteReferenceCondition.length).toBeGreaterThan(0)
    expect(rules.officialWorkshopCancellation).toMatchObject({
      guaranteeDays: 7,
      beforeStart: 'allocated_price_full_refund',
      processingTargetBusinessDays: 10,
    })
    expect(rules.institutionWorkshops).toMatchObject({
      educatorsPerUnit: 4,
      onsiteParticipants: 40,
      guidedGroupParticipants: 8,
      classroomParticipants: 40,
      includedOccurrencesPerMonth: 8,
      maxMinutesPerOccurrence: 60,
      participantContentLicenseRequired: true,
    })
    expect(rules.institutionBilling).toMatchObject({
      cutoffDay: 1,
      statementDay: 3,
      dueDay: 10,
      initialPeriod: 'calendar_prorata',
    })
    expect(total('oficina-oficial-online-ingresso', 1)).toBe(8990)
  })

  test('a fonte recusa campo desconhecido em vez de descartá-lo', () => {
    const extra = structuredClone(familyPricingSource()) as FamilyPricingSource & {
      prices: Record<string, unknown>
    }
    extra.prices.nova_regra = { cents: 1 }
    expect(() => buildPreparedPricing(extra, options)).toThrow()
  })
})

describe('T34 e cenário 5: mudar um parâmetro muda tabela e cotação pelo mesmo valor', () => {
  function mutated(change: (prices: FamilyPricingSource['prices']) => void) {
    const source = structuredClone(familyPricingSource())
    change(source.prices)
    return source
  }
  /**
   * O motor de cotação só aceita revisão da fonte empacotada. Para provar o cálculo com o
   * parâmetro novo, a tabela simulada é marcada como fonte apenas neste teste.
   */
  function quoteFor(draft: FamilyDraftOffer) {
    const asSource: FamilyDraftOffer = {
      ...draft,
      approvalState: 'hypothesis',
      provenance: { kind: 'source', sourceSha256: 'f'.repeat(64) },
    }
    const revision = FamilyPriceRevisionSchema.parse({
      id: randomUUID(),
      offerId: randomUUID(),
      productId: randomUUID(),
      description: 'Anual',
      revision: 1,
      draft: asSource,
      terms: {
        version: 'termos-v1',
        sha256: 'd'.repeat(64),
        documentUrl: 'https://termos.example.invalid/v1',
      },
      guaranteeDays: 7,
      createdAt: asOf,
      createdBy: randomUUID(),
    })
    return buildFamilyQuote(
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
    ).snapshot.saleTotalCents
  }
  function annual(drafts: readonly FamilyDraftOffer[]) {
    const found = drafts.find((item) => item.code === 'familia-completa-12-meses-v2')
    if (!found) throw new Error('Rascunho anual ausente.')
    return found
  }

  test('anual direto: tabela e cotação acompanham o novo valor pelo mesmo delta', () => {
    const draftOptions = { ...options, scheduleIdForCode: () => randomUUID() }
    const original = annual(buildFamilyPriceDrafts(draftOptions))
    const changed = annual(
      simulateFamilyPriceDrafts(
        mutated((prices) => {
          prices.family_package.annual_cents = 329900
        }),
        draftOptions,
      ),
    )
    const tableDelta =
      calculateSchedulePrice(changed.schedule, { qualifyingQuantity: 1, billableQuantity: 1, asOf })
        .grossCents -
      calculateSchedulePrice(original.schedule, {
        qualifyingQuantity: 1,
        billableQuantity: 1,
        asOf,
      }).grossCents
    expect(quoteFor(original)).toBe(319000)
    expect(quoteFor(changed)).toBe(329900)
    expect(quoteFor(changed) - quoteFor(original)).toBe(tableDelta)
    expect(tableDelta).toBe(10900)
    // A simulação continua sem poder ser publicada.
    expect(changed.provenance.kind).toBe('simulation')
  })

  test('tabelas preparadas: bloco da Reserva e faixa da parceria mudam totais pelo delta', () => {
    const changed = mutated((prices) => {
      const block = prices.educational_reserved.marginal_blocks[1]
      const tier = prices.partner_family_tiers[1]
      if (!block || !tier) throw new Error('Fonte sem bloco/faixa.')
      block.monthly_cents_per_seat += 100
      tier.monthly_cents -= 500
    })
    expect(
      total('reserva-anual-vaga', 100, undefined, changed) - total('reserva-anual-vaga', 100),
    ).toBe(50 * 100)
    expect(total('reserva-anual-vaga', 50, undefined, changed)).toBe(
      total('reserva-anual-vaga', 50),
    )
    expect(total('parceria-familiar-mensal', 1, 10, changed)).toBe(7990 - 500)
    expect(total('parceria-familiar-mensal', 1, 9, changed)).toBe(8990)
  })
})
