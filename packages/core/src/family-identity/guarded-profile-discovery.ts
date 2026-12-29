import { z } from 'zod'
import { OwnParentSessionRequestSchema, ResolvedOwnParentSessionSchema } from '../account-session'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { FamilyPageRequestSchema } from './index'

export const GUARDED_PROFILE_DISCOVERY_PATH = '/auth/internal/parents/guarded-profiles/page'
/** Same own-parent identity and directory as the public route. Discovery grants no permission. */
export const GuardedProfileDiscoveryRequestSchema = z
  .strictObject({
    identity: OwnParentSessionRequestSchema,
    page: FamilyPageRequestSchema,
    jwtExpiresAt: InstantSchema,
  })
  .readonly()
export type GuardedProfileDiscoveryRequest = z.infer<typeof GuardedProfileDiscoveryRequestSchema>
const resolved = z
  .strictObject({
    state: z.literal('resolved'),
    request: GuardedProfileDiscoveryRequestSchema,
    scope: ResolvedOwnParentSessionSchema,
    profileIds: z.array(IdentityUuidSchema).max(100),
    nextCursor: IdentityUuidSchema.nullable(),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((value, ctx) => {
    if (
      value.scope.request.actor.userId !== value.request.identity.actor.userId ||
      value.scope.request.actor.sessionId !== value.request.identity.actor.sessionId ||
      value.checkedAt !== value.scope.checkedAt ||
      Date.parse(value.validUntil) >
        Math.min(Date.parse(value.scope.validUntil), Date.parse(value.request.jwtExpiresAt)) ||
      Date.parse(value.validUntil) <= Date.parse(value.checkedAt) ||
      new Set(value.profileIds).size !== value.profileIds.length ||
      value.profileIds.length > value.request.page.limit
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Descoberta não corresponde à sessão ou página original.',
      })
  })
export const GuardedProfileDiscoveryResponseSchema = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('denied'), request: GuardedProfileDiscoveryRequestSchema }),
  resolved,
])
export type GuardedProfileDiscoveryResponse = z.infer<typeof GuardedProfileDiscoveryResponseSchema>
