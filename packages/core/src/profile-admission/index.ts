import { z } from 'zod'

export * from './allocations'
export * from './commercial-origin'

import { GrantSourceSchema, ResourceRefSchema } from '../access-rights'
import { InitialProfileAgeDeclarationSchema } from '../assurance'
import { InstantSchema, PolicyVersionSchema, Sha256Schema, VersionSchema } from '../contracts'
import { LearnerIdentitySchema } from '../family-identity'
import {
  GuardianCreationDeclarationCommandSchema,
  GuardianshipPolicyViewSchema,
} from '../guardianship'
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

/**
 * What the parent reviews before preparing a profile: the current published responsibility text and
 * the age-declaration policy for educational access. Reading it grants nothing; the preparation
 * re-checks both policies under their own fences.
 */
export const ProfileCreationTermsSchema = z
  .strictObject({
    guardianship: GuardianshipPolicyViewSchema.nullable(),
    ageDeclaration: z
      .strictObject({
        policyId: IdentityUuidSchema,
        policyVersion: PolicyVersionSchema,
        bodySha256: Sha256Schema,
        methodRef: IdentityUuidSchema,
        rationale: z.string().trim().min(1).max(8_000),
      })
      .readonly()
      .nullable(),
  })
  .readonly()
export type ProfileCreationTerms = z.infer<typeof ProfileCreationTermsSchema>

/**
 * Fontes da família com capacidade de perfis, para o responsável escolher na criação. É um
 * retrato informativo: a reserva no worker reconfere tudo e pode recusar (vaga, vigência).
 */
export const FamilyProfileSourceViewSchema = z
  .strictObject({
    source: GrantSourceSchema,
    profileCapacity: z.number().int().min(1).max(100_000),
    allocated: z.number().int().min(0).max(100_000),
    endsAt: InstantSchema.nullable(),
    resources: z.array(ResourceRefSchema).max(50).readonly(),
    /** Presentation only; the license is still exclusively the resource reference. */
    courseTitles: z
      .array(z.strictObject({ courseId: IdentityUuidSchema, title: z.string().min(1).max(1000) }))
      .max(50)
      .optional(),
  })
  .readonly()
export type FamilyProfileSourceView = z.infer<typeof FamilyProfileSourceViewSchema>
const FamilySourcePositionSchema = GrantSourceSchema.omit({ version: true })
/** Compound cursor preserves the source namespace even when UUIDs coincide. */
export const FamilyProfileSourcesCursorSchema = z
  .string()
  .max(120)
  .superRefine((value, ctx) => {
    const separator = value.indexOf(':')
    if (
      !FamilySourcePositionSchema.safeParse({
        kind: value.slice(0, separator),
        id: value.slice(separator + 1),
      }).success
    )
      ctx.addIssue({ code: 'custom', message: 'Cursor de fontes inválido.' })
  })
export function familyProfileSourcesPosition(cursor: string) {
  const value = FamilyProfileSourcesCursorSchema.parse(cursor),
    separator = value.indexOf(':')
  return FamilySourcePositionSchema.parse({
    kind: value.slice(0, separator),
    id: value.slice(separator + 1),
  })
}
export const FamilyProfileSourcesQuerySchema = z
  .strictObject({
    withPaidPackage: z.literal('true').optional(),
    cursor: FamilyProfileSourcesCursorSchema.nullable().default(null),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .readonly()
export type FamilyProfileSourcesQuery = z.infer<typeof FamilyProfileSourcesQuerySchema>
const FamilyProfileSourcesPageFields = {
  /** Informativo, na primeira página de Compras. Ausente se não solicitado, null sem pacote pago. */
  paidPackageUntil: InstantSchema.nullable().optional(),
  sources: z.array(FamilyProfileSourceViewSchema).max(100).readonly(),
  page: z
    .strictObject({
      limit: z.number().int().min(1).max(100),
      nextCursor: FamilyProfileSourcesCursorSchema.nullable(),
    })
    .readonly(),
}
export const FamilyProfileSourcesPageSchema = z
  .strictObject(FamilyProfileSourcesPageFields)
  .readonly()
export type FamilyProfileSourcesPage = z.infer<typeof FamilyProfileSourcesPageSchema>
export const FamilyProfileSourcesSchema = z
  .strictObject({
    familyId: IdentityUuidSchema,
    ...FamilyProfileSourcesPageFields,
  })
  .readonly()
export type FamilyProfileSources = z.infer<typeof FamilyProfileSourcesSchema>
