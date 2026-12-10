import { sql } from 'drizzle-orm'
import type { Database } from './db'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/**
 * Só o que a ordem das travas usa: o tipo, o id e o criador. Aceita `LearningStorageIdentity`,
 * `InstitutionalLearnerStorageIdentity` e o sujeito do apagamento das criações (peça 1).
 */
type LockableCreationSubject =
  | { readonly kind: 'adult_account'; readonly accountId: string }
  | {
      readonly kind: 'learner_profile'
      readonly profileId: string
      readonly creatorAccountSnapshotId: string | null
    }
/** Ordem única A → perfil → quota. Não concede acesso, materializa perfil ou ignora sua remoção. */
export async function lockCanonicalSubject(
  tx: Tx,
  identity: LockableCreationSubject,
  beforeSql: () => Promise<void> = async () => {},
) {
  const id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    origin =
      identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId
  if (origin !== null) {
    await beforeSql()
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${origin}`},0))`,
    )
  }
  if (identity.kind === 'learner_profile') {
    await beforeSql()
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`learner-profile:${id}`},0))`,
    )
  }
  await beforeSql()
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${id}`},0))`)
}
