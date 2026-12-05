import { z } from 'zod'
import { InstitutionalLearningProvenanceSchema } from '../learning-identity/institutional-provenance'
import type { LearningStorageIdentity } from '../learning-identity/storage-identity'
import { PintaCausalViewerSchema } from './pinta-causal'

/** Canonical storage only. Legacy envelopes still require a real account. No field is a license. */
export const InstitutionalCreationViewerSchema = z.strictObject({
  userId: z.uuid(),
  accountId: z.null(),
  audience: z.literal('kids'),
  provenance: InstitutionalLearningProvenanceSchema,
  authCreatedAtUTC6: z.iso.datetime({ precision: 6 }),
})
export const CanonicalCreationViewerSchema = z.union([
  PintaCausalViewerSchema,
  InstitutionalCreationViewerSchema,
])
export type CanonicalCreationViewer = z.infer<typeof CanonicalCreationViewerSchema>

/** Data mapping only. The caller must supply a server-qualified identity and immutable Auth birth. */
export function canonicalCreationViewerForIdentity(
  identity: LearningStorageIdentity,
  birth?: string,
): CanonicalCreationViewer {
  if (identity.kind === 'adult_account')
    return PintaCausalViewerSchema.parse({
      userId: identity.accountId,
      accountId: identity.accountId,
      audience: 'adult',
    })
  if (identity.creatorAccountSnapshotId !== null)
    return PintaCausalViewerSchema.parse({
      userId: identity.profileId,
      accountId: identity.creatorAccountSnapshotId,
      audience: 'kids',
    })
  return InstitutionalCreationViewerSchema.parse({
    userId: identity.profileId,
    accountId: null,
    audience: 'kids',
    provenance: identity.provenance,
    authCreatedAtUTC6: birth,
  })
}
