/**
 * MP-47 (29/12/2026): o primeiro nome de quem convidou, guardado com a concessão do presente do
 * link de convite (`scholarship:<resgate>`). Só o primeiro nome sai daqui (para o cartão das salas
 * da criança); a conta de quem convidou fica para a exclusão e nunca é lida para fora.
 */
export interface InviteGiftInviterRecord {
  /** `scholarship:<resgate>`, o `source_id` das matrículas do presente. */
  sourceId: string
  /** A conta que recebeu o presente. */
  userId: string
  /** O primeiro nome, já na régua do Core (`inviterFirstNameOf`). */
  firstName: string
  /** A conta de quem convidou, quando a pessoa tem conta (o embaixador sem conta não tem). */
  inviterAccountId: string | null
}

export interface InviteGiftInviterRepository {
  /** Guarda (ou troca) o nome da concessão. Idempotente pelo `sourceId`. */
  record(input: InviteGiftInviterRecord, now: Date): Promise<void>
  /** Os primeiros nomes guardados destas concessões, da mesma conta que recebeu o presente. */
  firstNamesOf(userId: string, sourceIds: readonly string[]): Promise<ReadonlyMap<string, string>>
}
