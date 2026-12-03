import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { FAMILY_TIERS } from '../family-tier'
import { IdentityUuidSchema, USER_ROLES } from '../identity'
import { LearningDeliveryActorSchema, LearningStorageIdentitySchema } from '../learning-identity'

const refs = z
  .array(z.string().min(1).max(300))
  .max(100)
  .superRefine((values, ctx) => {
    if (
      new Set(values).size !== values.length ||
      values.some((value, index) => {
        const previous = values[index - 1]
        return previous !== undefined && previous > value
      })
    )
      ctx.addIssue({ code: 'custom', message: 'As referências devem ser únicas e ordenadas.' })
  })
  .readonly()
export const HubAccessCheckRequestSchema = z
  .strictObject({
    purpose: z.literal('hub_access_check_v1'),
    actor: LearningDeliveryActorSchema,
    courseRefs: refs,
    communityRefs: refs,
  })
  .readonly()
export type HubAccessCheckRequest = z.infer<typeof HubAccessCheckRequestSchema>
export const HubAccessFactsSchema = z
  .strictObject({
    liveMural: z.enum(['allowed', 'denied', 'unavailable']),
    granted: refs,
    hasMaster: z.boolean(),
    hasMasterKids: z.boolean(),
    communities: refs,
    clube: z.boolean().nullable(),
    fullPlan: z.boolean().nullable(),
    familyTier: z.enum(FAMILY_TIERS).nullable(),
  })
  .readonly()
export type HubAccessFacts = z.infer<typeof HubAccessFactsSchema>
export const ResolvedHubAccessCheckSchema = z
  .strictObject({
    state: z.literal('resolved'),
    request: HubAccessCheckRequestSchema,
    identity: LearningStorageIdentitySchema,
    generationCreatedAt: z.iso.datetime({ precision: 6 }),
    authorizerAccountId: IdentityUuidSchema,
    currentRole: z.enum([...USER_ROLES, 'aluno']),
    authorizationVersion: z.number().int().min(0).max(2147483647).nullable(),
    currentUserVersion: z.number().int().min(0).max(2147483647).nullable(),
    financialOrigin: z
      .strictObject({
        state: z.literal('known'),
        accountId: IdentityUuidSchema.nullable(),
        familyId: IdentityUuidSchema.nullable(),
      })
      .readonly(),
    access: HubAccessFactsSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((scope, ctx) => {
    const actor = scope.request.actor,
      identity = scope.identity,
      start = Date.parse(scope.checkedAt),
      until = Date.parse(scope.validUntil)
    const wrong =
      actor.kind !== identity.kind ||
      (actor.kind === 'adult_account'
        ? identity.kind !== 'adult_account' ||
          actor.accountId !== identity.accountId ||
          scope.authorizerAccountId !== actor.accountId ||
          scope.authorizationVersion !== null ||
          scope.currentUserVersion === null ||
          scope.currentRole === 'aluno' ||
          scope.financialOrigin.accountId !== actor.accountId ||
          scope.financialOrigin.familyId !== null
        : identity.kind !== 'learner_profile' ||
          actor.actor.profileId !== identity.profileId ||
          scope.authorizerAccountId !== actor.actor.userId ||
          scope.authorizationVersion === null ||
          scope.currentUserVersion !== null ||
          scope.currentRole !== 'aluno' ||
          scope.access.clube === null)
    if (wrong || until <= start || until > start + 2000)
      ctx.addIssue({
        code: 'custom',
        message: 'Identidade ou janela de acesso da comunidade inconsistente.',
      })
    if (
      scope.access.granted.some((ref) => !scope.request.courseRefs.includes(ref)) ||
      scope.access.communities.some((ref) => !scope.request.communityRefs.includes(ref))
    )
      ctx.addIssue({ code: 'custom', message: 'A resposta concede uma referência não solicitada.' })
  })
  .readonly()
export type ResolvedHubAccessCheck = z.infer<typeof ResolvedHubAccessCheckSchema>
export const HubAccessCheckScopeSchema = z
  .discriminatedUnion('state', [
    z.strictObject({ state: z.literal('denied'), request: HubAccessCheckRequestSchema }).readonly(),
    ResolvedHubAccessCheckSchema,
  ])
  .readonly()
export type HubAccessCheckScope = z.infer<typeof HubAccessCheckScopeSchema>
