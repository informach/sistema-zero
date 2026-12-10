import {
  PintaLessonDraftSealProofSchema,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import type { CreationRecord, CreationTool } from './creation'

type Decision =
  | { ok: true; storageRef: string }
  | { ok: false }
  | { ok: false; reason: 'manifest-mismatch' }
  | { ok: false; reason: 'client-outdated'; requiredVersion: number }

/** Called under the existing owner/row lock, before the idempotent commit branch. */
export function authorizePintaLessonSeal(
  row: CreationRecord,
  input: {
    userId: string
    tool: CreationTool
    itemId: string
    revision: number
    storageRef: string
    audience: 'kids' | 'adult'
    pintaLessonProof?: unknown
    otherProof: boolean
  },
): Decision {
  const mismatch = { ok: false, reason: 'manifest-mismatch' } as const
  if (input.tool !== 'lesson-pinta')
    return input.pintaLessonProof === undefined
      ? { ok: true, storageRef: input.storageRef }
      : mismatch
  const requiredVersion = Math.max(row.formatVersion, row.pending?.formatVersion ?? 1)
  if (input.pintaLessonProof === undefined)
    return requiredVersion >= 8
      ? { ok: false, reason: 'client-outdated', requiredVersion }
      : { ok: true, storageRef: input.storageRef }
  const parsed = PintaLessonDraftSealProofSchema.safeParse(input.pintaLessonProof)
  if (!parsed.success || input.otherProof) return mismatch
  const ticket = parsed.data.ticket
  if (
    row.userId !== input.userId ||
    row.tool !== input.tool ||
    row.itemId !== input.itemId ||
    ticket.userId !== input.userId ||
    ticket.blockId !== input.itemId ||
    ticket.accountId !== row.accountId ||
    ticket.audience !== input.audience ||
    (row.audience ?? 'kids') !== input.audience ||
    ticket.revision !== input.revision
  )
    return mismatch
  const storageRef = pintaLessonDraftSealedKey(
    input.userId,
    input.itemId,
    input.revision,
    input.audience,
  )
  if (input.storageRef !== storageRef) return mismatch
  const matches = (
    value: Pick<
      CreationRecord,
      'formatVersion' | 'bytes' | 'name' | 'kind' | 'contentFingerprint' | 'parts'
    >,
  ) =>
    value.formatVersion === ticket.formatVersion &&
    value.bytes === ticket.bytes &&
    value.name === ticket.name &&
    value.kind === ticket.kind &&
    value.contentFingerprint === ticket.contentFingerprint &&
    value.parts.length === 0
  // A lost response is still the same committed revision with a newer reservation in flight.
  if (row.revision === input.revision && row.storageRef === storageRef && row.deletedAt === null) {
    if (row.formatVersion > 8) return { ok: false, reason: 'client-outdated', requiredVersion }
    return matches(row) ? { ok: true, storageRef } : mismatch
  }
  if (requiredVersion > 8) return { ok: false, reason: 'client-outdated', requiredVersion }
  if (!row.pending || row.pending.revision !== input.revision) return { ok: false }
  if (!matches(row.pending)) return mismatch
  return { ok: true, storageRef }
}

/** Lote V6: a regra do endereço do desenho completo mora no core (o BFF usa a mesma). */
export { pintaLessonSourceKey } from '@sistemazero/core/creations/pinta-lesson-storage'
