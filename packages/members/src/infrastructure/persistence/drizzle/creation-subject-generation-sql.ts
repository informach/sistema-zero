import { Sha256Schema } from '@sistemazero/core/contracts'
import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from './db'
import { learningSubjectCoordinates } from './learning-subject-coordinates'

/** Primitiva privada de persistência. Cada chamador mantém seu propósito/autorização/locks. */
export async function insertCreationSubjectGenerationOn(
  tx: Pick<Database, 'execute'>,
  input: {
    identity: LearningStorageIdentity
    authCreatedAtUTC6: string
    sourceFrameSha256: string
    acceptedAt: Date
  },
  beforeSql: () => Promise<void>,
) {
  const identity = LearningStorageIdentitySchema.parse(input.identity),
    owner = learningSubjectCoordinates(identity),
    birth = z.iso.datetime({ precision: 6 }).parse(input.authCreatedAtUTC6),
    frame = Sha256Schema.parse(input.sourceFrameSha256),
    accepted = z.date().parse(input.acceptedAt)
  await beforeSql()
  await tx.execute(sql`with proposed as (select ${identity.kind}::text as subject_kind,${owner.userId}::uuid as subject_id,
    ${owner.accountId}::uuid as creator_account_snapshot_id,${birth}::timestamptz as auth_created_at,
    ${frame}::text as source_frame_sha256,${accepted.toISOString()}::timestamptz as accepted_at)
    insert into members.creation_subject_generations
      (subject_kind,subject_id,creator_account_snapshot_id,auth_created_at,generation_hash,source_frame_sha256,accepted_at)
    select p.subject_kind,p.subject_id,p.creator_account_snapshot_id,p.auth_created_at,
      encode(sha256(convert_to(jsonb_build_array('creation-subject-generation-v1',p.subject_kind,p.subject_id,
        p.creator_account_snapshot_id,to_char(p.auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))::text,'UTF8')),'hex'),
      p.source_frame_sha256,p.accepted_at from proposed p on conflict(subject_kind,subject_id) do nothing`)
}

export async function readCreationSubjectGenerationOn(
  tx: Pick<Database, 'execute'>,
  input: LearningStorageIdentity,
  beforeSql: () => Promise<void>,
) {
  const identity = LearningStorageIdentitySchema.parse(input),
    owner = learningSubjectCoordinates(identity)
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
  return row
}
