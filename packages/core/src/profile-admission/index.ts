import { z } from 'zod'
import { GrantSourceSchema } from '../access-rights'
import { InitialProfileAgeDeclarationSchema } from '../assurance'
import { InstantSchema, VersionSchema } from '../contracts'
import { LearnerIdentitySchema } from '../family-identity'
import { GuardianCreationDeclarationCommandSchema } from '../guardianship'
import { IdentityUuidSchema } from '../identity'

export const PROFILE_CAPACITY_CONFLICT_CODES = [
  'PROFILE_CAPACITY_FULL',
  'PROFILE_SOURCE_UNAVAILABLE',
  'PROFILE_RESERVATION_CONFLICT',
] as const
export const ProfileCapacityConflictCodeSchema = z.enum(PROFILE_CAPACITY_CONFLICT_CODES)
export type ProfileCapacityConflictCode = z.infer<typeof ProfileCapacityConflictCodeSchema>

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
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((receipt, context) => {
    const start = Date.parse(receipt.checkedAt),
      end = Date.parse(receipt.validUntil)
    if (end <= start || end > start + 2000)
      context.addIssue({
        code: 'custom',
        path: ['validUntil'],
        message: 'Janela de conferência inválida.',
      })
  })
  .readonly()
export type ProfileCapacityReservation = z.infer<typeof ProfileCapacityReservationSchema>

/** Cancels only a pending creation's exact reservation, including before a delayed RPC arrives. */
export const CancelFamilyProfileReservationCommandSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    reservation: FamilyProfileReservationCommandSchema,
  })
  .superRefine((command, context) => {
    if (command.operationId === command.reservation.operationId)
      context.addIssue({
        code: 'custom',
        path: ['operationId'],
        message: 'Cancelamento exige operação própria.',
      })
  })
  .readonly()
export type CancelFamilyProfileReservationCommand = z.infer<
  typeof CancelFamilyProfileReservationCommandSchema
>
export const ProfileCapacityCancellationSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    reservationOperationId: IdentityUuidSchema,
    allocationId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    source: GrantSourceSchema,
    status: z.literal('cancelled'),
  })
  .readonly()
export type ProfileCapacityCancellation = z.infer<typeof ProfileCapacityCancellationSchema>

export const FamilyLearnerMaterializationCommandSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    learner: FamilyProfileReservationCommandSchema.unwrap().shape.learner,
    /** Historical provenance only. Never a financial owner or current guardian. */
    creatorAccountSnapshotId: IdentityUuidSchema,
  })
  .readonly()
export type FamilyLearnerMaterializationCommand = z.infer<
  typeof FamilyLearnerMaterializationCommandSchema
>
export const FamilyLearnerMaterializationReceiptSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    familyId: IdentityUuidSchema,
    creatorAccountSnapshotId: IdentityUuidSchema,
    policyVersion: VersionSchema,
    status: z.literal('materialized'),
  })
  .readonly()
export type FamilyLearnerMaterializationReceipt = z.infer<
  typeof FamilyLearnerMaterializationReceiptSchema
>

/** The caller selects a source; Auth resolves custody, session and responsibility itself. */
export const PrepareFamilyProfileCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    familyId: IdentityUuidSchema,
    expectedFamilyVersion: VersionSchema,
    source: GrantSourceSchema,
    child: z.strictObject({
      name: z.string().trim().min(3).max(60),
      publicNickname: z.string().trim().min(2).max(40),
      birthDate: z.iso.date(),
    }),
    declaration: GuardianCreationDeclarationCommandSchema,
    ageDeclaration: InitialProfileAgeDeclarationSchema,
  })
  .readonly()
export type PrepareFamilyProfileCommand = z.infer<typeof PrepareFamilyProfileCommandSchema>

/** A local preparation is neither completed admission nor a commercial access grant. */
export const FamilyProfilePreparationSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    familyId: IdentityUuidSchema,
    admission: z.enum(['pending', 'ready']),
    responsibility: z.enum(['confirmed', 'regularization_required']),
  })
  .readonly()
export type FamilyProfilePreparation = z.infer<typeof FamilyProfilePreparationSchema>

const AdmissionChangeFields = {
  requestId: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  expectedAttemptId: IdentityUuidSchema,
  expectedVersion: VersionSchema,
}
export const FamilyAdmissionChangeCommandSchema = z
  .discriminatedUnion('action', [
    z.strictObject({
      ...AdmissionChangeFields,
      action: z.literal('replace_source'),
      source: GrantSourceSchema,
    }),
    z.strictObject({ ...AdmissionChangeFields, action: z.literal('cancel') }),
  ])
  .readonly()
export type FamilyAdmissionChangeCommand = z.infer<typeof FamilyAdmissionChangeCommandSchema>

export const FamilyAdmissionStateSchema = z.enum([
  'pending',
  'waiting_predecessor',
  'cancelling',
  'needs_action',
  'cancelled',
  'admitted',
])
export const FamilyAdmissionViewSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    attemptId: IdentityUuidSchema,
    version: VersionSchema,
    state: FamilyAdmissionStateSchema,
    source: GrantSourceSchema,
    failureCode: z.string().nullable(),
  })
  .readonly()
export type FamilyAdmissionView = z.infer<typeof FamilyAdmissionViewSchema>
