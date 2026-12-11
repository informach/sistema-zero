import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema, USER_ROLES } from '../identity'

/** Enviar não confirma: cooldown conserva sent:false, sem inventar uma emissão. */
export const SessionStepUpCodeReceiptSchema = z.strictObject({
  ok: z.literal(true),
  sent: z.boolean(),
})
export const SessionStepUpReceiptSchema = z.strictObject({ ok: z.literal(true) })

/** Identidade da sessão regular própria; não concede licença, guarda nem acesso a dados de aluno. */
export const OwnRegularSessionRequestSchema = z
  .strictObject({
    purpose: z.literal('own_regular_session'),
    actor: z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema }).readonly(),
  })
  .readonly()
export type OwnRegularSessionRequest = z.infer<typeof OwnRegularSessionRequestSchema>
export const ResolvedOwnRegularSessionSchema = z
  .strictObject({
    state: z.literal('resolved'),
    request: OwnRegularSessionRequestSchema,
    accountId: IdentityUuidSchema,
    role: z.enum(USER_ROLES),
    userVersion: z.number().int().min(0).max(2147483647),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((proof, ctx) => {
    const start = Date.parse(proof.checkedAt),
      until = Date.parse(proof.validUntil)
    if (proof.accountId !== proof.request.actor.userId || until <= start || until > start + 2_000)
      ctx.addIssue({
        code: 'custom',
        message: 'Identidade ou janela da sessão regular inconsistente.',
      })
  })
export const OwnRegularSessionScopeSchema = z
  .discriminatedUnion('state', [
    z.strictObject({ state: z.literal('denied'), request: OwnRegularSessionRequestSchema }),
    ResolvedOwnRegularSessionSchema,
  ])
  .readonly()
export type OwnRegularSessionScope = z.infer<typeof OwnRegularSessionScopeSchema>
export type ResolvedOwnRegularSession = z.infer<typeof ResolvedOwnRegularSessionSchema>

/** Sessão da área dos responsáveis, inclusive antes de cadastrar uma criança. */
export const OwnParentSessionRequestSchema = z
  .strictObject({
    purpose: z.literal('own_parent_session'),
    actor: z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema }).readonly(),
  })
  .readonly()
export type OwnParentSessionRequest = z.infer<typeof OwnParentSessionRequestSchema>
export const ResolvedOwnParentSessionSchema = z
  .strictObject({
    state: z.literal('resolved'),
    request: OwnParentSessionRequestSchema,
    accountId: IdentityUuidSchema,
    authorizationVersion: VersionSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((proof, ctx) => {
    const start = Date.parse(proof.checkedAt),
      until = Date.parse(proof.validUntil)
    if (proof.accountId !== proof.request.actor.userId || until <= start || until > start + 2_000)
      ctx.addIssue({
        code: 'custom',
        message: 'Identidade ou janela da sessão parental inconsistente.',
      })
  })
export const OwnParentSessionScopeSchema = z
  .discriminatedUnion('state', [
    z.strictObject({ state: z.literal('denied'), request: OwnParentSessionRequestSchema }),
    ResolvedOwnParentSessionSchema,
  ])
  .readonly()
export type OwnParentSessionScope = z.infer<typeof OwnParentSessionScopeSchema>
export type ResolvedOwnParentSession = z.infer<typeof ResolvedOwnParentSessionSchema>
