import { z } from 'zod'
import { InstitutionalLearningProvenanceSchema } from '../learning-identity/institutional-provenance'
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
