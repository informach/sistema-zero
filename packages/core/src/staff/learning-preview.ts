import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema, TEAM_ROLES } from '../identity'

/** Inspeção de conteúdo pela equipe atual; não é licença nem sessão de aprendiz. */
export const StaffLearningPreviewRequestSchema = z
  .strictObject({
    purpose: z.literal('learning_preview'),
    actor: z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema }).readonly(),
    target: z
      .discriminatedUnion('kind', [
        z.strictObject({ kind: z.literal('lesson'), lessonId: IdentityUuidSchema }),
        z.strictObject({ kind: z.literal('course'), courseId: IdentityUuidSchema }),
      ])
      .readonly(),
  })
  .readonly()
export type StaffLearningPreviewRequest = z.infer<typeof StaffLearningPreviewRequestSchema>

export const ResolvedStaffLearningPreviewAuthorizationSchema = z
  .strictObject({
    state: z.literal('resolved'),
    request: StaffLearningPreviewRequestSchema,
    role: z.enum(TEAM_ROLES),
    userVersion: z.number().int().min(0).max(2147483647),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((proof, ctx) => {
    const start = Date.parse(proof.checkedAt),
      until = Date.parse(proof.validUntil)
    if (until <= start || until > start + 2_000)
      ctx.addIssue({ code: 'custom', message: 'Janela da prévia inconsistente.' })
  })
export const StaffLearningPreviewAuthorizationSchema = z
  .discriminatedUnion('state', [
    z.strictObject({ state: z.literal('denied'), request: StaffLearningPreviewRequestSchema }),
    ResolvedStaffLearningPreviewAuthorizationSchema,
  ])
  .readonly()
export type StaffLearningPreviewAuthorization = z.infer<
  typeof StaffLearningPreviewAuthorizationSchema
>

export type ResolvedStaffLearningPreviewAuthorization = z.infer<
  typeof ResolvedStaffLearningPreviewAuthorizationSchema
>
