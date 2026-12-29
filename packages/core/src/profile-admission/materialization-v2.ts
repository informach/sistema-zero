import { z } from 'zod'
import { Sha256Schema } from '../contracts'
import { canonicalJson } from '../creations/content-fingerprint'
import { IdentityUuidSchema } from '../identity'
import { sha256Hex } from '../security/hash'
import {
  type FamilyLearnerMaterializationCommand,
  FamilyLearnerMaterializationCommandSchema,
} from './index'

export type LearnerMaterializationV2Source = Readonly<{
  purpose: 'family_learner_materialization_v2'
  operationId: string
  admissionAttemptId: string
  learner: FamilyLearnerMaterializationCommand['learner']
  creatorAccountSnapshotId: string
  authProfileCreatedAtUTC6: string
  creation: Readonly<{
    requestId: string
    requestHash: string
    authorityRef: string
    createdAtUTC6: string
  }>
}>
export type LearnerMaterializationV2Command = LearnerMaterializationV2Source &
  Readonly<{ sourceHash: string }>

const source = z.strictObject({
  purpose: z.literal('family_learner_materialization_v2'),
  operationId: IdentityUuidSchema,
  admissionAttemptId: IdentityUuidSchema,
  learner: FamilyLearnerMaterializationCommandSchema.unwrap().shape.learner,
  creatorAccountSnapshotId: IdentityUuidSchema,
  authProfileCreatedAtUTC6: z.iso.datetime({ precision: 6 }),
  creation: z.strictObject({
    requestId: IdentityUuidSchema,
    requestHash: Sha256Schema,
    authorityRef: IdentityUuidSchema,
    createdAtUTC6: z.iso.datetime({ precision: 6 }),
  }),
})

/** Hash de correlação/integridade. O transporte autenticado é quem atesta o produtor Auth. */
export function canonicalLearnerMaterializationV2Source(input: LearnerMaterializationV2Source) {
  return canonicalJson(
    source.parse({
      purpose: input.purpose,
      operationId: input.operationId,
      admissionAttemptId: input.admissionAttemptId,
      learner: input.learner,
      creatorAccountSnapshotId: input.creatorAccountSnapshotId,
      authProfileCreatedAtUTC6: input.authProfileCreatedAtUTC6,
      creation: input.creation,
    }),
  )
}
export function learnerMaterializationV2SourceHash(input: LearnerMaterializationV2Source) {
  return sha256Hex(canonicalLearnerMaterializationV2Source(input))
}
export const LearnerMaterializationV2CommandSchema: z.ZodType<LearnerMaterializationV2Command> =
  source
    .extend({ sourceHash: Sha256Schema })
    .superRefine((value, ctx) => {
      // Refinements de formato podem falhar sem interromper a execução dos demais checks.
      if (
        !source.safeParse({
          purpose: value.purpose,
          operationId: value.operationId,
          admissionAttemptId: value.admissionAttemptId,
          learner: value.learner,
          creatorAccountSnapshotId: value.creatorAccountSnapshotId,
          authProfileCreatedAtUTC6: value.authProfileCreatedAtUTC6,
          creation: value.creation,
        }).success
      )
        return
      if (value.authProfileCreatedAtUTC6 !== value.creation.createdAtUTC6)
        ctx.addIssue({
          code: 'custom',
          message: 'A geração não corresponde à aceitação original da criação.',
        })
      if (value.sourceHash !== learnerMaterializationV2SourceHash(value))
        ctx.addIssue({
          code: 'custom',
          message: 'O hash não corresponde à fonte de materialização.',
        })
    })
    .readonly()

export function learnerMaterializationV2RequestHash(input: LearnerMaterializationV2Command) {
  const command = LearnerMaterializationV2CommandSchema.parse(input)
  return sha256Hex(canonicalJson({ purpose: 'learner_materialization_v2', command }))
}

export type LearnerMaterializationV2Receipt = Readonly<{
  purpose: 'family_learner_materialization_v2'
  operationId: string
  admissionAttemptId: string
  profileId: string
  familyId: string
  creatorAccountSnapshotId: string
  authProfileCreatedAtUTC6: string
  sourceHash: string
  requestHash: string
  policyVersion: number
  status: 'materialized'
}>
export const LearnerMaterializationV2ReceiptSchema: z.ZodType<LearnerMaterializationV2Receipt> = z
  .strictObject({
    purpose: z.literal('family_learner_materialization_v2'),
    operationId: IdentityUuidSchema,
    admissionAttemptId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    familyId: IdentityUuidSchema,
    creatorAccountSnapshotId: IdentityUuidSchema,
    authProfileCreatedAtUTC6: z.iso.datetime({ precision: 6 }),
    sourceHash: Sha256Schema,
    requestHash: Sha256Schema,
    policyVersion: z.number().int().positive(),
    status: z.literal('materialized'),
  })
  .readonly()
