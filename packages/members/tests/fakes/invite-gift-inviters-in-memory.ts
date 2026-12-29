import type {
  InviteGiftInviterRecord,
  InviteGiftInviterRepository,
} from '../../src/domain/ports/invite-gift-inviter-repository.port'

/** MP-47 (29/12/2026): os nomes de quem convidou, em memória (a mesma regra do Drizzle). */
export class InMemoryInviteGiftInviterRepository implements InviteGiftInviterRepository {
  readonly rows = new Map<string, InviteGiftInviterRecord & { updatedAt: Date }>()

  async record(input: InviteGiftInviterRecord, now: Date): Promise<void> {
    const current = this.rows.get(input.sourceId)
    // A concessão é de uma conta só: outra conta com o mesmo resgate nunca troca a linha.
    if (current && current.userId !== input.userId) return
    this.rows.set(input.sourceId, { ...input, updatedAt: now })
  }

  async firstNamesOf(
    userId: string,
    sourceIds: readonly string[],
  ): Promise<ReadonlyMap<string, string>> {
    const names = new Map<string, string>()
    for (const id of sourceIds) {
      const row = this.rows.get(id)
      if (row && row.userId === userId) names.set(id, row.firstName)
    }
    return names
  }
}
