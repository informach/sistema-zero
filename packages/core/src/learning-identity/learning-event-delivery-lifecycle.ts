import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { type LearningSubject, LearningSubjectSchema } from './learning-subject'
import { LearnerProfileLifecycleSchema } from './profile-lifecycle'

export const learningEventSubjectKey = (subject: LearningSubject) =>
  subject.kind === 'adult_account'
    ? `adult_account:${subject.accountId}`
    : `learner_profile:${subject.profileId}`

/** O nonce correlaciona a leitura. Só o recibo aceito no serviço de origem comprova o job. */
export const LearningEventDeliveryLifecycleRequestSchema = z
  .strictObject({
    purpose: z.literal('learning_event_delivery_lifecycle'),
    operationId: IdentityUuidSchema,
    subjects: z
      .array(LearningSubjectSchema)
      .min(1)
      .max(50)
      .superRefine((subjects, ctx) => {
        if (new Set(subjects.map(learningEventSubjectKey)).size !== subjects.length)
          ctx.addIssue({ code: 'custom', message: 'Sujeitos repetidos.' })
      }),
  })
  .readonly()
export type LearningEventDeliveryLifecycleRequest = z.infer<
  typeof LearningEventDeliveryLifecycleRequestSchema
>

/** Qualificação atual do registro; não concede estudo, envio ou autoridade parental. */
export const LearningEventProfileLifecycleSchema = LearnerProfileLifecycleSchema.safeExtend({
  registrationKind: z.enum(['legacy_private', 'custody', 'unproven']),
}).superRefine((profile, ctx) => {
  if (
    (profile.custody !== null) !== (profile.registrationKind === 'custody') ||
    (profile.registrationKind === 'legacy_private' &&
      (profile.status !== 'active' || profile.admissionState !== 'ready'))
  )
    ctx.addIssue({
      code: 'custom',
      message: 'Qualificação do registro incompatível com seus fatos.',
    })
})
export type LearningEventProfileLifecycle = z.infer<typeof LearningEventProfileLifecycleSchema>

export const LearningEventDeliveryLifecycleRecordSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('adult_account'),
    accountId: IdentityUuidSchema,
    account: z
      .strictObject({ active: z.boolean(), createdAt: z.iso.datetime({ precision: 6 }) })
      .nullable(),
  }),
  z
    .strictObject({
      kind: z.literal('learner_profile'),
      profileId: IdentityUuidSchema,
      profile: LearningEventProfileLifecycleSchema.nullable(),
    })
    .superRefine((record, ctx) => {
      if (record.profile && record.profile.profileId !== record.profileId)
        ctx.addIssue({ code: 'custom', message: 'Fatos de outro perfil.' })
    }),
])
export type LearningEventDeliveryLifecycleRecord = z.infer<
  typeof LearningEventDeliveryLifecycleRecordSchema
>
const RecordsSchema = z.array(LearningEventDeliveryLifecycleRecordSchema).min(1).max(50)

export const LearningEventDeliveryLifecycleSchema = z
  .strictObject({
    source: z.literal('auth-learning-event-delivery-lifecycle-v1'),
    request: LearningEventDeliveryLifecycleRequestSchema,
    records: RecordsSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    snapshotHash: Sha256Schema,
  })
  .superRefine((scope, ctx) => {
    const start = Date.parse(scope.checkedAt),
      end = Date.parse(scope.validUntil)
    if (end <= start || end > start + 2000)
      ctx.addIssue({ code: 'custom', message: 'Janela factual inconsistente.' })
    if (
      scope.records.length !== scope.request.subjects.length ||
      scope.records.some((record, index) => {
        const subject = scope.request.subjects[index]
        return !subject || learningEventSubjectKey(record) !== learningEventSubjectKey(subject)
      })
    )
      ctx.addIssue({ code: 'custom', message: 'Fatos não correspondem à seleção ordenada.' })
  })
  .readonly()
export type LearningEventDeliveryLifecycle = z.infer<typeof LearningEventDeliveryLifecycleSchema>

export function canonicalLearningEventDeliveryLifecycle(input: {
  request: unknown
  records: unknown
}) {
  return JSON.stringify({
    purpose: 'learning_event_delivery_lifecycle_snapshot_v1',
    request: LearningEventDeliveryLifecycleRequestSchema.parse(input.request),
    records: RecordsSchema.parse(input.records),
  })
}
