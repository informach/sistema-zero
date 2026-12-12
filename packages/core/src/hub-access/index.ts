import { z } from 'zod'
import { AgeBandSchema } from '../age-bands'

export * from './kids-cohort'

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
export const HubCommunityTargetSchema = z
  .strictObject({
    spaceId: IdentityUuidSchema,
    readRefs: refs,
    publishRefs: refs,
  })
  .readonly()
export type HubCommunityTarget = z.infer<typeof HubCommunityTargetSchema>
const targets = z
  .array(HubCommunityTargetSchema)
  .max(100)
  .superRefine((items, ctx) => {
    if (items.some((item, i) => i > 0 && (items[i - 1]?.spaceId ?? '') >= item.spaceId))
      ctx.addIssue({ code: 'custom', message: 'Espaços devem ser únicos e ordenados.' })
  })
  .readonly()
export const HubAccessCheckRequestSchema = z
  .strictObject({
    purpose: z.literal('hub_access_check_v1'),
    actor: LearningDeliveryActorSchema,
    courseRefs: refs,
    communityRefs: refs,
    /** Persisted Hub space configurations. Never supplied by the browser or used as a license. */
    communityTargets: targets.optional(),
  })
  .superRefine((request, ctx) => {
    if (
      request.communityTargets?.some((target) =>
        [...target.readRefs, ...target.publishRefs].some(
          (ref) => !request.communityRefs.includes(ref),
        ),
      )
    )
      ctx.addIssue({ code: 'custom', message: 'Referência de espaço fora da consulta.' })
  })
  .readonly()
export type HubAccessCheckRequest = z.infer<typeof HubAccessCheckRequestSchema>
export const HubAccessFactsSchema = z
  .strictObject({
    liveMural: z.enum(['allowed', 'denied', 'unavailable']),
    /** Fresh Auth fact; absence from an older producer never authorizes Kids social access. */
    personalBand: AgeBandSchema.nullable().optional(),
    granted: refs,
    hasMaster: z.boolean(),
    hasMasterKids: z.boolean(),
    communities: refs,
    clube: z.boolean().nullable(),
    fullPlan: z.boolean().nullable(),
    familyTier: z.enum(FAMILY_TIERS).nullable(),
    profileSpaces: targets.optional(),
  })
  .readonly()
export type HubAccessFacts = z.infer<typeof HubAccessFactsSchema>
const currentVersion = z.number().int().min(0).max(2147483647)
export const ResolvedHubAccessCheckSchema = z
  .strictObject({
    state: z.literal('resolved'),
    request: HubAccessCheckRequestSchema,
    identity: LearningStorageIdentitySchema,
    generationCreatedAt: z.iso.datetime({ precision: 6 }),
    authorizerAccountId: IdentityUuidSchema,
    currentRole: z.enum([...USER_ROLES, 'aluno']),
    authorizationVersion: currentVersion.nullable(),
    currentUserVersion: currentVersion.nullable(),
    profileAgeVersion: currentVersion.optional(),
    financialOrigin: z
      .strictObject({
        state: z.literal('known'),
        accountId: IdentityUuidSchema.nullable(),
        familyId: IdentityUuidSchema.nullable(),
        allocationRequired: z.literal(true).optional(),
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
      actor.kind === 'adult_account'
        ? identity.kind !== 'adult_account' ||
          actor.accountId !== identity.accountId ||
          scope.authorizerAccountId !== actor.accountId ||
          scope.authorizationVersion !== null ||
          scope.currentUserVersion === null ||
          scope.profileAgeVersion !== undefined ||
          scope.currentRole === 'aluno' ||
          scope.financialOrigin.accountId !== actor.accountId ||
          scope.financialOrigin.familyId !== null ||
          scope.financialOrigin.allocationRequired !== undefined
        : actor.kind === 'owned_learner_profile'
          ? identity.kind !== 'learner_profile' ||
            actor.profileId !== identity.profileId ||
            scope.authorizerAccountId !== actor.accountId ||
            scope.authorizationVersion === null ||
            scope.currentUserVersion === null ||
            scope.profileAgeVersion === undefined ||
            scope.currentRole === 'aluno' ||
            scope.financialOrigin.accountId !== actor.accountId ||
            scope.financialOrigin.familyId !== null ||
            scope.financialOrigin.allocationRequired !== undefined ||
            scope.access.clube !== null ||
            scope.access.hasMaster ||
            scope.access.hasMasterKids ||
            scope.access.communities.length > 0 ||
            scope.access.fullPlan !== false ||
            scope.access.familyTier !== null ||
            scope.access.profileSpaces === undefined
          : identity.kind !== 'learner_profile' ||
            actor.actor.profileId !== identity.profileId ||
            scope.authorizerAccountId !== actor.actor.userId ||
            scope.authorizationVersion === null ||
            scope.currentUserVersion !== null ||
            scope.profileAgeVersion !== undefined ||
            scope.currentRole !== 'aluno' ||
            scope.access.clube === null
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
    if (
      scope.financialOrigin.allocationRequired === true &&
      (scope.financialOrigin.accountId !== null ||
        scope.access.hasMaster ||
        scope.access.hasMasterKids ||
        scope.access.communities.length > 0 ||
        scope.access.fullPlan !== false ||
        scope.access.familyTier !== null ||
        !scope.access.profileSpaces)
    )
      ctx.addIssue({ code: 'custom', message: 'Uma vaga do perfil não concede o plano da conta.' })
    if (
      scope.access.profileSpaces !== undefined &&
      scope.financialOrigin.allocationRequired !== true &&
      actor.kind === 'learner_profile'
    )
      ctx.addIssue({
        code: 'custom',
        message: 'A projeção por espaço exige a origem comercial do perfil.',
      })
    const requested = new Map(
      scope.request.communityTargets?.map((target) => [target.spaceId, target]),
    )
    if (
      scope.access.profileSpaces?.some((target) => {
        const original = requested.get(target.spaceId)
        return (
          !original ||
          target.readRefs.some((ref) => !original.readRefs.includes(ref)) ||
          target.publishRefs.some((ref) => !original.publishRefs.includes(ref))
        )
      })
    )
      ctx.addIssue({ code: 'custom', message: 'O espaço não corresponde à consulta original.' })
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

export * from './public-portfolio'
