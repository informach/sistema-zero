import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema, USER_ROLES } from '../identity'
import { AccountFamilyMembershipSchema } from './family-membership'

export * from './family-membership'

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
    /** Fatos adicionais somente no protocolo solicitado; não altera respostas de leitores antigos. */
    includeAuthentication: z.literal(true).optional(),
    includeFamilyMembership: z.literal(true).optional(),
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
    familyMembership: AccountFamilyMembershipSchema.optional(),
    authentication: z
      .strictObject({
        authenticatedAt: InstantSchema.nullable(),
        passwordSet: z.boolean(),
      })
      .readonly()
      .optional(),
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
    if (
      (proof.request.includeAuthentication === true) !== (proof.authentication !== undefined) ||
      (proof.authentication?.authenticatedAt !== null &&
        proof.authentication?.authenticatedAt !== undefined &&
        Date.parse(proof.authentication.authenticatedAt) > start)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Fatos de autenticação fora do pedido ou do instante conferido.',
      })
    if (
      (proof.request.includeFamilyMembership === true) !== (proof.familyMembership !== undefined) ||
      (proof.familyMembership !== undefined &&
        (proof.familyMembership.accountId !== proof.accountId ||
          proof.familyMembership.memberships.some(
            (member) =>
              Date.parse(member.startsAt) > start ||
              (member.endsAt !== null && until > Date.parse(member.endsAt)),
          )))
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Vínculo financeiro fora da conta, pedido ou janela.',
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
