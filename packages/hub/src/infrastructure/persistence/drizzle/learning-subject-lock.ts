import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import { PostingNotAllowedError } from '../../../domain/hub-errors'
import type { Database } from './db'
import { accountDeletionFences, adultRemovalPeerReceipts } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Namespace explícito antes de reserva/conteúdo; o UUID de um perfil não é uma conta. */
export async function lockLearningSubject(tx: Transaction, subject: LearningStorageIdentity) {
  const key = subject.kind === 'adult_account' ? subject.accountId : subject.profileId
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`hub-learning-subject:${subject.kind}:${key}`},0))`,
  )
}

/** Chamado sob o mesmo lock da purga. O criador histórico não encerra um perfil infantil. */
export async function assertLearningSubjectOpen(
  tx: Transaction,
  subject: LearningStorageIdentity,
  beforeSql: () => Promise<void> = async () => {},
) {
  if (subject.kind !== 'adult_account') return
  await beforeSql()
  const [terminal] = await tx
    .select({ id: adultRemovalPeerReceipts.operationId })
    .from(adultRemovalPeerReceipts)
    .where(eq(adultRemovalPeerReceipts.targetAccountId, subject.accountId))
    .limit(1)
  await beforeSql()
  const [legacyFence] = await tx
    .select({ id: accountDeletionFences.accountId })
    .from(accountDeletionFences)
    .where(eq(accountDeletionFences.accountId, subject.accountId))
    .limit(1)
  if (terminal || legacyFence)
    throw new PostingNotAllowedError('A aprendizagem desta conta foi encerrada.')
}
