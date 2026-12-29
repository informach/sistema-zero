/**
 * Matrículas de curso avulso por pagamento (crédito do curso, proposta Família). Uma linha por
 * matrícula ATIVA em `now`, de compra (`payment`), sem assinatura e fora de instituição.
 */
export type StandaloneCourseEntitlementRow = Readonly<{
  paymentId: string
  accountId: string
  offerId: string | null
  offerSlug: string
  name: string
  expiresAt: Date | null
}>

export interface StandaloneCoursePurchaseReader {
  listActive(
    accountIds: readonly string[],
    now: Date,
  ): Promise<readonly StandaloneCourseEntitlementRow[]>
}
