import { z } from 'zod'
import { GrantSourceSchema } from '../access-rights'
import { VersionSchema } from '../contracts'
import { LearnerIdentitySchema } from '../family-identity'
import { IdentityUuidSchema } from '../identity'

/** Auth produces custody; a browser cannot use this DTO as proof of authority. */
export const FamilyProfileReservationCommandSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    allocationId: IdentityUuidSchema,
    source: GrantSourceSchema,
    learner: LearnerIdentitySchema.superRefine((learner, context) => {
      if (learner.admission !== 'pending' || learner.custody.kind !== 'family_account')
        context.addIssue({
          code: 'custom',
          message: 'Reserva de admissão exige perfil familiar pendente.',
        })
    }),
  })
  .readonly()
export type FamilyProfileReservationCommand = z.infer<typeof FamilyProfileReservationCommandSchema>

/** Durable provisioning receipt; never a license or a bearer credential. */
export const ProfileCapacityReservationSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    allocationId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    source: GrantSourceSchema,
    allocationVersion: VersionSchema,
    status: z.literal('reserved'),
  })
  .readonly()
export type ProfileCapacityReservation = z.infer<typeof ProfileCapacityReservationSchema>
