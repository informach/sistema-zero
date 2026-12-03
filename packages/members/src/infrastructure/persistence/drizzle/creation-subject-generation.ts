import { sql } from 'drizzle-orm'
import { CreationSubjectGenerationConflictError } from '../../../domain/creations/creation-subject-generation.errors'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import {
  insertCreationSubjectGenerationOn,
  readCreationSubjectGenerationOn,
} from './creation-subject-generation-sql'
import type { Database } from './db'
import type { LearningStorageSqlBudget } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'

/** Chamar depois de conta/perfil/quota em escrita; leitura não cria/adota âncoras ou perfis. */
export async function qualifyCreationSubjectGeneration(
  tx: Pick<Database, 'execute'>,
  context: LearningCreationContext,
  write: boolean,
  budget: LearningStorageSqlBudget,
) {
  context.assertCurrent()
  const identity = context.identity,
    owner = learningSubjectCoordinates(identity),
    birth = context.authCreatedAtUTC6,
    beforeSql = async () => {
      context.assertCurrent()
      await budget()
      context.assertCurrent()
    }
  if (write)
    await insertCreationSubjectGenerationOn(
      tx,
      {
        identity,
        authCreatedAtUTC6: birth,
        sourceFrameSha256: context.sourceFrameSha256,
        acceptedAt: new Date(context.assertCurrent()),
      },
      beforeSql,
    )
  const row = await readCreationSubjectGenerationOn(tx, identity, beforeSql)
  if (row) {
    if (row.origin !== owner.accountId || row.birth !== birth || row.hashValid !== true)
      throw new CreationSubjectGenerationConflictError()
    context.assertCurrent()
    return
  }
  if (write) throw new CreationSubjectGenerationConflictError()
  await beforeSql()
  const invalid = await tx.execute(sql`select 1 from (
    select subject_kind,subject_id from members.learning_creations
    union all select subject_kind,subject_id from members.learning_creation_inventory_floors
    union all select subject_kind,subject_id from members.learning_studio_sealed_heads
    union all select subject_kind,subject_id from members.learning_studio_sealed_objects
    union all select subject_kind,subject_id from members.learning_pinta_causal_units
    union all select subject_kind,subject_id from members.learning_pinta_causal_objects
  ) facts where subject_kind=${identity.kind} and subject_id=${owner.userId}::uuid limit 1`)
  if (invalid.length) throw new CreationSubjectGenerationConflictError()
  context.assertCurrent()
}
