import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { canonicalJson } from '../creations/content-fingerprint'
import { HubSubjectSnapshotSchema } from '../hub-moderation-delivery'
import { IdentityUuidSchema } from '../identity'
import { sha256Hex } from '../security'

const FactBodySchema = z
  .strictObject({
    protocol: z.literal('hub-showcase-publication-v1'),
    threadId: IdentityUuidSchema,
    subject: HubSubjectSnapshotSchema,
    courseId: IdentityUuidSchema,
    audience: z.enum(['kids', 'adult']),
    publishedAt: InstantSchema,
  })
  .superRefine((fact, ctx) => {
    if ((fact.subject.subjectKind === 'learner_profile' ? 'kids' : 'adult') !== fact.audience)
      ctx.addIssue({ code: 'custom', message: 'A publicação pertence a outro público.' })
  })
export function canonicalShowcasePublication(input: unknown) {
  return canonicalJson(FactBodySchema.parse(input))
}
export const ShowcasePublicationFactSchema = FactBodySchema.safeExtend({ factHash: Sha256Schema })
  .superRefine((fact, ctx) => {
    const { factHash, ...body } = fact
    if (factHash !== sha256Hex(canonicalShowcasePublication(body)))
      ctx.addIssue({ code: 'custom', message: 'O fato publicado não corresponde ao hash aceito.' })
  })
  .readonly()
export type ShowcasePublicationFact = z.infer<typeof ShowcasePublicationFactSchema>
export function showcasePublicationFact(input: unknown): ShowcasePublicationFact {
  const body = FactBodySchema.parse(input)
  return ShowcasePublicationFactSchema.parse({
    ...body,
    factHash: sha256Hex(canonicalShowcasePublication(body)),
  })
}

const notification = {
  userId: IdentityUuidSchema,
  courseId: IdentityUuidSchema,
  audience: z.enum(['kids', 'adult']),
}
export const ShowcasePublicationNotificationSchema = z
  .union([
    z.strictObject({ ...notification, accountId: IdentityUuidSchema }),
    z
      .strictObject({
        ...notification,
        accountId: IdentityUuidSchema.nullable(),
        publication: ShowcasePublicationFactSchema,
      })
      .superRefine((value, ctx) => {
        const fact = value.publication
        if (
          fact.subject.subjectId !== value.userId ||
          fact.subject.creatorAccountSnapshotId !== value.accountId ||
          fact.courseId !== value.courseId ||
          fact.audience !== value.audience
        )
          ctx.addIssue({ code: 'custom', message: 'A notificação diverge da publicação aceita.' })
      }),
  ])
  .readonly()
export type ShowcasePublicationNotification = z.infer<typeof ShowcasePublicationNotificationSchema>
