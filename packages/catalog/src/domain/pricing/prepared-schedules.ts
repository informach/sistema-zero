import { InstantSchema, VersionSchema } from '@sistemazero/core/contracts'
import {
  calculateSchedulePrice,
  type FamilyPreparedPricingView,
  FamilyPreparedPricingViewSchema,
  type PreparedPriceTable,
  PriceScheduleSchema,
} from '@sistemazero/core/family-commerce'
import { sha256Hex } from '@sistemazero/core/security'
import { type FamilyPricingSource, FamilyPricingSourceSchema } from './pricing-table'

type Band = { from: number; through: number | null; unitPriceCents: number }

/** Identidade estável por fonte e código: a mesma tabela tem o mesmo id em toda leitura. */
export function preparedScheduleId(sourceSha256: string, code: string): string {
  const hex = sha256Hex(`prepared-price-table:${sourceSha256}:${code}`)
  const variant = ((Number.parseInt(hex[16] ?? '0', 16) & 0x3) | 0x8).toString(16)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

/**
 * Total de uma tabela preparada, aplicando o piso de cobrança (Flex 10, Reserva 50):
 * abaixo do piso cobra-se o piso, sem recusar a contagem menor.
 */
export function calculatePreparedPrice(
  table: PreparedPriceTable,
  input: Readonly<{ quantity: number; qualifyingQuantity?: number; asOf: string }>,
) {
  const billable = Math.max(input.quantity, table.billingFloorQuantity ?? 0)
  return calculateSchedulePrice(table.schedule, {
    billableQuantity: billable,
    qualifyingQuantity: input.qualifyingQuantity ?? billable,
    asOf: input.asOf,
  })
}
type Options = Readonly<{
  /** Padrão: id estável derivado da fonte e do código. */
  scheduleIdForCode?: (code: string) => string
  version: number
  validFrom: string
}>

/** Faixas marginais `from/to` da fonte viram faixas consecutivas, com a última aberta. */
function marginal(blocks: readonly { from: number; to: number | null; cents: number }[]): Band[] {
  return blocks.map((block) => ({
    from: block.from,
    through: block.to,
    unitPriceCents: block.cents,
  }))
}
/** Tiers `min_units` (1, 5, 10...) viram faixas consecutivas fechadas pelo início da próxima. */
function tiers(list: readonly { min_units: number; monthly_cents: number }[]): Band[] {
  return list.map((tier, index) => {
    const next = list[index + 1]
    return {
      from: tier.min_units,
      through: next ? next.min_units - 1 : null,
      unitPriceCents: tier.monthly_cents,
    }
  })
}
function times(bands: readonly Band[], multiplier: number): Band[] {
  return bands.map((band) => ({ ...band, unitPriceCents: band.unitPriceCents * multiplier }))
}

/**
 * Tabelas preparadas (R74/R75/R92): mesma fonte das ofertas familiares, sem oferta, revisão
 * ou cotação. A F1 não publica B2B nem parceria; oficinas oficiais entram pela P1-16.
 */
export function buildPreparedPricing(
  input: FamilyPricingSource,
  options: Options,
): FamilyPreparedPricingView {
  const source = FamilyPricingSourceSchema.parse(input)
  const prices = source.prices
  const version = VersionSchema.parse(options.version)
  const validFrom = InstantSchema.parse(options.validFrom)
  const tables: PreparedPriceTable[] = []
  const scheduleId =
    options.scheduleIdForCode ?? ((code: string) => preparedScheduleId(source.sourceSha256, code))
  function add(
    entry: Omit<PreparedPriceTable, 'publication' | 'schedule' | 'billingFloorQuantity'> & {
      billingFloorQuantity?: number
      schedule: Pick<
        PreparedPriceTable['schedule'],
        'buyer' | 'unit' | 'calculation' | 'minimumQuantity' | 'bands' | 'quantityAuthority'
      > &
        Partial<Pick<PreparedPriceTable['schedule'], 'zeroQuantityPolicy'>>
    },
  ) {
    tables.push({
      code: entry.code,
      title: entry.title,
      releasedBy: entry.releasedBy,
      publication: 'prepared_unpublished',
      termMonths: entry.termMonths,
      autoRenew: entry.autoRenew,
      priceBasis: entry.priceBasis,
      billingFloorQuantity: entry.billingFloorQuantity ?? null,
      schedule: PriceScheduleSchema.parse({
        id: scheduleId(entry.code),
        version,
        currency: 'BRL',
        validFrom,
        validThrough: null,
        zeroQuantityPolicy: 'reject',
        policyVersion: prices.version,
        ...entry.schedule,
      }),
    })
  }

  // Parceria familiar: preço da faixa vale para cada família; contagem única por programa.
  for (const [termMonths, field] of [
    [1, 'monthly_cents'],
    [6, 'six_month_cents'],
  ] as const)
    add({
      code: termMonths === 1 ? 'parceria-familiar-mensal' : 'parceria-familiar-6-meses',
      title:
        termMonths === 1
          ? 'Parceria familiar — mensal por faixa de famílias pagantes'
          : 'Parceria familiar — 6 meses por faixa de famílias pagantes',
      releasedBy: 'P2-04',
      termMonths,
      autoRenew: termMonths === 1,
      priceBasis: termMonths === 1 ? 'per_month' : 'term_total',
      schedule: {
        buyer: 'family',
        unit: 'family_contract',
        calculation: 'volume',
        minimumQuantity: 1,
        quantityAuthority: 'paid_family_program_snapshot',
        zeroQuantityPolicy: 'first_band_for_new_program',
        bands: prices.partner_family_tiers.map((tier) => ({
          from: tier.min_paid_families,
          through: tier.max_paid_families,
          unitPriceCents: tier[field],
        })),
      },
    })

  // Base institucional por vaga.
  for (const [code, title, minimum, releasedBy] of [
    [
      'flex-escola-vaga',
      'Flex da escola — por vaga',
      prices.educational_flex.school_min_seats,
      'P2-05',
    ],
    [
      'flex-parceira-vaga',
      'Flex da instituição parceira — por vaga',
      prices.educational_flex.partner_min_seats,
      'P2-05',
    ],
  ] as const)
    add({
      code,
      title,
      releasedBy,
      termMonths: 1,
      autoRenew: true,
      priceBasis: 'per_month',
      billingFloorQuantity: minimum,
      schedule: {
        buyer: 'institution',
        unit: 'educational_seat',
        calculation: 'fixed',
        minimumQuantity: 1,
        quantityAuthority: 'purchased_quantity',
        bands: [
          {
            from: 1,
            through: null,
            unitPriceCents: prices.educational_flex.monthly_cents_per_seat,
          },
        ],
      },
    })
  add({
    code: 'reserva-anual-vaga',
    title: 'Reserva anual — vagas em blocos progressivos',
    releasedBy: 'P2-05',
    termMonths: prices.educational_reserved.term_months,
    autoRenew: false,
    // Preço por vaga e por mês, cobrado mensalmente durante os 12 meses do contrato.
    priceBasis: 'per_month',
    billingFloorQuantity: prices.educational_reserved.min_seats,
    schedule: {
      buyer: 'institution',
      unit: 'educational_seat',
      calculation: 'graduated',
      minimumQuantity: 1,
      quantityAuthority: 'contracted_reserve',
      bands: marginal(
        prices.educational_reserved.marginal_blocks.map((block) => ({
          from: block.from,
          to: block.to,
          cents: block.monthly_cents_per_seat,
        })),
      ),
    },
  })

  // Adicionais institucionais por perfil: mensal escalonado e anual = mensal × multiplicador.
  const annual = prices.institution_addon_annual_rule
  for (const [key, title, unit, blocks] of [
    ['biblioteca', 'Biblioteca', 'library_profile', prices.library.institution_blocks],
    ['criacao-livre', 'Criação livre', 'free_tool_profile', prices.free_tools.institution_blocks],
    ['arquipelago', 'Arquipélago Vagalume', 'game_profile', prices.arquipelago.sponsor_blocks],
  ] as const) {
    const bands = marginal(
      blocks.map((block) => ({ from: block.from, to: block.to, cents: block.monthly_cents })),
    )
    for (const prepaid of [false, true])
      add({
        code: `${key}-instituicao-${prepaid ? '12-meses' : 'mensal'}`,
        title: `${title} da instituição — por perfil, ${prepaid ? '12 meses antecipados' : 'mensal'}`,
        releasedBy: 'P2-05',
        termMonths: prepaid ? annual.term_months : 1,
        autoRenew: prepaid ? annual.auto_renew : true,
        priceBasis: prepaid ? 'term_total' : 'per_month',
        schedule: {
          buyer: 'institution',
          unit,
          calculation: 'graduated',
          minimumQuantity: 1,
          quantityAuthority: 'purchased_quantity',
          bands: prepaid ? times(bands, annual.monthly_total_multiplier) : bands,
        },
      })
  }

  // Pacote organizador de oficinas por unidade operacional.
  const workshops = prices.institution_workshops
  for (const [code, title, list] of [
    [
      'oficinas-presencial-unidade',
      'Oficinas presenciais — por unidade',
      workshops.onsite_unit_tiers,
    ],
    [
      'oficinas-online-grupo-unidade',
      'Oficinas online em grupo guiado — por unidade',
      workshops.online_formats.guided_group.unit_tiers,
    ],
    [
      'oficinas-online-turma-unidade',
      'Oficinas online para a turma — por unidade',
      workshops.online_formats.classroom.unit_tiers,
    ],
  ] as const)
    add({
      code,
      title,
      releasedBy: 'P2-12',
      termMonths: 1,
      autoRenew: true,
      priceBasis: 'per_month',
      schedule: {
        buyer: 'institution',
        unit: 'operational_unit',
        calculation: 'graduated',
        minimumQuantity: 1,
        quantityAuthority: 'purchased_quantity',
        bands: tiers(list),
      },
    })

  // Oficinas oficiais para famílias: ingresso por encontro (P1-16).
  const official = prices.official_workshops
  for (const [code, title, cents] of [
    [
      'oficina-oficial-online-ingresso',
      'Oficina oficial online — ingresso',
      official.online_seat_cents,
    ],
    [
      'oficina-oficial-presencial-ingresso',
      'Oficina oficial presencial — ingresso de referência',
      official.onsite_seat_reference_cents,
    ],
  ] as const)
    add({
      code,
      title,
      releasedBy: 'P1-16',
      termMonths: 1,
      autoRenew: false,
      priceBasis: 'per_purchase',
      schedule: {
        buyer: 'family',
        unit: 'workshop_participation',
        calculation: 'fixed',
        minimumQuantity: 1,
        quantityAuthority: 'purchased_quantity',
        bands: [{ from: 1, through: null, unitPriceCents: cents }],
      },
    })

  return FamilyPreparedPricingViewSchema.parse({
    sourceSha256: source.sourceSha256,
    sourceVersion: prices.version,
    approvalState: 'hypothesis',
    tables,
    rules: {
      partnerProgram: { newProgram: prices.new_partner_program_policy },
      institutionAddonAnnual: {
        termMonths: annual.term_months,
        monthlyTotalMultiplier: annual.monthly_total_multiplier,
        autoRenew: annual.auto_renew,
      },
      institutionMonthlyAddonCancellation: {
        effective: prices.institution_monthly_addon_cancellation.effective,
        extraNoticeDays: prices.institution_monthly_addon_cancellation.extra_notice_days,
      },
      institutionBilling: {
        cutoffDay: prices.institution_billing.ordinary_cutoff_day,
        statementDay: prices.institution_billing.statement_day,
        dueDay: prices.institution_billing.ordinary_due_day,
        initialDueDays: prices.institution_billing.initial_due_days,
        initialPeriod: prices.institution_billing.initial_period,
        terminalPeriod: prices.institution_billing.terminal_period,
        expansion: prices.institution_billing.expansion,
        timezone: prices.institution_billing.timezone,
      },
      flexNoticeDays: prices.educational_flex.notice_days,
      institutionWorkshops: {
        includedOccurrencesPerMonth: workshops.included_occurrences_per_month,
        maxMinutesPerOccurrence: workshops.max_minutes_per_occurrence,
        concurrentRoomsPerUnit: workshops.concurrent_rooms_per_unit,
        educatorsPerUnit: workshops.educators_per_unit,
        onsiteParticipants: workshops.onsite_participants,
        guidedGroupParticipants: workshops.online_formats.guided_group.max_participants,
        classroomParticipants: workshops.online_formats.classroom.max_participants,
        additionalOccurrencesBlock: workshops.additional_occurrences_block,
        additionalBlockCents: {
          onsite: workshops.onsite_additional_block_cents,
          guidedGroup: workshops.online_formats.guided_group.additional_block_cents,
          classroom: workshops.online_formats.classroom.additional_block_cents,
        },
        schoolDefaultOnlineFormat: workshops.school_default_online_format,
        recordingIncludedByDefault: workshops.recording_included_by_default,
        participantContentLicenseRequired: workshops.participant_content_license_required,
      },
      officialWorkshops: {
        onlineMinPaid: official.online_min_paid,
        onlineCapacity: official.online_capacity,
        privateGroupCents: official.online_private_group_cents,
        onsiteMinPaidReference: official.onsite_min_paid_reference,
        onsiteCapacity: official.onsite_capacity,
        formationDeadlineHours: official.formation_deadline_hours,
        continuationDays: official.continuation_days,
        consultExportDays: official.consult_export_days,
        onsiteReferenceCondition: official.onsite_reference_condition,
      },
      officialWorkshopCancellation: {
        guaranteeDays: prices.official_workshop_cancellation.guarantee_days,
        beforeStart: prices.official_workshop_cancellation.before_start,
        startedOrNoShow: prices.official_workshop_cancellation.started_or_no_show,
        providerFailure: prices.official_workshop_cancellation.provider_failure,
        processingTargetBusinessDays:
          prices.official_workshop_cancellation.processing_target_business_days,
      },
    },
  })
}
