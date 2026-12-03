import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { learningSubjectCoordinates } from '../../src/infrastructure/persistence/drizzle/learning-subject-coordinates'

/** Fixture SQL explícita, não autoridade Auth/produtiva; jamais chamada pelo harness global. */
export async function insertCreationSubjectGenerationFixture(
  db: Pick<Database, 'execute'>,
  input: { identity: LearningStorageIdentity; authCreatedAtUTC6: string; acceptedAt: Date },
) {
  const identity = LearningStorageIdentitySchema.parse(input.identity),
    owner = learningSubjectCoordinates(identity),
    birth = z.iso.datetime({ precision: 6 }).parse(input.authCreatedAtUTC6),
    at = z.date().parse(input.acceptedAt)
  await db.execute(sql`with fixture as (
    select ${identity.kind}::text as subject_kind,${owner.userId}::uuid as subject_id,
      ${owner.accountId}::uuid as creator_account_snapshot_id,${birth}::timestamptz as auth_created_at,
      encode(sha256(convert_to('fixture-sql-generation-not-auth-authority','UTF8')),'hex') as source_frame_sha256,
      ${at.toISOString()}::timestamptz as accepted_at
  ) insert into members.creation_subject_generations
    (subject_kind,subject_id,creator_account_snapshot_id,auth_created_at,generation_hash,source_frame_sha256,accepted_at)
    select f.subject_kind,f.subject_id,f.creator_account_snapshot_id,f.auth_created_at,
      encode(sha256(convert_to(jsonb_build_array('creation-subject-generation-v1',f.subject_kind,f.subject_id,
        f.creator_account_snapshot_id,to_char(f.auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))::text,'UTF8')),'hex'),
      f.source_frame_sha256,f.accepted_at from fixture f on conflict(subject_kind,subject_id) do nothing`)
  const [row] = await db.execute<{
    origin: string
    birth: string
  }>(sql`select creator_account_snapshot_id as origin,
    to_char(auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as birth
    from members.creation_subject_generations where subject_kind=${identity.kind} and subject_id=${owner.userId}::uuid`)
  if (!row || row.origin !== owner.accountId || row.birth !== birth)
    throw new Error('A fixture não pode substituir ou adotar outra geração de criação.')
}
