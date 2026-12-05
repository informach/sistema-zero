import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { LearningStorageIdentitySchema } from '../learning-identity/storage-identity'
import { StudioPublicationProvenanceSchema } from './publication-provenance'

/** Hub's immutable subject receipt; not a current session, licence or custody decision. */
export const PublicationAuthorOriginSchema = z
  .strictObject({
    version: z.literal(1),
    identity: LearningStorageIdentitySchema,
    learnerProfileCreatedAt: z.iso.datetime({ precision: 6 }).nullable(),
    courseId: IdentityUuidSchema.nullable(),
    acceptedAt: z.iso.datetime({ precision: 6 }),
  })
  .superRefine((origin, ctx) => {
    if (
      origin.identity.kind === 'learner_profile'
        ? origin.learnerProfileCreatedAt === null ||
          origin.learnerProfileCreatedAt > origin.acceptedAt
        : origin.learnerProfileCreatedAt !== null
    )
      ctx.addIssue({
        code: 'custom',
        path: ['learnerProfileCreatedAt'],
        message: 'Geração incompatível com a origem aceita.',
      })
  })
export type PublicationAuthorOrigin = z.infer<typeof PublicationAuthorOriginSchema>

export const NativeStudioPublicationProvenanceSchema = z
  .strictObject({
    version: z.literal(2),
    publication: StudioPublicationProvenanceSchema,
    origin: PublicationAuthorOriginSchema,
  })
  .superRefine(({ publication, origin }, ctx) => {
    const identity = origin.identity
    const child = identity.kind === 'learner_profile'
    const authorId = child ? identity.profileId : identity.accountId
    const accountId = child ? identity.creatorAccountSnapshotId : identity.accountId
    if (
      publication.authorId !== authorId ||
      publication.accountId !== accountId ||
      publication.authorIdentity !== (child ? 'profile' : 'account')
    )
      ctx.addIssue({
        code: 'custom',
        path: ['origin'],
        message: 'A origem não corresponde ao autor atestado.',
      })
  })
export type NativeStudioPublicationProvenance = z.infer<
  typeof NativeStudioPublicationProvenanceSchema
>

export const NativeStudioPublicationProvenanceReplySchema = z.discriminatedUnion('status', [
  z.strictObject({
    status: z.literal('available'),
    proof: NativeStudioPublicationProvenanceSchema,
  }),
  z.strictObject({ status: z.literal('not-found') }),
  z.strictObject({
    status: z.literal('unresolved'),
    reason: z.enum([
      'legacy-identity',
      'ambiguous',
      'incomplete',
      'not-visible',
      'scope-unavailable',
    ]),
  }),
])
export type NativeStudioPublicationProvenanceReply = z.infer<
  typeof NativeStudioPublicationProvenanceReplySchema
>
