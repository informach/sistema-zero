import { z } from 'zod'
import { CentsSchema, PolicyVersionSchema, Sha256Schema } from '../contracts'
import { PriceScheduleSchema } from './pricing'

const positive = z.number().int().min(1).max(2_147_483_647)
const nonNegative = z.number().int().min(0).max(2_147_483_647)

/**
 * Tabela derivada da mesma fonte comercial, preparada para fases seguintes ou para
 * outras etapas da fase 1 (oficinas). Não é oferta, não tem revisão publicável e não é cotável.
 */
export const PreparedPriceTableSchema = z
  .strictObject({
    code: z.string().min(1).max(80),
    title: z.string().min(1).max(200),
    /** Etapa do plano que pode transformar a tabela em oferta. */
    releasedBy: z.enum(['P1-16', 'P2-04', 'P2-05', 'P2-12']),
    publication: z.literal('prepared_unpublished'),
    termMonths: z.union([z.literal(1), z.literal(6), z.literal(12)]),
    autoRenew: z.boolean(),
    /**
     * O que o preço da tabela representa: valor mensal (cobrado a cada mês do prazo),
     * total do prazo pago de uma vez, ou valor por compra (ingresso).
     */
    priceBasis: z.enum(['per_month', 'term_total', 'per_purchase']),
    /** Piso de cobrança: abaixo dele cobra-se o piso (Flex 10, Reserva 50); nulo sem piso. */
    billingFloorQuantity: positive.nullable(),
    schedule: PriceScheduleSchema.readonly(),
  })
  .superRefine((table, ctx) => {
    if (table.priceBasis === 'term_total' && table.autoRenew)
      ctx.addIssue({ code: 'custom', message: 'Total antecipado não renova sozinho.' })
    if (table.billingFloorQuantity !== null && table.schedule.minimumQuantity !== 1)
      ctx.addIssue({ code: 'custom', message: 'Piso de cobrança não recusa quantidade menor.' })
  })
  .readonly()
export type PreparedPriceTable = z.infer<typeof PreparedPriceTableSchema>

export const PreparedPricingRulesSchema = z
  .strictObject({
    partnerProgram: z
      .strictObject({ newProgram: z.literal('first_band_without_fabricating_paid_families') })
      .readonly(),
    institutionAddonAnnual: z
      .strictObject({
        termMonths: z.literal(12),
        monthlyTotalMultiplier: positive,
        autoRenew: z.literal(false),
      })
      .readonly(),
    institutionMonthlyAddonCancellation: z
      .strictObject({ effective: z.literal('end_of_paid_period'), extraNoticeDays: nonNegative })
      .readonly(),
    institutionBilling: z
      .strictObject({
        cutoffDay: positive,
        statementDay: positive,
        dueDay: positive,
        initialDueDays: positive,
        initialPeriod: z.string().min(1),
        terminalPeriod: z.string().min(1),
        expansion: z.string().min(1),
        timezone: z.literal('America/Sao_Paulo'),
      })
      .readonly(),
    flexNoticeDays: nonNegative,
    institutionWorkshops: z
      .strictObject({
        includedOccurrencesPerMonth: positive,
        maxMinutesPerOccurrence: positive,
        concurrentRoomsPerUnit: positive,
        educatorsPerUnit: positive,
        onsiteParticipants: positive,
        guidedGroupParticipants: positive,
        classroomParticipants: positive,
        additionalOccurrencesBlock: positive,
        additionalBlockCents: z
          .strictObject({
            onsite: CentsSchema,
            guidedGroup: CentsSchema,
            classroom: CentsSchema,
          })
          .readonly(),
        schoolDefaultOnlineFormat: z.enum(['guided_group', 'classroom']),
        recordingIncludedByDefault: z.boolean(),
        /** O pacote só se vende com licença de conteúdo dos participantes. */
        participantContentLicenseRequired: z.boolean(),
      })
      .readonly(),
    officialWorkshops: z
      .strictObject({
        onlineMinPaid: positive,
        onlineCapacity: positive,
        privateGroupCents: CentsSchema,
        onsiteMinPaidReference: positive,
        onsiteCapacity: positive,
        formationDeadlineHours: positive,
        continuationDays: positive,
        consultExportDays: positive,
        onsiteReferenceCondition: z.string().min(1),
      })
      .readonly(),
    officialWorkshopCancellation: z
      .strictObject({
        guaranteeDays: nonNegative,
        beforeStart: z.string().min(1),
        startedOrNoShow: z.string().min(1),
        providerFailure: z.string().min(1),
        processingTargetBusinessDays: positive,
      })
      .readonly(),
  })
  .readonly()
export type PreparedPricingRules = z.infer<typeof PreparedPricingRulesSchema>

/** Projeção administrativa somente leitura das tabelas preparadas e regras da mesma fonte. */
export const FamilyPreparedPricingViewSchema = z
  .strictObject({
    sourceSha256: Sha256Schema,
    sourceVersion: PolicyVersionSchema,
    approvalState: z.literal('hypothesis'),
    tables: z.array(PreparedPriceTableSchema).min(1).max(100).readonly(),
    rules: PreparedPricingRulesSchema,
  })
  .superRefine((view, ctx) => {
    if (new Set(view.tables.map((table) => table.code)).size !== view.tables.length)
      ctx.addIssue({ code: 'custom', path: ['tables'], message: 'Tabela repetida.' })
    for (const [index, table] of view.tables.entries())
      if (table.schedule.bands.at(-1)?.through !== null)
        ctx.addIssue({
          code: 'custom',
          path: ['tables', index],
          message: 'Tabela preparada precisa de faixa final aberta, sem lacuna de preço.',
        })
  })
  .readonly()
export type FamilyPreparedPricingView = z.infer<typeof FamilyPreparedPricingViewSchema>
