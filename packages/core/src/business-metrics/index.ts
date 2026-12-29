import { z } from 'zod'

/**
 * Leituras de negócio para os Indicadores (proposta de melhoria do admin, Lote 12). Contas de
 * teste ficam fora de toda conta (receita, coorte, saídas e conversões); o motivo de saída é o
 * que a família escolhe ao cancelar pela conta, e a origem do cancelamento vem da auditoria que o
 * Payments já grava.
 */

export const EXIT_REASONS = [
  'preco',
  'pouco_uso',
  'perdeu_interesse',
  'sem_tempo',
  'problema_tecnico',
  'outro',
] as const
export type ExitReason = (typeof EXIT_REASONS)[number]

export const EXIT_REASON_LABELS: Record<ExitReason, string> = {
  preco: 'O preço pesou',
  pouco_uso: 'A família usou pouco',
  perdeu_interesse: 'A criança perdeu o interesse',
  sem_tempo: 'Falta de tempo',
  problema_tecnico: 'Problema técnico',
  outro: 'Outro motivo',
}

/** O motivo que a família escolhe ao cancelar pela conta (opcional). */
export const exitReasonInputSchema = z.object({ reason: z.enum(EXIT_REASONS) }).strict()

export const CANCELLATION_ORIGINS = [
  'CUSTOMER',
  'ADMIN',
  'CONSUMER',
  'NONPAYMENT',
  'EXTERNAL',
  'SCHEDULE_COMPLETED',
  'PLAN_CHANGE',
] as const
export type CancellationOriginKey = (typeof CANCELLATION_ORIGINS)[number]

export const CANCELLATION_ORIGIN_LABELS: Record<CancellationOriginKey, string> = {
  CUSTOMER: 'A família cancelou',
  ADMIN: 'A equipe cancelou',
  CONSUMER: 'Cancelado pelo sistema',
  NONPAYMENT: 'Falta de pagamento',
  EXTERNAL: 'Cancelado na operadora',
  SCHEDULE_COMPLETED: 'Fim do período contratado',
  PLAN_CHANGE: 'Troca de plano',
}

const uuid = z.string().uuid()
const instant = z.string().datetime()
const cents = z.number().int().min(0)
const amount = z.number().int().min(0)

export const metricsExclusionViewSchema = z
  .object({
    id: uuid,
    accountUserId: uuid.nullable(),
    email: z.string().nullable(),
    reason: z.string(),
    markedBy: z.object({ userId: uuid, name: z.string() }).strict(),
    markedAt: instant,
  })
  .strict()
export type MetricsExclusionView = z.infer<typeof metricsExclusionViewSchema>

export const metricsExclusionListSchema = z
  .object({ exclusions: z.array(metricsExclusionViewSchema) })
  .strict()

/** Marcar uma conta de teste: pela conta, pelo e-mail ou pelos dois, com o motivo. */
export const metricsExclusionInputSchema = z
  .object({
    accountUserId: uuid.nullable().default(null),
    email: z.string().trim().toLowerCase().email().max(320).nullable().default(null),
    reason: z.string().trim().min(3, 'Escreva o motivo em poucas palavras.').max(200),
  })
  .strict()
  .refine((input) => input.accountUserId !== null || input.email !== null, {
    message: 'Informe a conta ou o e-mail.',
  })
export type MetricsExclusionInput = z.infer<typeof metricsExclusionInputSchema>

export const businessStatsSchema = z
  .object({
    window: z.object({ from: instant, to: instant }).strict(),
    /** Quantas contas de teste estão fora das contas. */
    excludedAccounts: amount,
    /**
     * As famílias ativas contadas uma vez só, somando assinaturas e planos pagos à vista (a família
     * com duas assinaturas, ou plano e assinatura, é uma). Opcional: um Payments anterior não manda.
     */
    activeFamilies: amount.optional(),
    /** Assinaturas ativas por oferta e periodicidade, com o equivalente mensal. */
    activeByPlan: z.array(
      z
        .object({
          offerId: z.string().nullable(),
          intervalMonths: z.number().int().min(1),
          families: amount,
          monthlyEquivalentCents: cents,
        })
        .strict(),
    ),
    /** Planos pagos à vista (12 meses): compras dos últimos 12 meses, valor ÷ 12 por mês. */
    prepaid: z.array(
      z.object({ offerId: z.string(), families: amount, monthlyEquivalentCents: cents }).strict(),
    ),
    /** Coorte por mês de entrada (só quem pagou o primeiro ciclo), os 12 meses mais recentes. */
    cohorts: z.array(
      z
        .object({
          month: z.string().regex(/^\d{4}-\d{2}$/),
          started: amount,
          active: amount,
          canceled: amount,
        })
        .strict(),
    ),
    exits: z
      .object({
        total: amount,
        byOrigin: z.array(
          z.object({ origin: z.enum(CANCELLATION_ORIGINS).nullable(), count: amount }).strict(),
        ),
        byReason: z.array(
          z.object({ reason: z.enum(EXIT_REASONS).nullable(), count: amount }).strict(),
        ),
      })
      .strict(),
    charges: z
      .object({
        failed: amount,
        expired: amount,
        refunded: amount,
        openRecoveryCases: amount,
      })
      .strict(),
    /** Compra avulsa (por oferta) que virou assinatura em até 180 dias, e quantas usaram crédito. */
    oneTimeToSubscription: z.array(
      z
        .object({
          offerId: z.string().nullable(),
          buyers: amount,
          subscribedWithin180: amount,
          /** null: não há atribuição factual completa do crédito desta compra à assinatura. */
          usedCredit: amount.nullable(),
        })
        .strict(),
    ),
  })
  .strict()
export type BusinessStats = z.infer<typeof businessStatsSchema>

/**
 * Visitas qualificadas e compras por origem (fonte e campanha), como o funil já mede: sessões que
 * começaram no período e compras em até 7 dias. Sem visita registrada, `available` é falso e o
 * cartão diz isso, sem inventar denominador.
 */
export const campaignConversionSchema = z
  .object({
    window: z.object({ from: instant, to: instant }).strict(),
    available: z.boolean(),
    summary: z.object({ sessions: amount, paid: amount }).strict(),
    campaigns: z.array(
      z
        .object({
          source: z.string().nullable(),
          campaign: z.string().nullable(),
          sessions: amount,
          paid: amount,
        })
        .strict(),
    ),
  })
  .strict()
export type CampaignConversion = z.infer<typeof campaignConversionSchema>

export const campaignConversionInputSchema = z
  .object({
    from: instant,
    to: instant,
    /** E-mails de teste: as compras deles não contam. */
    excludeEmails: z.array(z.string().trim().toLowerCase().email()).max(500).default([]),
  })
  .strict()

/** "Plano mensal", "Plano de 12 meses" ou "A cada N meses". */
export function intervalLabel(months: number): string {
  if (months === 1) return 'Mensal'
  if (months === 12) return '12 meses'
  return `A cada ${months} meses`
}
