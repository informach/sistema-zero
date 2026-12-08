import { eq, inArray, or } from 'drizzle-orm'
import type { UserDataPurgeRepository } from '../../../domain/ports/user-data-purge-repository.port'
import type { Database } from './db'
import { lockLearningSubject } from './learning-subject-lock'
import { retirePendingStudioReservations } from './retire-studio-reservations'
import {
  accountDeletionFences,
  appeals,
  communityAgreementReceipts,
  moderationSeen,
  mutesBans,
  profileMergeReceipts,
  reactions,
  readState,
} from './schema'
import { lockStudioAccount } from './thread.repository'

/**
 * Purga o estado de interação do usuário (reações, leitura, mutes/bans) e o livro da junção do
 * perfil da escola dos perfis da conta (lote M) numa transação. Conteúdo autorado (threads/comments) NÃO é tocado — é histórico
 * imutável (`author_id` é snapshot do auth, sem FK).
 */
export class DrizzleUserDataPurgeRepository implements UserDataPurgeRepository {
  constructor(private readonly db: Database) {}

  async isFenced(accountId: string): Promise<boolean> {
    const [fence] = await this.db
      .select({ accountId: accountDeletionFences.accountId })
      .from(accountDeletionFences)
      .where(eq(accountDeletionFences.accountId, accountId))
      .limit(1)
    return Boolean(fence)
  }

  async purgeForUser(userIds: string[], accountId: string): Promise<void> {
    const owners = [...userIds]
    const retiredAt = new Date()
    await this.db.transaction(async (tx) => {
      await lockLearningSubject(tx, { kind: 'adult_account', accountId })
      await lockStudioAccount(tx, accountId)
      await tx.insert(accountDeletionFences).values({ accountId }).onConflictDoNothing()
      // Retire only unpublished intents. Public history keeps its canonical thread status.
      await retirePendingStudioReservations(tx, accountId, owners, retiredAt)
      await tx
        .delete(communityAgreementReceipts)
        .where(eq(communityAgreementReceipts.accountId, accountId))
      await tx.delete(reactions).where(inArray(reactions.userId, owners))
      await tx.delete(readState).where(inArray(readState.userId, owners))
      await tx.delete(mutesBans).where(inArray(mutesBans.userId, owners))
      // Retorno da moderação (lote 7): o texto do pedido de revisão e a marca de "visto" são da pessoa.
      await tx.delete(appeals).where(inArray(appeals.authorId, owners))
      await tx.delete(moderationSeen).where(inArray(moderationSeen.userId, owners))
      // Lote M: o livro da junção do perfil da escola (cópias das linhas dos perfis da conta).
      await tx
        .delete(profileMergeReceipts)
        .where(
          or(
            inArray(profileMergeReceipts.sourceProfileId, owners),
            inArray(profileMergeReceipts.targetProfileId, owners),
          ),
        )
    })
  }
}
