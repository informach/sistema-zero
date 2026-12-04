/** Qual restrição de unicidade recusou a gravação (ou nenhuma). */
export type CourseCreditUniqueViolation = 'claim' | 'operation' | 'family' | null

/**
 * Achar o pagamento do curso que guarda uma reserva do crédito (por operação do consumidor ou
 * pelo id da reserva), inclusive depois de arquivada. Só devolve o id: o estado é relido no agregado.
 */
export interface CourseCreditLookup {
  paymentIdByOperation(consumerId: string, operationId: string): Promise<string | null>
  paymentIdByClaim(consumerId: string, claimId: string): Promise<string | null>
  /** Traduz a recusa de unicidade do banco ao gravar a reserva. */
  uniqueViolation(error: unknown): CourseCreditUniqueViolation
}
