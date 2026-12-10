import { z } from 'zod'
import { VersionSchema } from '../contracts'
import { LearnerCustodySchema } from '../family-identity'
import { IdentityUuidSchema } from '../identity'
import { InstitutionalLearningProvenanceSchema } from './institutional-provenance'

/** Fatos persistidos, sem inferir autoridade ou identidade pelo login do criador. */
export const LearnerProfileLifecycleSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    creatorAccountSnapshotId: IdentityUuidSchema.nullable(),
    provenance: InstitutionalLearningProvenanceSchema.optional(),
    status: z.enum(['active', 'archived']),
    admissionState: z.enum(['pending', 'ready']),
    detailsVersion: VersionSchema,
    createdAt: z.iso.datetime({ precision: 6 }),
    custody: LearnerCustodySchema.nullable(),
  })
  .superRefine((profile, ctx) => {
    if ((profile.creatorAccountSnapshotId === null) !== (profile.provenance !== undefined))
      ctx.addIssue({ code: 'custom', message: 'Origem do perfil inconsistente.' })
  })
export type LearnerProfileLifecycle = z.infer<typeof LearnerProfileLifecycleSchema>
