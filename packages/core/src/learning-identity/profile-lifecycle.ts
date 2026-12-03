import { z } from 'zod'
import { VersionSchema } from '../contracts'
import { LearnerCustodySchema } from '../family-identity'
import { IdentityUuidSchema } from '../identity'

/** Fatos persistidos, sem inferir autoridade ou identidade pelo login do criador. */
export const LearnerProfileLifecycleSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  creatorAccountSnapshotId: IdentityUuidSchema,
  status: z.enum(['active', 'archived']),
  admissionState: z.enum(['pending', 'ready']),
  detailsVersion: VersionSchema,
  createdAt: z.iso.datetime({ precision: 6 }),
  custody: LearnerCustodySchema.nullable(),
})
export type LearnerProfileLifecycle = z.infer<typeof LearnerProfileLifecycleSchema>
