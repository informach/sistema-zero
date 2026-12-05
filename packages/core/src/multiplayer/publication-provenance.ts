import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { StudioReservationContextSchema } from '../studio/publication-reservation'
import { PublicationSpaceSchema } from './publication-binding'

/** Internal Hub facts. This does not prove current Auth ownership or authorize execution. */
export const StudioPublicationProvenanceSchema = z
  .strictObject({
    version: z.literal(1),
    publicationId: IdentityUuidSchema,
    reservationId: IdentityUuidSchema,
    threadId: IdentityUuidSchema,
    authorId: IdentityUuidSchema,
    accountId: IdentityUuidSchema,
    authorIdentity: z.enum(['profile', 'account']),
    audience: z.enum(['kids', 'adult']),
    snapshotHash: z.string().regex(/^[a-f0-9]{64}$/),
    context: StudioReservationContextSchema,
    space: PublicationSpaceSchema,
  })
  .superRefine((value, ctx) => {
    if (value.context.kind === 'free' && value.context.audience !== value.audience)
      ctx.addIssue({
        code: 'custom',
        path: ['context'],
        message: 'Audiência da reserva divergente.',
      })
    if (value.authorIdentity === 'account' && value.authorId !== value.accountId)
      ctx.addIssue({
        code: 'custom',
        path: ['authorIdentity'],
        message: 'Identidade de conta divergente.',
      })
  })
export type StudioPublicationProvenance = z.infer<typeof StudioPublicationProvenanceSchema>

export const StudioPublicationProvenanceReplySchema = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('available'), proof: StudioPublicationProvenanceSchema }),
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
export type StudioPublicationProvenanceReply = z.infer<
  typeof StudioPublicationProvenanceReplySchema
>
