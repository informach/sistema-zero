import { sql } from 'drizzle-orm'
import { CreationSubjectGenerationConflictError } from '../../../domain/creations/creation-subject-generation.errors'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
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
  if (write) {
    await beforeSql()
    await tx.execute(sql`with proposed as (select ${identity.kind}::text as subject_kind,${owner.userId}::uuid as subject_id,
      ${owner.accountId}::uuid as creator_account_snapshot_id,${birth}::timestamptz as auth_created_at,
      ${context.sourceFrameSha256}::text as source_frame_sha256,${new Date(context.assertCurrent()).toISOString()}::timestamptz as accepted_at)
      insert into members.creation_subject_generations
        (subject_kind,subject_id,creator_account_snapshot_id,auth_created_at,generation_hash,source_frame_sha256,accepted_at)
      select p.subject_kind,p.subject_id,p.creator_account_snapshot_id,p.auth_created_at,
        encode(sha256(convert_to(jsonb_build_array('creation-subject-generation-v1',p.subject_kind,p.subject_id,
          p.creator_account_snapshot_id,to_char(p.auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))::text,'UTF8')),'hex'),
        p.source_frame_sha256,p.accepted_at from proposed p on conflict(subject_kind,subject_id) do nothing`)
  }
  await beforeSql()
  const [row] = await tx.execute<{
    origin: string
    birth: string
    hashValid: boolean
  }>(sql`select creator_account_snapshot_id as origin,
    to_char(auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as birth,
    generation_hash=encode(sha256(convert_to(jsonb_build_array('creation-subject-generation-v1',subject_kind,subject_id,
      creator_account_snapshot_id,to_char(auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))::text,'UTF8')),'hex') as "hashValid"
    from members.creation_subject_generations where subject_kind=${identity.kind} and subject_id=${owner.userId}::uuid`)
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
