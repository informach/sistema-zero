import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/**
 * Medição agregada do Jogo de Treino (estudo de 04/12/2026, seção 9): serve à equipe para decidir
 * o desenho, nunca para dar nota à criança. O player manda rodadas jogadas e tempo por etapa; o
 * Members soma em contadores por revisão, variante, etapa e dia, SEM o perfil. Perguntas fora do
 * jogo e a comparação justa dependem do conteúdo piloto e ainda não têm contrato.
 */
export const ACTIVITY_MEASUREMENT_ITEMS_MAX = 60
/** Uma fatia de tempo numa etapa: até 30 minutos (o player corta antes de mandar). */
export const ACTIVITY_MEASUREMENT_SECONDS_MAX = 1_800
/** O relatório da equipe olha os últimos 90 dias. */
export const ACTIVITY_MEASUREMENT_REPORT_DAYS = 90

const RoundMeasurementSchema = z.strictObject({
  kind: z.literal('round'),
  stepId: IdentityUuidSchema,
  /** Fase observada na coleta; telemetria declarada, não prova de conclusão. */
  afterCompletion: z.boolean(),
  correct: z.boolean(),
  firstTry: z.boolean(),
})
const TimeMeasurementSchema = z.strictObject({
  kind: z.literal('time'),
  stepId: IdentityUuidSchema,
  afterCompletion: z.boolean(),
  seconds: z.number().int().min(1).max(ACTIVITY_MEASUREMENT_SECONDS_MAX),
})
export const ActivityMeasurementSchema = z.discriminatedUnion('kind', [
  RoundMeasurementSchema,
  TimeMeasurementSchema,
])
export type ActivityMeasurement = z.infer<typeof ActivityMeasurementSchema>

export const ActivityMeasurementsCommandSchema = z
  .strictObject({
    items: z.array(ActivityMeasurementSchema).min(1).max(ACTIVITY_MEASUREMENT_ITEMS_MAX).readonly(),
  })
  .superRefine((command, ctx) => {
    command.items.forEach((item, index) => {
      // Acertar de primeira é um acerto: o jogo nunca manda o contrário.
      if (item.kind === 'round' && item.firstTry && !item.correct)
        ctx.addIssue({ code: 'custom', path: ['items', index], message: 'Rodada inválida.' })
    })
  })
  .readonly()
export type ActivityMeasurementsCommand = z.infer<typeof ActivityMeasurementsCommandSchema>

export const ActivityMeasurementsReceiptSchema = z
  .strictObject({ recorded: z.number().int().min(0).max(ACTIVITY_MEASUREMENT_ITEMS_MAX) })
  .readonly()
export type ActivityMeasurementsReceipt = z.infer<typeof ActivityMeasurementsReceiptSchema>

const Count = z.number().int().min(0)
export const ActivityMeasurementRowSchema = z
  .strictObject({
    revisionId: IdentityUuidSchema,
    revisionNumber: z.number().int().min(1),
    variantId: IdentityUuidSchema,
    stepId: IdentityUuidSchema,
    stage: z.enum(['explore', 'create', 'test', 'play', 'close']),
    /** Fase declarada na coleta; não comprova retorno nem participação individual. */
    afterCompletion: z.boolean(),
    rounds: Count,
    correctRounds: Count,
    firstTryRounds: Count,
    seconds: Count,
    timeReports: Count,
    /** Em quantos dias houve registro (nunca quantas crianças: não guardamos o perfil). */
    days: Count,
  })
  .refine((row) => row.firstTryRounds <= row.correctRounds && row.correctRounds <= row.rounds)
  .readonly()
export type ActivityMeasurementRow = z.infer<typeof ActivityMeasurementRowSchema>

export const ActivityMeasurementReportSchema = z
  .strictObject({
    activityId: IdentityUuidSchema,
    since: z.iso.date(),
    rows: z.array(ActivityMeasurementRowSchema).readonly(),
  })
  .readonly()
export type ActivityMeasurementReport = z.infer<typeof ActivityMeasurementReportSchema>
