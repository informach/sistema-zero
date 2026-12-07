import { ForbiddenError } from '@sistemazero/core/http'
import { eq, sql } from 'drizzle-orm'
import type { LearningOwner } from '../../../domain/ports/learning-repository.port'
import { isAdultNamespaceClosed } from './adult-namespace-lifecycle'
import type { Database } from './db'
import { lockInstitutionalSubjectOn } from './institutional-subject-origin'
import { accountDeletionFences } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Account → owner → block/lesson, in the same order as purge and broadcast delivery. */
export async function lockLearningOwner(
  tx: Transaction,
  owner: Pick<LearningOwner, 'userId' | 'accountId'> & {
    /** Com o dono adulto declarado, a remoção adulta concluída também fecha a escrita (002). */
    subjectKind?: LearningOwner['subjectKind']
  },
  options: { allowDeleted?: boolean } = {},
): Promise<void> {
  if (owner.accountId === null) {
    await lockInstitutionalSubjectOn(tx, owner.userId, options)
    return
  }
  // Covers a profile created after the deletion job enumerated the account's children.
  if (owner.accountId !== null)
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${owner.accountId}`}, 0))`,
    )
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${owner.userId}`}, 0))`,
  )
  // Storage cleanup still has to retire pending copies after account deletion.
  if (options.allowDeleted || owner.accountId === null) return
  const [fence] = await tx
    .select({ accountId: accountDeletionFences.accountId })
    .from(accountDeletionFences)
    .where(eq(accountDeletionFences.accountId, owner.accountId))
    .limit(1)
  if (fence) throw new ForbiddenError('Esta conta foi excluída.')
  // Remoção adulta V2 (Reviews046, 002, 07/12/2026): o recibo do par fecha o namespace adulto. O
  // escritor que esperou a trava da purga e chega depois do recibo é recusado, em vez de recriar o
  // dado do adulto. Só o sujeito adulto declarado: o perfil de UUID igual é outro sujeito.
  if (
    owner.subjectKind === 'adult_account' &&
    owner.userId === owner.accountId &&
    (await isAdultNamespaceClosed(tx, owner.accountId))
  )
    throw new ForbiddenError('Este acesso adulto foi encerrado.')
}
