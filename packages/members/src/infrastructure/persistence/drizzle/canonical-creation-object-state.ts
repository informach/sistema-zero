import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import { CreationObjectNotPromotableError } from '../../../domain/creations/creation-object-state.errors'
import { canonicalCreationRetirementReceipts } from './canonical-creation-retirement.schema'
import type { Database } from './db'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import {
  learningMoldaObjects,
  learningPintaCausalObjects,
  learningSonoraObjects,
  learningStudioSealedObjects,
} from './schema'

/**
 * Só stores canônicos, na mesma TX e depois dos locks conta/perfil/quota do escritor/claim.
 * A primeira reclamação é uma cerca monotônica: liberar o lease para retry nunca
 * torna promovível um objeto cujo DELETE já pode ter ocorrido.
 */
export async function assertCanonicalCreationObjectsPromotable(
  tx: Pick<Database, 'execute'>,
  input: {
    identity: LearningStorageIdentity
    tool: 'pinta' | 'studio' | 'molda' | 'sonora'
    objectKeys: readonly string[]
    beforeSql: () => Promise<void>
  },
) {
  const identity = LearningStorageIdentitySchema.parse(input.identity),
    owner = learningSubjectCoordinates(identity),
    tool = z.enum(['pinta', 'studio', 'molda', 'sonora']).parse(input.tool),
    keys = z.array(z.string().min(1).max(1024)).min(1).max(4096).parse(input.objectKeys)
  if (new Set(keys).size !== keys.length) throw new CreationObjectNotPromotableError()
  const canonicalPrefix = `subject-creations/v1/${identity.kind}/`,
    physicalPrefix = `creations/${identity.kind === 'adult_account' ? 'adult/' : ''}${owner.userId}/${tool}/`
  for (const key of keys) {
    try {
      if (
        !key.startsWith(canonicalPrefix + physicalPrefix) ||
        canonicalCreationObjectKey(identity, key.slice(canonicalPrefix.length)) !== key
      )
        throw new CreationObjectNotPromotableError()
    } catch {
      throw new CreationObjectNotPromotableError()
    }
  }
  const objects =
      tool === 'pinta'
        ? learningPintaCausalObjects
        : tool === 'studio'
          ? learningStudioSealedObjects
          : tool === 'sonora'
            ? learningSonoraObjects
            : learningMoldaObjects,
    r = canonicalCreationRetirementReceipts
  await input.beforeSql()
  const denied =
    await tx.execute(sql`with proposed as (select value as key from jsonb_array_elements_text(${JSON.stringify(keys)}::jsonb))
    select 1 from proposed p left join ${objects} o on o.object_key=p.key
      and o.subject_kind=${identity.kind} and o.subject_id=${owner.userId}::uuid
      and o.creator_account_snapshot_id=${owner.accountId}::uuid
    where o.id is null or o.attempts > 0 or o.locked_at is not null or exists(select 1 from ${r}
      where ${r.tool}=${tool} and ${r.subjectKind}=${identity.kind} and ${r.subjectId}=${owner.userId}::uuid
        and ${r.creatorAccountSnapshotId}=${owner.accountId}::uuid
        and ${r.objectKeySha256}=encode(sha256(convert_to(p.key,'UTF8')),'hex')) limit 1`)
  if (denied.length) throw new CreationObjectNotPromotableError()
}
