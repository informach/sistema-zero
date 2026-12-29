import { FamilyProfileReservationCommandSchema } from '@sistemazero/core/profile-admission'
import { LearnerMaterializationV2CommandSchema } from '@sistemazero/core/profile-admission/materialization-v2'
import { z } from 'zod'

export const FamilyAdmissionJobSchema = z
  .strictObject({
    profileId: z.uuid(),
    attemptId: z.uuid(),
    attemptVersion: z.number().int().positive(),
    leaseId: z.uuid(),
    leaseUntil: z.iso.datetime(),
    attempts: z.number().int().positive(),
    state: z.enum(['pending', 'cancelling']),
    reservation: FamilyProfileReservationCommandSchema,
    materialization: LearnerMaterializationV2CommandSchema,
    cancellationOperationId: z.uuid(),
  })
  .readonly()
export type FamilyAdmissionJob = z.infer<typeof FamilyAdmissionJobSchema>

export const FAMILY_ADMISSION_FAILURES = [
  'MEMBERS_UNAVAILABLE',
  'JOURNEY_NOT_READY',
  'PROFILE_CAPACITY_FULL',
  'PROFILE_SOURCE_UNAVAILABLE',
  'PROFILE_RESERVATION_CONFLICT',
  'LEARNER_PROFILE_CONFLICT',
  'RESPONSIBILITY_REQUIRED',
  'AGE_REGULARIZATION_REQUIRED',
  'PROFILE_CUSTODY_CHANGED',
] as const
export type FamilyAdmissionFailure = (typeof FAMILY_ADMISSION_FAILURES)[number]
