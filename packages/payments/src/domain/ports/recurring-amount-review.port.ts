/**
 * Leitura da fila da equipe: assinaturas com uma mudança de valor recorrente em `REVIEW`
 * (proposta Família, extras na mensalidade). Só ids; o serviço carrega cada agregado pelo
 * repositório e confere com o leitor estrito.
 */
export interface RecurringAmountReviewQuery {
  listSubscriptionIdsInReview(limit: number): Promise<string[]>
}
