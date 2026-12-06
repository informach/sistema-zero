import type { PlanChangeCreditInput } from '@sistemazero/core/family-plan'
import type { Address } from '../../domain/value-objects/customer'

/**
 * Comando de criação de assinatura (cartão). Como em `ProcessPaymentCommand`, os
 * dados chegam validados no formato na borda (TypeBox) e o domínio revalida as
 * invariantes. `requestHash` é o fingerprint do corpo (idempotência).
 */
export interface CreateSubscriptionCommand {
  planChangeCredit?: PlanChangeCreditInput
  consumerId: string
  idempotencyKey: string
  requestHash: string
  amountInCents: number
  /** First charge only; amountInCents remains the full recurring price. */
  firstChargeAmountInCents?: number
  /**
   * Reserva do crédito do curso avulso que financia a redução da primeira cobrança (plano mensal
   * da família). Exige `firstChargeAmountInCents` e reserva iniciada para o pedido, do mesmo consumidor
   * financeiro autenticado; o Gateway controla separadamente o cliente lógico da borda.
   */
  courseCreditId?: string
  /** Intervalo entre cobranças, em meses (≥ 1). */
  intervalMonths: number
  /** Total de cobranças; ausente/null = ilimitado. */
  repeats?: number | null
  description?: string
  customer?: {
    name: string
    email: string
    document: string
    phone?: string
    address?: Address
    /** Data de nascimento (YYYY-MM-DD), exigida pela Efí no cartão. */
    birth?: string
  }
  card?: {
    /** Token de pagamento gerado no browser (PCI) — de vida curta, usado 1x. */
    token: string
    brand: string
    last4: string
  }
  metadata?: Record<string, unknown>
}
