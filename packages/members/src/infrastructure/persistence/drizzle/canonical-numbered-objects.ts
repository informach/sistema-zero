import { randomUUID } from 'node:crypto'
import {
  CREATION_OBJECT_RELEASE_GRACE_MS,
  CREATION_UPLOAD_URL_TTL_SECONDS,
  creationStorageKey,
} from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { resolveCreationPartKey } from '@sistemazero/core/creations/studio-sealed-storage'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import type { CreationPartRef, ProductCreationTool } from '../../../domain/creations/creation'
import type { Database } from './db'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import {
  learningMoldaObjects,
  learningPintaCausalObjects,
  learningSonoraObjects,
  learningStudioSealedObjects,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

function locator(identity: LearningStorageIdentity, tool: ProductCreationTool, itemId: string) {
  const owner = learningSubjectCoordinates(identity)
  return { ...owner, audience: learningAudience(identity.kind), tool, itemId }
}
async function register(
  tx: Tx,
  identity: LearningStorageIdentity,
  tool: ProductCreationTool,
  itemId: string,
  objectKeys: readonly string[],
  notBefore: Date,
  budget: () => Promise<void>,
) {
  const owner = locator(identity, tool, itemId),
    prefix = `subject-creations/v1/${identity.kind}/`,
    physical = creationStorageKey(owner.userId, tool, itemId, 1, owner.audience),
    itemPrefix = prefix + physical.slice(0, physical.lastIndexOf('/') + 1),
    records = [...new Set(objectKeys)].map((key) => {
      if (
        !key.startsWith(itemPrefix) ||
        canonicalCreationObjectKey(identity, key.slice(prefix.length)) !== key
      )
        throw new Error('Referência canônica inválida.')
      return {
        id: randomUUID(),
        subjectKind: identity.kind,
        userId: owner.userId,
        accountId: owner.accountId,
        audience: owner.audience,
        itemId,
        objectKey: key,
        notBefore,
      }
    })
  if (!records.length) return
  await budget()
  if (tool === 'pinta')
    await tx
      .insert(learningPintaCausalObjects)
      .values(records.map((row) => ({ ...row, requiresFence: false })))
      .onConflictDoUpdate({
        target: learningPintaCausalObjects.objectKey,
        set: {
          notBefore: sql`greatest(${learningPintaCausalObjects.notBefore},excluded.not_before)`,
        },
      })
  else if (tool === 'studio')
    await tx
      .insert(learningStudioSealedObjects)
      .values(records)
      .onConflictDoUpdate({
        target: learningStudioSealedObjects.objectKey,
        set: {
          notBefore: sql`greatest(${learningStudioSealedObjects.notBefore},excluded.not_before)`,
        },
      })
  else if (tool === 'sonora')
    await tx
      .insert(learningSonoraObjects)
      .values(records)
      .onConflictDoUpdate({
        target: learningSonoraObjects.objectKey,
        set: { notBefore: sql`greatest(${learningSonoraObjects.notBefore},excluded.not_before)` },
      })
  else
    await tx
      .insert(learningMoldaObjects)
      .values(records)
      .onConflictDoUpdate({
        target: learningMoldaObjects.objectKey,
        set: { notBefore: sql`greatest(${learningMoldaObjects.notBefore},excluded.not_before)` },
      })
}

/**
 * Virada, lote V8: os objetos órfãos da pré-cópia entram na mesma fila de retirada canônica, pela
 * mesma conferência de endereço (`register`). A fila confere as referências vivas antes de apagar.
 */
export function registerCanonicalObjectRetirement(
  tx: Tx,
  identity: LearningStorageIdentity,
  input: {
    tool: ProductCreationTool
    itemId: string
    objectKeys: readonly string[]
    notBefore: Date
  },
  budget: () => Promise<void>,
) {
  return register(tx, identity, input.tool, input.itemId, input.objectKeys, input.notBefore, budget)
}

/** Antes de qualquer presign; reenvio nunca remove lease ou recibo de objeto já reclamado. */
export async function trackCanonicalNumberedReservation(
  tx: Tx,
  identity: LearningStorageIdentity,
  input: {
    tool: ProductCreationTool
    itemId: string
    revision: number
    missingParts: readonly CreationPartRef[]
    at: Date
  },
  budget: () => Promise<void>,
) {
  const owner = locator(identity, input.tool, input.itemId),
    keys = [
      creationStorageKey(owner.userId, input.tool, input.itemId, input.revision, owner.audience),
      ...input.missingParts.map((part) => resolveCreationPartKey(owner, part)),
    ].map((key) => canonicalCreationObjectKey(identity, key))
  await register(
    tx,
    identity,
    input.tool,
    input.itemId,
    keys,
    new Date(
      input.at.getTime() +
        CREATION_UPLOAD_URL_TTL_SECONDS * 1000 +
        CREATION_OBJECT_RELEASE_GRACE_MS,
    ),
    budget,
  )
}

/** Retirada após substituir/apagar referência, na mesma TX de conta/perfil/quota. */
export async function retireCanonicalCreationReferences(
  tx: Tx,
  identity: LearningStorageIdentity,
  input: {
    tool: ProductCreationTool
    itemId: string
    previousStorageRef: string | null
    previousParts: readonly CreationPartRef[]
    retainedStorageRef?: string | null
    retainedParts: readonly CreationPartRef[]
    at: Date
  },
  budget: () => Promise<void>,
) {
  const owner = locator(identity, input.tool, input.itemId),
    partKey = (part: CreationPartRef) =>
      canonicalCreationObjectKey(identity, resolveCreationPartKey(owner, part)),
    retained = new Set([input.retainedStorageRef, ...input.retainedParts.map(partKey)]),
    candidates = [input.previousStorageRef, ...input.previousParts.map(partKey)].filter(
      (key): key is string => key !== null && !retained.has(key),
    )
  await register(
    tx,
    identity,
    input.tool,
    input.itemId,
    candidates,
    new Date(input.at.getTime() + CREATION_OBJECT_RELEASE_GRACE_MS),
    budget,
  )
}
