/**
 * Lote FK (07/12/2026): as Maestrias saíram (sem envio, fila, revisão nem prêmio). Fica só o
 * formato da revisão já gravada em `members.mastery_reviews`, que o members ainda lê como histórico
 * na projeção da Jornada (sai com ela).
 */
export interface MasteryReviewInput {
  criteria: { criterionId: string; result: 'approved' | 'revise'; feedback: string }[]
  feedback: string
  credits: { requirementId: string; reason: string }[]
}
