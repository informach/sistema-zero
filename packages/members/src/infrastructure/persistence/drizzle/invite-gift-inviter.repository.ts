import { and, eq, inArray } from 'drizzle-orm'
import type {
  InviteGiftInviterRecord,
  InviteGiftInviterRepository,
} from '../../../domain/ports/invite-gift-inviter-repository.port'
import type { Database } from './db'
import { inviteGiftInviters } from './schema'

/** Teto de concessões lidas de uma vez (um sujeito tem poucas; o resto é defeito de chamada). */
const MAX_SOURCES = 100

/** MP-47 (29/12/2026): o primeiro nome de quem convidou, por concessão do presente. */
export class DrizzleInviteGiftInviterRepository implements InviteGiftInviterRepository {
  constructor(private readonly db: Database) {}

  async record(input: InviteGiftInviterRecord, now: Date): Promise<void> {
    await this.db
      .insert(inviteGiftInviters)
      .values({
        sourceId: input.sourceId,
        userId: input.userId,
        firstName: input.firstName,
        inviterAccountId: input.inviterAccountId,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: inviteGiftInviters.sourceId,
        // A concessão é de uma conta só: outra conta com o mesmo resgate nunca troca a linha.
        set: {
          firstName: input.firstName,
          inviterAccountId: input.inviterAccountId,
          updatedAt: now,
        },
        setWhere: eq(inviteGiftInviters.userId, input.userId),
      })
  }

  async firstNamesOf(
    userId: string,
    sourceIds: readonly string[],
  ): Promise<ReadonlyMap<string, string>> {
    const ids = [...new Set(sourceIds)].slice(0, MAX_SOURCES)
    if (!ids.length) return new Map()
    const rows = await this.db
      .select({ sourceId: inviteGiftInviters.sourceId, firstName: inviteGiftInviters.firstName })
      .from(inviteGiftInviters)
      .where(and(eq(inviteGiftInviters.userId, userId), inArray(inviteGiftInviters.sourceId, ids)))
    return new Map(rows.map((row) => [row.sourceId, row.firstName]))
  }
}
